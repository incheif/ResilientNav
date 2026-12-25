import React, { useState, useEffect, useRef } from 'react';
import { ArrowLeft, Play, Pause, RotateCcw } from 'lucide-react';
import HomeView from './components/views/HomeView';
import Viewport3D from './scene/Viewport3D';
import ScenarioSelector from './components/ScenarioSelector';
import DiagnosticsStrip from './components/DiagnosticsStrip';
import LiveTelemetryPlot from './components/shared/LiveTelemetryPlot';
import PlainEnglishStatusBanner from './components/shared/PlainEnglishStatusBanner';
import { TelemetryStore } from './services/TelemetryStore';
import { DemoDataProvider } from './services/DemoDataProvider';
import { RosbridgeProvider } from './services/RosbridgeProvider';
import {
  DATA_SOURCE_MODES,
  CONNECTION_STATUS,
  PRESENTATION_MODES,
  FUSION_MODES,
  SCENARIO_PRESETS,
} from './types/telemetry';

export default function App() {
  const [view, setView] = useState('research'); // 'research' | 'workstation'
  const [dataSource, setDataSource] = useState(DATA_SOURCE_MODES.DEMO);
  const [rosUrl, setRosUrl] = useState('ws://localhost:9090');
  const [faultServiceNotice, setFaultServiceNotice] = useState(null);
  const [isSimRunning, setIsSimRunning] = useState(true);
  const [activeMode, setActiveMode] = useState(FUSION_MODES.ADAPTIVE);
  const [selectedScenario, setSelectedScenario] = useState('E5');
  const [faults, setFaults] = useState(SCENARIO_PRESETS.E5);

  const storeRef = useRef(null);
  const demoProviderRef = useRef(null);
  const rosProviderRef = useRef(null);
  if (!storeRef.current) {
    storeRef.current = new TelemetryStore(DATA_SOURCE_MODES.DEMO);
    demoProviderRef.current = new DemoDataProvider(storeRef.current);
    rosProviderRef.current = new RosbridgeProvider(
      storeRef.current,
      'ws://localhost:9090',
      (res) => setFaultServiceNotice(res)
    );
  }

  const [snapshot, setSnapshot] = useState(() => storeRef.current.getSnapshot());

  useEffect(() => {
    return storeRef.current.subscribe((nextSnapshot) => {
      setSnapshot(nextSnapshot);
    });
  }, []);

  useEffect(() => {
    const demo = demoProviderRef.current;
    const ros = rosProviderRef.current;
    if (view !== 'workstation') {
      demo.stop();
      ros.disconnect();
      return;
    }

    if (dataSource === DATA_SOURCE_MODES.DEMO) {
      ros.disconnect();
      setFaultServiceNotice(null);
      demo.setConfig({ activeMode, faults });
      if (isSimRunning) demo.start();
      else demo.stop();
    } else {
      demo.stop();
      storeRef.current.reset(DATA_SOURCE_MODES.LIVE_ROS);
      ros.setUrl(rosUrl);
      ros.connect();
    }

    return () => {
      demo.stop();
      ros.disconnect();
    };
  }, [view, dataSource, isSimRunning]);

  useEffect(() => {
    demoProviderRef.current?.setConfig({ activeMode, faults });
  }, [activeMode, faults]);

  const sendLiveFaults = (nextFaults) => {
    if (dataSource !== DATA_SOURCE_MODES.LIVE_ROS) return;
    const ros = rosProviderRef.current;
    let sent = true;
    if (nextFaults.lidar_dropout > 0) sent = ros.callFaultCommand('lidar', 'beam_dropout', nextFaults.lidar_dropout) && sent;
    else if (nextFaults.lidar_noise > 0) sent = ros.callFaultCommand('lidar', 'noise', nextFaults.lidar_noise) && sent;
    else sent = ros.callFaultCommand('lidar', 'none', 0) && sent;

    if (nextFaults.imu_bias > 0) sent = ros.callFaultCommand('imu', 'bias', nextFaults.imu_bias) && sent;
    else if (nextFaults.imu_drift > 0) sent = ros.callFaultCommand('imu', 'drift', nextFaults.imu_drift) && sent;
    else sent = ros.callFaultCommand('imu', 'none', 0) && sent;

    if (nextFaults.wheel_slip > 0) sent = ros.callFaultCommand('odom', 'wheel_slip', nextFaults.wheel_slip) && sent;
    else sent = ros.callFaultCommand('odom', 'none', 0) && sent;

    if (!sent) {
      setFaultServiceNotice({ ok: false, message: 'Cannot call /fault_injection/command: rosbridge is not connected.' });
    }
  };

  const handleSelectScenario = (scId) => {
    setSelectedScenario(scId);
    const preset = SCENARIO_PRESETS[scId] || SCENARIO_PRESETS.E0;
    const nextFaults = { ...preset };
    setFaults(nextFaults);
    if (dataSource === DATA_SOURCE_MODES.DEMO) {
      demoProviderRef.current?.reset();
    } else {
      sendLiveFaults(nextFaults);
    }
  };

  const handleChangeFault = (key, val) => {
    setFaults((prev) => {
      const next = { ...prev, [key]: val };
      sendLiveFaults(next);
      return next;
    });
  };

  const handleReset = () => {
    if (dataSource === DATA_SOURCE_MODES.DEMO) {
      demoProviderRef.current?.reset();
    } else {
      storeRef.current.reset(DATA_SOURCE_MODES.LIVE_ROS);
    }
  };

  const openWorkstation = () => {
    setView('workstation');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (view === 'workstation') {
    const isLive = dataSource === DATA_SOURCE_MODES.LIVE_ROS;
    const isRosConnected = snapshot.connectionStatus === CONNECTION_STATUS.CONNECTED;

    const normalizedHealth = {
      lidar: {
        score: snapshot.health.lidar.score,
        status: snapshot.health.lidar.status,
        covScale: snapshot.health.lidar.covScale,
      },
      imu: {
        score: snapshot.health.imu.score,
        status: snapshot.health.imu.status,
        covScale: snapshot.health.imu.covScale,
      },
      odom: {
        score: snapshot.health.odom.score,
        status: snapshot.health.odom.status,
        covScale: snapshot.health.odom.covScale,
      },
    };

    return (
      <div className="min-h-screen bg-[#f9f9f9] text-[#333333]">
        <header className="sticky top-0 z-30 bg-[#f9f9f9]/95 backdrop-blur border-b border-[#e2e2e2]">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 min-h-12 py-1.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => {
                  setView('research');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#0f172a] hover:opacity-70"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Research Overview</span>
              </button>
              <span className="text-[#cbd5e1]">|</span>
              <span className="text-[13px] font-semibold text-[#0f172a]">
                Research Workstation
              </span>
              <button
                onClick={() =>
                  setDataSource((prev) =>
                    prev === DATA_SOURCE_MODES.DEMO
                      ? DATA_SOURCE_MODES.LIVE_ROS
                      : DATA_SOURCE_MODES.DEMO
                  )
                }
                className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded border border-[#e2e8f0] bg-white text-[11px] font-mono text-[#475569] hover:border-[#0f172a]"
                title="Switch between synthetic demo and live ROS 2 rosbridge"
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    !isLive ? 'bg-amber-500' : isRosConnected ? 'bg-emerald-600' : 'bg-red-500'
                  }`}
                />
                <span>
                  {!isLive ? 'Synthetic Demo' : `Live ROS 2 (${snapshot.connectionStatus})`}
                </span>
              </button>

              {isLive && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    rosProviderRef.current?.setUrl(rosUrl);
                    rosProviderRef.current?.connect();
                  }}
                  className="flex items-center gap-1.5"
                >
                  <input
                    id="workstation-ros-url"
                    name="rosbridge_url"
                    type="text"
                    value={rosUrl}
                    onChange={(e) => setRosUrl(e.target.value)}
                    className="w-44 bg-white border border-[#e2e2e2] rounded-[4px] px-2 py-0.5 text-[11px] font-mono text-[#333333]"
                    placeholder="ws://localhost:9090"
                  />
                  <button
                    type="submit"
                    className="px-2 py-0.5 rounded-[4px] bg-white border border-[#e2e2e2] text-[11px] text-[#0f172a] hover:border-[#0f172a]"
                  >
                    Connect
                  </button>
                </form>
              )}
            </div>

            <div className="flex items-center gap-2">
              <select
                id="workstation-fusion-mode"
                name="fusion_mode"
                value={activeMode}
                disabled={isLive}
                onChange={(e) => setActiveMode(e.target.value)}
                title={
                  isLive
                    ? 'In Live ROS 2 mode, fusion_mode is set at launch time (conventional | adaptive | exclusion).'
                    : 'Select synthetic demonstration fusion mode'
                }
                className="bg-white border border-[#e2e2e2] rounded-[4px] px-2.5 py-1 text-[12px] text-[#333333] focus:outline-none focus:border-[#0f172a] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <option value={FUSION_MODES.ADAPTIVE}>Adaptive Fusion</option>
                <option value={FUSION_MODES.CONVENTIONAL}>Conventional EKF</option>
                <option value={FUSION_MODES.EXCLUSION}>Hard Exclusion</option>
              </select>

              {!isLive && (
                <button
                  onClick={() => setIsSimRunning((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] bg-white border border-[#e2e2e2] text-[12px] text-[#333333] hover:border-[#0f172a]"
                >
                  {isSimRunning ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                  <span>{isSimRunning ? 'Pause' : 'Run'}</span>
                </button>
              )}

              <button
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] bg-white border border-[#e2e2e2] text-[12px] text-[#333333] hover:border-[#0f172a]"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            </div>
          </div>
        </header>

        <main className="max-w-[1280px] mx-auto px-4 sm:px-6 py-6 space-y-5">
          {faultServiceNotice && (
            <div
              className={`rounded-[4px] border px-3 py-2 text-xs ${
                faultServiceNotice.ok
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-red-50 border-red-200 text-red-900'
              }`}
            >
              <strong>/fault_injection/command:</strong> {faultServiceNotice.message}
            </div>
          )}

          <div className="rounded-[6px] overflow-hidden border border-[#e2e2e2] bg-white">
            <Viewport3D
              store={storeRef.current}
              snapshot={snapshot}
              presentationMode={PRESENTATION_MODES.ENGINEER}
              heightClass="h-[500px]"
            />
          </div>

          <PlainEnglishStatusBanner
            snapshot={snapshot}
            selectedScenario={selectedScenario}
            activeMode={activeMode}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-5">
              <ScenarioSelector
                selectedScenario={selectedScenario}
                onSelectScenario={handleSelectScenario}
                faults={faults}
                onChangeFault={handleChangeFault}
                disabled={isLive && !isRosConnected}
                disabledReason="Connect to rosbridge_websocket to send live /fault_injection/command service calls."
              />
            </div>
            <div className="lg:col-span-7 space-y-4">
              <DiagnosticsStrip health={normalizedHealth} activeMode={activeMode} />
              <LiveTelemetryPlot snapshot={snapshot} />
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f9f9f9] text-[#333333]">
      <HomeView onOpenWorkstation={openWorkstation} />
    </div>
  );
}
