import { CONNECTION_STATUS, DATA_SOURCE_MODES } from '../types/telemetry';

function quaternionToYaw(q) {
  if (!q) return 0;
  const { x = 0, y = 0, z = 0, w = 1 } = q;
  const sinyCosp = 2 * (w * z + x * y);
  const cosyCosp = 1 - 2 * (y * y + z * z);
  return Math.atan2(sinyCosp, cosyCosp);
}

/**
 * Live ROS 2 WebSocket client speaking rosbridge_suite JSON protocol.
 * Strictly isolated from DemoDataProvider — never fabricates telemetry.
 */
export class RosbridgeProvider {
  constructor(store, url = 'ws://localhost:9090') {
    this.store = store;
    this.url = url;
    this.ws = null;
    this.isActive = false;
    this._reconnectTimer = null;
    this._watchdogTimer = null;
    this._serviceCallId = 1;
    this._topicCounts = {};
    this._lastHzCalcMs = Date.now();
  }

  setUrl(url) {
    this.url = url;
    if (this.isActive) {
      this.disconnect();
      this.connect();
    }
  }

  connect() {
    this.isActive = true;
    this._clearTimers();
    this._openSocket();
    this._watchdogTimer = setInterval(() => this._runWatchdog(), 1000);
  }

  disconnect() {
    this.isActive = false;
    this._clearTimers();
    if (this.ws) {
      this.ws.onopen = null;
      this.ws.onclose = null;
      this.ws.onerror = null;
      this.ws.onmessage = null;
      this.ws.close();
      this.ws = null;
    }
    this.store.updateSnapshot(
      { connectionStatus: CONNECTION_STATUS.DISCONNECTED },
      true
    );
  }

  _clearTimers() {
    if (this._reconnectTimer) {
      clearTimeout(this._reconnectTimer);
      this._reconnectTimer = null;
    }
    if (this._watchdogTimer) {
      clearInterval(this._watchdogTimer);
      this._watchdogTimer = null;
    }
  }

  _openSocket() {
    if (!this.isActive) return;
    this.store.updateSnapshot(
      {
        dataSource: DATA_SOURCE_MODES.LIVE_ROS,
        connectionStatus: CONNECTION_STATUS.CONNECTING,
      },
      true
    );
    this.store.addLog('INFO', 'ROS_BRIDGE', `Connecting to ${this.url}...`);

    try {
      this.ws = new WebSocket(this.url);
    } catch (err) {
      this.store.addLog('ERROR', 'ROS_BRIDGE', `WebSocket init failed: ${err.message}`);
      this._scheduleReconnect();
      return;
    }

    this.ws.onopen = () => {
      if (!this.isActive) return;
      this.store.updateSnapshot(
        { connectionStatus: CONNECTION_STATUS.CONNECTED },
        true
      );
      this.store.addLog('INFO', 'ROS_BRIDGE', `Connected to rosbridge at ${this.url}`);
      this._subscribeAll();
    };

    this.ws.onmessage = (event) => {
      if (!this.isActive) return;
      try {
        const msg = JSON.parse(event.data);
        if (msg.op === 'publish') {
          this._handleTopicMessage(msg.topic, msg.msg);
        } else if (msg.op === 'service_response') {
          const ok = msg.result && msg.values?.success;
          this.store.addLog(
            ok ? 'INFO' : 'WARN',
            'FAULT_SVC',
            msg.values?.message || `Service ${msg.service} responded (${ok})`
          );
        }
      } catch {
        // Ignore malformed frames
      }
    };

    this.ws.onerror = () => {
      if (!this.isActive) return;
      this.store.addLog('ERROR', 'ROS_BRIDGE', `WebSocket error on ${this.url}`);
    };

    this.ws.onclose = () => {
      if (!this.isActive) return;
      this.store.updateSnapshot(
        { connectionStatus: CONNECTION_STATUS.RECONNECTING },
        true
      );
      this.store.addLog('WARN', 'ROS_BRIDGE', 'Connection closed. Reconnecting...');
      this._scheduleReconnect();
    };
  }

  _scheduleReconnect() {
    if (!this.isActive || this._reconnectTimer) return;
    this._reconnectTimer = setTimeout(() => {
      this._reconnectTimer = null;
      this._openSocket();
    }, 3000);
  }

  _subscribe(topic, type, throttleRateMs = 50) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(
      JSON.stringify({
        op: 'subscribe',
        topic,
        type,
        throttle_rate: throttleRateMs,
      })
    );
  }

  _subscribeAll() {
    this._subscribe('/odometry/filtered', 'nav_msgs/msg/Odometry', 33);
    this._subscribe('/odom', 'nav_msgs/msg/Odometry', 50);
    this._subscribe('/scan', 'sensor_msgs/msg/LaserScan', 100);
    this._subscribe('/imu/data', 'sensor_msgs/msg/Imu', 100);
    this._subscribe('/map', 'nav_msgs/msg/OccupancyGrid', 1000);
    this._subscribe('/plan', 'nav_msgs/msg/Path', 500);
    this._subscribe('/local_plan', 'nav_msgs/msg/Path', 200);
    this._subscribe('/sensor_health', 'resilientnav_interfaces/msg/SensorHealthReport', 100);
    this._subscribe('/diagnostics', 'diagnostic_msgs/msg/DiagnosticArray', 500);
  }

  callFaultCommand(sensorName, faultType, severity, duration = 0.0) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      this.store.addLog('WARN', 'FAULT_SVC', 'Cannot inject fault: rosbridge not connected.');
      return false;
    }
    const id = `fault_${this._serviceCallId++}`;
    this.ws.send(
      JSON.stringify({
        op: 'call_service',
        id,
        service: '/fault_injection/command',
        type: 'resilientnav_interfaces/srv/FaultCommand',
        args: {
          sensor_name: sensorName,
          fault_type: faultType,
          severity: Number(severity),
          duration: Number(duration),
        },
      })
    );
    return true;
  }

  _markTopic(topic, nowMs) {
    this._topicCounts[topic] = (this._topicCounts[topic] || 0) + 1;
    const prev = this.store.getSnapshot();
    const topics = {
      ...prev.topics,
      [topic]: {
        ...(prev.topics[topic] || {}),
        available: true,
        lastStampMs: nowMs,
      },
    };
    return topics;
  }

  _handleTopicMessage(topic, payload) {
    const nowMs = Date.now();
    const prev = this.store.getSnapshot();
    const topics = this._markTopic(topic, nowMs);

    if (topic === '/odometry/filtered') {
      const p = payload.pose?.pose?.position || {};
      const q = payload.pose?.pose?.orientation;
      const t = payload.twist?.twist || {};
      const x = p.x ?? 0;
      const y = p.y ?? 0;
      const heading = quaternionToYaw(q);
      const trajAdapt = [...(prev.trajectories.adaptive || []).slice(-300), { x, y }];

      this.store.updateSnapshot({
        connectionStatus: CONNECTION_STATUS.CONNECTED,
        timestampMs: nowMs,
        topics,
        telemetry: {
          x,
          y,
          heading,
          linear_v: t.linear?.x ?? 0,
          angular_w: t.angular?.z ?? 0,
          frameId: payload.header?.frame_id || 'odom',
        },
        trajectories: {
          ...prev.trajectories,
          adaptive: trajAdapt,
        },
      });
    } else if (topic === '/odom') {
      const p = payload.pose?.pose?.position || {};
      const trajConv = [...(prev.trajectories.conventional || []).slice(-300), { x: p.x ?? 0, y: p.y ?? 0 }];
      this.store.updateSnapshot({
        topics,
        trajectories: { ...prev.trajectories, conventional: trajConv },
      });
    } else if (topic === '/scan') {
      this.store.updateSnapshot({
        topics,
        scan: {
          ranges: payload.ranges || [],
          angleMin: payload.angle_min ?? -Math.PI,
          angleIncrement: payload.angle_increment ?? 0.01745,
          rangeMin: payload.range_min ?? 0.15,
          rangeMax: payload.range_max ?? 12.0,
        },
      });
    } else if (topic === '/map') {
      this.store.updateSnapshot({
        topics,
        map: {
          width: payload.info?.width || 0,
          height: payload.info?.height || 0,
          resolution: payload.info?.resolution || 0.05,
          originX: payload.info?.origin?.position?.x ?? -5,
          originY: payload.info?.origin?.position?.y ?? -5,
          data: payload.data || [],
          stampMs: nowMs,
        },
      });
    } else if (topic === '/plan' || topic === '/local_plan') {
      const pts = (payload.poses || []).map((ps) => ({
        x: ps.pose?.position?.x ?? 0,
        y: ps.pose?.position?.y ?? 0,
      }));
      this.store.updateSnapshot({
        topics,
        [topic === '/plan' ? 'globalPlan' : 'localPlan']: pts,
      });
    } else if (topic === '/sensor_health') {
      const nextHealth = { ...prev.health };
      (payload.sensors || []).forEach((s) => {
        const key = s.sensor_name === 'odometry' ? 'odom' : s.sensor_name;
        if (key in nextHealth) {
          const score = Number(s.health_score ?? 0);
          nextHealth[key] = {
            score,
            status: s.status || 'UNKNOWN',
            covScale: score < 0.2 ? 1e6 : 1.0 + 50.0 * Math.pow(1.0 - score, 2.0),
            hz: Number(s.frequency ?? 0),
            lastStampMs: nowMs,
            failureReason: s.failure_reason || '',
          };
        }
      });
      this.store.updateSnapshot({ topics, health: nextHealth });
    } else {
      this.store.updateSnapshot({ topics });
    }
  }

  _runWatchdog() {
    if (!this.isActive) return;
    const nowMs = Date.now();
    const dtSec = Math.max(0.5, (nowMs - this._lastHzCalcMs) / 1000);
    this._lastHzCalcMs = nowMs;

    const prev = this.store.getSnapshot();
    const updatedTopics = {};
    let anyFresh = false;
    let anyPreviouslyActive = false;

    Object.entries(prev.topics).forEach(([topic, info]) => {
      const count = this._topicCounts[topic] || 0;
      this._topicCounts[topic] = 0;
      const hz = count / dtSec;
      const ageMs = info.lastStampMs ? nowMs - info.lastStampMs : Infinity;
      const fresh = ageMs < 2500;
      if (info.lastStampMs > 0) anyPreviouslyActive = true;
      if (fresh) anyFresh = true;

      updatedTopics[topic] = {
        ...info,
        hz: fresh ? hz : 0,
        available: fresh,
      };
    });

    let nextConn = prev.connectionStatus;
    if (
      this.ws?.readyState === WebSocket.OPEN &&
      anyPreviouslyActive &&
      !anyFresh
    ) {
      nextConn = CONNECTION_STATUS.STALE;
    }

    this.store.updateSnapshot({ topics: updatedTopics, connectionStatus: nextConn });
  }
}
