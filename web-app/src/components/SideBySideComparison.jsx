import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  ShieldCheck,
  Info,
  HelpCircle,
} from 'lucide-react';
import {
  ARENA_BOUNDS,
  ARENA_OBSTACLES,
  PLANNED_PATH,
  COMPARISON_PRESETS,
  ComparisonSimEngine,
} from '../services/ComparisonSimEngine';

function ArenaCanvas({ nav, estColor, isAdaptive, health }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;

    const spanX = ARENA_BOUNDS.maxX - ARENA_BOUNDS.minX;
    const spanY = ARENA_BOUNDS.maxY - ARENA_BOUNDS.minY;
    const pad = 18;
    const scale = Math.min((w - pad * 2) / spanX, (h - pad * 2) / spanY);
    const toPx = (x, y) => ({
      px: w / 2 + x * scale,
      py: h / 2 - y * scale,
    });

    // Clear light technical background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);

    // Subtle 1m grid
    ctx.strokeStyle = '#f1f5f9';
    ctx.lineWidth = 1;
    for (let gx = -4; gx <= 4; gx += 1) {
      const a = toPx(gx, ARENA_BOUNDS.minY);
      const b = toPx(gx, ARENA_BOUNDS.maxY);
      ctx.beginPath();
      ctx.moveTo(a.px, a.py);
      ctx.lineTo(b.px, b.py);
      ctx.stroke();
    }
    for (let gy = -4; gy <= 4; gy += 1) {
      const a = toPx(ARENA_BOUNDS.minX, gy);
      const b = toPx(ARENA_BOUNDS.maxX, gy);
      ctx.beginPath();
      ctx.moveTo(a.px, a.py);
      ctx.lineTo(b.px, b.py);
      ctx.stroke();
    }

    // Arena boundary
    const tl = toPx(ARENA_BOUNDS.minX, ARENA_BOUNDS.maxY);
    const br = toPx(ARENA_BOUNDS.maxX, ARENA_BOUNDS.minY);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.strokeRect(tl.px, tl.py, br.px - tl.px, br.py - tl.py);

    // Obstacles
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.5;
    for (const ob of ARENA_OBSTACLES) {
      const p = toPx(ob.x - ob.w / 2, ob.y + ob.h / 2);
      const ow = ob.w * scale;
      const oh = ob.h * scale;
      ctx.fillRect(p.px, p.py, ow, oh);
      ctx.strokeRect(p.px, p.py, ow, oh);
    }

    // Planned navigation path (dotted slate)
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.75;
    ctx.beginPath();
    PLANNED_PATH.forEach((pt, idx) => {
      const { px, py } = toPx(pt.x, pt.y);
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.restore();

    // Start & Goal markers
    const startPt = toPx(PLANNED_PATH[0].x, PLANNED_PATH[0].y);
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.arc(startPt.px, startPt.py, 4, 0, Math.PI * 2);
    ctx.fill();

    const goal = PLANNED_PATH[PLANNED_PATH.length - 1];
    const goalPt = toPx(goal.x, goal.y);
    ctx.strokeStyle = '#15803d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(goalPt.px, goalPt.py, 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#15803d';
    ctx.font = '600 10px Inter, sans-serif';
    ctx.fillText('GOAL', goalPt.px + 10, goalPt.py + 3);

    // LiDAR rays from actual robot
    const { px: tx, py: ty } = toPx(nav.truePose.x, nav.truePose.y);
    for (const ray of nav.lidarRays || []) {
      if (ray.dropped) continue;
      const ex = nav.truePose.x + Math.cos(ray.angle) * ray.dist;
      const ey = nav.truePose.y + Math.sin(ray.angle) * ray.dist;
      const ep = toPx(ex, ey);
      ctx.strokeStyle = 'rgba(14, 165, 233, 0.18)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(ep.px, ep.py);
      ctx.stroke();
    }

    // Actual trajectory (solid green)
    if (nav.actualTrail.length > 1) {
      ctx.strokeStyle = '#15803d';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      nav.actualTrail.forEach((pt, idx) => {
        const { px, py } = toPx(pt.x, pt.y);
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
    }

    // Estimated trajectory (dashed red or sky blue)
    if (nav.estTrail.length > 1) {
      ctx.save();
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = estColor;
      ctx.lineWidth = 2.25;
      ctx.beginPath();
      nav.estTrail.forEach((pt, idx) => {
        const { px, py } = toPx(pt.x, pt.y);
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.restore();
    }

    // Error vector between actual and estimated pose
    const { px: exPx, py: eyPx } = toPx(nav.estPose.x, nav.estPose.y);
    ctx.strokeStyle = 'rgba(220, 38, 38, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(exPx, eyPx);
    ctx.stroke();

    // Draw estimated robot ghost
    ctx.save();
    ctx.translate(exPx, eyPx);
    ctx.rotate(-nav.estPose.yaw);
    ctx.strokeStyle = estColor;
    ctx.fillStyle = isAdaptive ? 'rgba(2, 132, 199, 0.16)' : 'rgba(220, 38, 38, 0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(10, 0);
    ctx.stroke();
    ctx.restore();

    // Draw actual robot (solid green)
    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(-nav.truePose.yaw);
    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(8, 0);
    ctx.stroke();
    ctx.restore();
  }, [nav, estColor, isAdaptive, health]);

  return (
    <canvas
      ref={canvasRef}
      width={460}
      height={340}
      className="w-full h-auto block rounded-[4px] border border-[#e2e8f0] bg-white"
    />
  );
}

function HealthBadge({ label, score }) {
  const pct = Math.round(score * 100);
  const tone =
    score >= 0.8
      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
      : score >= 0.45
      ? 'bg-amber-50 text-amber-800 border-amber-200'
      : 'bg-red-50 text-red-800 border-red-200';
  return (
    <span className={`px-2 py-0.5 rounded text-[11px] font-mono border ${tone}`}>
      {label}: {pct}%
    </span>
  );
}

const METRIC_EXPLANATIONS = [
  {
    name: 'ATE RMSE (m)',
    desc: 'Average Euclidean distance between estimated and actual robot positions over the run. Lower is better.',
  },
  {
    name: 'Max Localisation Drift (m)',
    desc: 'Worst single-moment position error recorded during the run.',
  },
  {
    name: 'Heading Error (deg)',
    desc: 'Root-mean-square yaw angle error compared to the robot’s true heading.',
  },
  {
    name: 'Goal Completion',
    desc: 'Whether the robot reached the final destination within tolerance.',
  },
  {
    name: 'Recovery Time (s)',
    desc: 'Time taken after clicking "Restore Sensors" for position error to return below 0.18 m.',
  },
  {
    name: 'Collision Count',
    desc: 'Number of wall or obstacle impacts caused by steering from a drifted pose estimate.',
  },
];

export default function SideBySideComparison({ onSnapshotUpdate }) {
  const engineRef = useRef(null);
  if (!engineRef.current) {
    engineRef.current = new ComparisonSimEngine();
  }

  const [isRunning, setIsRunning] = useState(true);
  const [selectedPreset, setSelectedPreset] = useState('E5');
  const [faults, setFaults] = useState({ ...COMPARISON_PRESETS[4].faults });
  const [severity, setSeverity] = useState(1.0);
  const [seed, setSeed] = useState(42);
  const [rightMode, setRightMode] = useState('adaptive');
  const [snap, setSnap] = useState(() => engineRef.current.getSnapshot());
  const [showMetricHelp, setShowMetricHelp] = useState(false);

  useEffect(() => {
    onSnapshotUpdate?.(snap);
  }, [snap, onSnapshotUpdate]);

  useEffect(() => {
    if (!isRunning) return;
    const id = setInterval(() => {
      engineRef.current.step(0.05);
      setSnap(engineRef.current.getSnapshot());
    }, 50);
    return () => clearInterval(id);
  }, [isRunning]);

  const applyPreset = (preset) => {
    setSelectedPreset(preset.id);
    setFaults({ ...preset.faults });
    engineRef.current.reset();
    engineRef.current.setFaults(preset.faults, severity);
    setSnap(engineRef.current.getSnapshot());
  };

  const updateFault = (key, value) => {
    const next = { ...faults, [key]: value };
    setSelectedPreset('CUSTOM');
    setFaults(next);
    engineRef.current.setFaults(next, severity);
    setSnap(engineRef.current.getSnapshot());
  };

  const updateSeverity = (val) => {
    setSeverity(val);
    engineRef.current.setFaults(faults, val);
    setSnap(engineRef.current.getSnapshot());
  };

  const handleReset = () => {
    engineRef.current.reset();
    engineRef.current.setFaults(faults, severity);
    setSnap(engineRef.current.getSnapshot());
  };

  const handleRestoreSensors = () => {
    const clean = { wheel_slip: 0, lidar_dropout: 0, lidar_noise: 0, imu_bias: 0, imu_drift: 0 };
    setSelectedPreset('E0');
    setFaults(clean);
    engineRef.current.restoreSensors();
    setSnap(engineRef.current.getSnapshot());
  };

  const handleChangeSeed = (nextSeed) => {
    setSeed(nextSeed);
    engineRef.current.setSeed(nextSeed);
    engineRef.current.setFaults(faults, severity);
    setSnap(engineRef.current.getSnapshot());
  };

  const handleChangeRightMode = (mode) => {
    setRightMode(mode);
    engineRef.current.setRightMode(mode);
    engineRef.current.reset();
    engineRef.current.setFaults(faults, severity);
    setSnap(engineRef.current.getSnapshot());
  };

  // Plain-English explanation of what is happening right now
  const activeIssues = [];
  if (faults.wheel_slip * severity > 0.05) {
    activeIssues.push(
      `Wheel encoders are slipping (${Math.round(faults.wheel_slip * severity * 100)}%), so the wheels spin faster than the robot actually moves.`
    );
  }
  if (faults.lidar_dropout * severity > 0.05 || faults.lidar_noise * severity > 0.05) {
    activeIssues.push(
      `2D LiDAR is degraded (${Math.round(faults.lidar_dropout * severity * 100)}% beam loss, ${faults.lidar_noise.toFixed(2)} noise).`
    );
  }
  if (faults.imu_bias * severity > 0.01 || faults.imu_drift * severity > 0.002) {
    activeIssues.push(
      `IMU gyroscope has bias/drift, causing false heading rotation.`
    );
  }

  const getStatusLabel = (nav) => {
    if (nav.goalReached) return { text: 'Goal Reached', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' };
    if (nav.failed) return { text: 'Navigation Failed', cls: 'bg-red-50 text-red-800 border-red-200' };
    if (nav.collisions > 0) return { text: `Collided (${nav.collisions})`, cls: 'bg-amber-50 text-amber-800 border-amber-200' };
    return { text: `Waypoint ${nav.waypointIdx}/${nav.totalWaypoints}`, cls: 'bg-slate-100 text-slate-700 border-slate-200' };
  };

  const convStatus = getStatusLabel(snap.conventional);
  const resilStatus = getStatusLabel(snap.resilient);

  return (
    <div className="space-y-6">
      {/* Preset Scenario Selector */}
      <div className="bg-white rounded-[6px] border border-[#e2e8f0] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-[12px] font-mono uppercase tracking-wider text-[#64748b]">
              Preset Scenarios
            </span>
            <p className="text-[13px] text-[#475569]">
              Choose a scenario to inject identical faults into both navigators simultaneously.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setIsRunning((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] bg-[#0f172a] text-white text-[12px] font-medium hover:bg-[#1e293b]"
            >
              {isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isRunning ? 'Pause' : 'Start'}</span>
            </button>
            <button
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] border border-[#cbd5e1] bg-white text-[12px] font-medium text-[#0f172a] hover:bg-[#f8fafc]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
            <button
              onClick={handleRestoreSensors}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] border border-emerald-300 bg-emerald-50 text-[12px] font-medium text-emerald-800 hover:bg-emerald-100"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Restore Sensors</span>
            </button>
            <select
              id="cmp-seed"
              name="seed"
              value={seed}
              onChange={(e) => handleChangeSeed(Number(e.target.value))}
              className="px-2 py-1.5 rounded-[4px] border border-[#cbd5e1] bg-white text-[12px] font-mono text-[#0f172a]"
              aria-label="Random Seed"
            >
              <option value={42}>Seed 42</option>
              <option value={43}>Seed 43</option>
              <option value={44}>Seed 44</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          {COMPARISON_PRESETS.map((p) => {
            const active = selectedPreset === p.id;
            return (
              <button
                key={p.id}
                onClick={() => applyPreset(p)}
                title={p.description}
                className={`text-left p-2.5 rounded-[6px] border transition-colors ${
                  active
                    ? 'bg-[#f8fafc] border-[#0f172a] ring-1 ring-[#0f172a]'
                    : 'bg-white border-[#e2e8f0] hover:border-[#94a3b8]'
                }`}
              >
                <div className="text-[11px] font-mono text-[#64748b]">{p.id}</div>
                <div className="text-[12px] font-semibold text-[#0f172a] leading-snug mt-0.5">
                  {p.label}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Synchronized Side-by-Side Viewports */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Left: Conventional Navigation */}
        <div className="bg-white rounded-[6px] border border-[#e2e8f0] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-[16px] font-bold text-[#0f172a]">
                Conventional Navigation
              </h3>
              <p className="text-[12px] text-[#64748b]">
                Standard EKF with fixed measurement covariance
              </p>
            </div>
            <span className={`px-2 py-0.5 rounded text-[11px] font-medium border ${convStatus.cls}`}>
              {convStatus.text}
            </span>
          </div>

          <ArenaCanvas
            nav={snap.conventional}
            estColor="#dc2626"
            isAdaptive={false}
            health={snap.health}
          />

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[12px] font-mono">
            <span className="text-[#b91c1c] font-semibold">
              Pos Error: {snap.conventional.currentError.toFixed(2)} m
            </span>
            <span className="text-[#475569]">
              Heading Err: {snap.conventional.currentYawErrorDeg.toFixed(1)}°
            </span>
            <span className="text-[#475569]">
              Collisions: {snap.conventional.collisions}
            </span>
          </div>
          <div className="text-[11px] text-[#64748b]">
            Trust weights fixed at 100%; does not adapt to sensor health.
          </div>
        </div>

        {/* Right: ResilientNav / Exclusion */}
        <div className="bg-white rounded-[6px] border border-[#e2e8f0] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-[16px] font-bold text-[#0f172a]">
                  {rightMode === 'adaptive' ? 'ResilientNav (Adaptive)' : 'Hard Exclusion'}
                </h3>
                <select
                  id="cmp-right-mode"
                  name="right_mode"
                  value={rightMode}
                  onChange={(e) => handleChangeRightMode(e.target.value)}
                  className="text-[11px] px-1.5 py-0.5 rounded border border-[#cbd5e1] bg-[#f8fafc] text-[#0f172a]"
                  aria-label="Comparison Mode"
                >
                  <option value="adaptive">Adaptive</option>
                  <option value="exclusion">Exclusion</option>
                </select>
              </div>
              <p className="text-[12px] text-[#64748b]">
                {rightMode === 'adaptive'
                  ? 'Health-aware adaptive measurement covariance'
                  : 'Rejects sensor updates when health falls below 20%'}
              </p>
            </div>
            <span className={`px-2 py-0.5 rounded text-[11px] font-medium border ${resilStatus.cls}`}>
              {resilStatus.text}
            </span>
          </div>

          <ArenaCanvas
            nav={snap.resilient}
            estColor="#0284c7"
            isAdaptive={true}
            health={snap.health}
          />

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[12px] font-mono">
            <span className="text-[#0369a1] font-semibold">
              Pos Error: {snap.resilient.currentError.toFixed(2)} m
            </span>
            <span className="text-[#475569]">
              Heading Err: {snap.resilient.currentYawErrorDeg.toFixed(1)}°
            </span>
            <span className="text-[#475569]">
              Collisions: {snap.resilient.collisions}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <HealthBadge label="LiDAR" score={snap.health.lidar.score} />
            <HealthBadge label="IMU" score={snap.health.imu.score} />
            <HealthBadge label="Odom" score={snap.health.odom.score} />
          </div>
        </div>
      </div>

      {/* Consistent Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 rounded-[6px] bg-white border border-[#e2e8f0] text-[12px] text-[#475569]">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-0.5 bg-[#15803d] inline-block" />
            <span><strong className="text-[#0f172a]">Solid Green:</strong> Actual robot &amp; trajectory</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-0.5 border-t-2 border-dashed border-[#dc2626] inline-block" />
            <span><strong className="text-[#0f172a]">Dashed Red:</strong> Conventional EKF estimate</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-0.5 border-t-2 border-dashed border-[#0284c7] inline-block" />
            <span><strong className="text-[#0f172a]">Dashed Blue:</strong> ResilientNav estimate</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-0.5 border-t-2 border-dotted border-[#94a3b8] inline-block" />
            <span><strong className="text-[#0f172a]">Dotted Grey:</strong> Planned path</span>
          </span>
        </div>
        <span className="text-[11px] font-mono text-[#64748b]">
          Illustrative Browser Simulation (paired seed {seed}, t = {snap.t.toFixed(1)}s)
        </span>
      </div>

      {/* Plain-English Live Fault Explanation */}
      <div className="rounded-[6px] border border-[#e2e8f0] bg-white p-3.5 text-[13px] text-[#0f172a] flex items-start gap-2.5">
        <Info className="w-4 h-4 text-[#0284c7] shrink-0 mt-0.5" />
        <div className="flex-1 space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#64748b]">
              Simulation State
            </span>
            <span
              className={`px-2 py-0.5 rounded text-[11px] font-medium border ${
                activeIssues.length === 0
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-slate-100 text-slate-700 border-slate-200'
              }`}
            >
              {activeIssues.length === 0 ? 'Nominal' : 'Fault Active'}
            </span>
          </div>
          {activeIssues.length === 0 ? (
            <p>
              <strong>All sensors healthy:</strong> Both Conventional Navigation and ResilientNav track the planned path closely.
            </p>
          ) : (
            <>
              <p>
                <strong>What is happening:</strong> {activeIssues.join(' ')}
              </p>
              <p className="text-[#475569]">
                <strong>ResilientNav response:</strong>{' '}
                {snap.health.odom.score < 0.85 || snap.health.imu.score < 0.85
                  ? `Health score dropped (Odom ${Math.round(snap.health.odom.score * 100)}%, IMU ${Math.round(snap.health.imu.score * 100)}%), so measurement covariance is inflated to reduce the influence of unreliable readings.`
                  : 'LiDAR degradation is flagged in sensor health monitoring; if all sensors fail simultaneously, both estimators will degrade.'}
              </p>
            </>
          )}
        </div>
      </div>

      {/* Interactive Fault Controls */}
      <div className="bg-white rounded-[6px] border border-[#e2e8f0] p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-[14px] font-bold text-[#0f172a]">
            Interactive Sensor Failure Controls
          </h4>
          <div className="flex items-center gap-2 text-[12px]">
            <label htmlFor="fault-severity" className="text-[#475569] font-medium">
              Overall Fault Severity:
            </label>
            <input
              id="fault-severity"
              name="fault_severity"
              type="range"
              min="0.25"
              max="1.5"
              step="0.05"
              value={severity}
              onChange={(e) => updateSeverity(parseFloat(e.target.value))}
              className="w-28 accent-[#0f172a] cursor-pointer"
            />
            <span className="font-mono text-[#0f172a] w-10">{severity.toFixed(2)}×</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-[12px]">
          <div className="p-2.5 rounded bg-[#f8fafc] border border-[#e2e8f0] space-y-1">
            <div className="flex justify-between font-medium text-[#0f172a]">
              <label htmlFor="cmp-wheel-slip">Wheel Slip</label>
              <span className="font-mono">{Math.round(faults.wheel_slip * 100)}%</span>
            </div>
            <input
              id="cmp-wheel-slip"
              name="wheel_slip"
              type="range"
              min="0"
              max="0.8"
              step="0.05"
              value={faults.wheel_slip}
              onChange={(e) => updateFault('wheel_slip', parseFloat(e.target.value))}
              className="w-full accent-[#0284c7] cursor-pointer"
            />
          </div>

          <div className="p-2.5 rounded bg-[#f8fafc] border border-[#e2e8f0] space-y-1">
            <div className="flex justify-between font-medium text-[#0f172a]">
              <label htmlFor="cmp-lidar-dropout">LiDAR Dropout</label>
              <span className="font-mono">{Math.round(faults.lidar_dropout * 100)}%</span>
            </div>
            <input
              id="cmp-lidar-dropout"
              name="lidar_dropout"
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={faults.lidar_dropout}
              onChange={(e) => updateFault('lidar_dropout', parseFloat(e.target.value))}
              className="w-full accent-[#0284c7] cursor-pointer"
            />
          </div>

          <div className="p-2.5 rounded bg-[#f8fafc] border border-[#e2e8f0] space-y-1">
            <div className="flex justify-between font-medium text-[#0f172a]">
              <label htmlFor="cmp-lidar-noise">LiDAR Noise</label>
              <span className="font-mono">{faults.lidar_noise.toFixed(2)} m</span>
            </div>
            <input
              id="cmp-lidar-noise"
              name="lidar_noise"
              type="range"
              min="0"
              max="0.8"
              step="0.05"
              value={faults.lidar_noise}
              onChange={(e) => updateFault('lidar_noise', parseFloat(e.target.value))}
              className="w-full accent-[#0284c7] cursor-pointer"
            />
          </div>

          <div className="p-2.5 rounded bg-[#f8fafc] border border-[#e2e8f0] space-y-1">
            <div className="flex justify-between font-medium text-[#0f172a]">
              <label htmlFor="cmp-imu-bias">IMU Gyro Bias</label>
              <span className="font-mono">{faults.imu_bias.toFixed(2)} r/s</span>
            </div>
            <input
              id="cmp-imu-bias"
              name="imu_bias"
              type="range"
              min="0"
              max="0.25"
              step="0.01"
              value={faults.imu_bias}
              onChange={(e) => updateFault('imu_bias', parseFloat(e.target.value))}
              className="w-full accent-[#0284c7] cursor-pointer"
            />
          </div>

          <div className="p-2.5 rounded bg-[#f8fafc] border border-[#e2e8f0] space-y-1">
            <div className="flex justify-between font-medium text-[#0f172a]">
              <label htmlFor="cmp-imu-drift">IMU Drift</label>
              <span className="font-mono">{faults.imu_drift.toFixed(3)}</span>
            </div>
            <input
              id="cmp-imu-drift"
              name="imu_drift"
              type="range"
              min="0"
              max="0.04"
              step="0.005"
              value={faults.imu_drift}
              onChange={(e) => updateFault('imu_drift', parseFloat(e.target.value))}
              className="w-full accent-[#0284c7] cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* Live 6-Metric Comparison Table */}
      <div className="bg-white rounded-[6px] border border-[#e2e8f0] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-[14px] font-bold text-[#0f172a]">
              Live Side-by-Side Comparison Metrics
            </h4>
            <p className="text-[12px] text-[#64748b]">
              Computed live from the two synchronized browser simulations above.
            </p>
          </div>
          <button
            onClick={() => setShowMetricHelp((v) => !v)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] border border-[#e2e8f0] text-[12px] text-[#334155] hover:bg-[#f8fafc]"
          >
            <HelpCircle className="w-3.5 h-3.5 text-[#0284c7]" />
            <span>{showMetricHelp ? 'Hide Metric Guide' : 'What each metric means'}</span>
          </button>
        </div>

        {showMetricHelp && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 p-3 rounded bg-[#f8fafc] border border-[#e2e8f0] text-[12px]">
            {METRIC_EXPLANATIONS.map((m) => (
              <div key={m.name}>
                <div className="font-semibold text-[#0f172a]">{m.name}</div>
                <div className="text-[#475569]">{m.desc}</div>
              </div>
            ))}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-[12px] border-collapse">
            <thead>
              <tr className="border-b border-[#e2e8f0] text-[#64748b] uppercase text-[11px]">
                <th className="py-2 pr-3 font-semibold">Metric</th>
                <th className="py-2 px-3 font-semibold text-[#b91c1c]">Conventional Navigation</th>
                <th className="py-2 px-3 font-semibold text-[#0369a1]">ResilientNav</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f1f5f9] font-mono">
              <tr>
                <td className="py-2 pr-3 font-sans font-medium text-[#0f172a]">ATE RMSE</td>
                <td className="py-2 px-3">{snap.conventional.rmse.toFixed(3)} m</td>
                <td className="py-2 px-3">{snap.resilient.rmse.toFixed(3)} m</td>
              </tr>
              <tr>
                <td className="py-2 pr-3 font-sans font-medium text-[#0f172a]">Max Localisation Drift</td>
                <td className="py-2 px-3">{snap.conventional.maxDrift.toFixed(3)} m</td>
                <td className="py-2 px-3">{snap.resilient.maxDrift.toFixed(3)} m</td>
              </tr>
              <tr>
                <td className="py-2 pr-3 font-sans font-medium text-[#0f172a]">Heading Estimation Error (RMSE)</td>
                <td className="py-2 px-3">{snap.conventional.yawRmseDeg.toFixed(1)}°</td>
                <td className="py-2 px-3">{snap.resilient.yawRmseDeg.toFixed(1)}°</td>
              </tr>
              <tr>
                <td className="py-2 pr-3 font-sans font-medium text-[#0f172a]">Goal Completion</td>
                <td className="py-2 px-3 font-sans">{convStatus.text}</td>
                <td className="py-2 px-3 font-sans">{resilStatus.text}</td>
              </tr>
              <tr>
                <td className="py-2 pr-3 font-sans font-medium text-[#0f172a]">Recovery Time (after restore)</td>
                <td className="py-2 px-3">
                  {snap.conventional.recoveryTime !== null ? `${snap.conventional.recoveryTime.toFixed(1)} s` : 'N/A'}
                </td>
                <td className="py-2 px-3">
                  {snap.resilient.recoveryTime !== null ? `${snap.resilient.recoveryTime.toFixed(1)} s` : 'N/A'}
                </td>
              </tr>
              <tr>
                <td className="py-2 pr-3 font-sans font-medium text-[#0f172a]">Collision Count</td>
                <td className="py-2 px-3">{snap.conventional.collisions}</td>
                <td className="py-2 px-3">{snap.resilient.collisions}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
