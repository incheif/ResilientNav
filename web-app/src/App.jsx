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
  PRESENTATION_MODES,
  FUSION_MODES,
  SCENARIO_PRESETS,
} from './types/telemetry';

export default function App() {
  const [view, setView] = useState('research'); // 'research' | 'workstation'
  const [dataSource, setDataSource] = useState(DATA_SOURCE_MODES.DEMO);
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
    rosProviderRef.current = new RosbridgeProvider(storeRef.current, 'ws://localhost:9090');
  }

  const [snapshot, setSnapshot] = useState(() => storeRef.current.getSnapshot());

  useEffect(() => {
    return storeRef.current.subscribe((nextSnapshot) => {
      setSnapshot(nextSnapshot);
    });
  }, []);

  // Only run background workstation simulation while in workstation view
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
      demo.setConfig({ activeMode, faults });
      if (isSimRunning) demo.start();
      else demo.stop();
    } else {
      demo.stop();
      storeRef.current.reset(DATA_SOURCE_MODES.LIVE_ROS);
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

  const handleSelectScenario = (scId) => {
    setSelectedScenario(scId);
    const preset = SCENARIO_PRESETS[scId] || SCENARIO_PRESETS.E0;
    setFaults({ ...preset });
    demoProviderRef.current?.reset();
  };

  const handleChangeFault = (key, val) => {
    setFaults((prev) => ({ ...prev, [key]: val }));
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
    const normalizedHealth = {
      lidar: {
        score: snapshot.health.lidar.score ?? 0,
        status: snapshot.health.lidar.status,
        covScale: snapshot.health.lidar.covScale ?? 1.0,
      },
      imu: {
        score: snapshot.health.imu.score ?? 0,
        status: snapshot.health.imu.status,
        covScale: snapshot.health.imu.covScale ?? 1.0,
      },
      odom: {
        score: snapshot.health.odom.score ?? 0,
        status: snapshot.health.odom.status,
        covScale: snapshot.health.odom.covScale ?? 1.0,
      },
    };

    return (
      <div className="min-h-screen bg-[#f9f9f9] text-[#333333]">
        <header className="sticky top-0 z-30 bg-[#f9f9f9]/95 backdrop-blur border-b border-[#e2e2e2]">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-12 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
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
                className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded border border-[#e2e8f0] bg-white text-[11px] font-mono text-[#475569] hover:border-[#0f172a]"
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    dataSource === DATA_SOURCE_MODES.DEMO ? 'bg-amber-500' : 'bg-emerald-600'
                  }`}
                />
                <span>
                  {dataSource === DATA_SOURCE_MODES.DEMO ? 'Illustrative Demo' : `Live ROS 2 (${snapshot.connectionStatus})`}
                </span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <select
                id="workstation-fusion-mode"
                name="fusion_mode"
                value={activeMode}
                onChange={(e) => setActiveMode(e.target.value)}
                className="bg-white border border-[#e2e2e2] rounded-[4px] px-2.5 py-1 text-[12px] text-[#333333] focus:outline-none focus:border-[#0f172a] cursor-pointer"
              >
                <option value={FUSION_MODES.ADAPTIVE}>Adaptive Fusion</option>
                <option value={FUSION_MODES.CONVENTIONAL}>Conventional EKF</option>
                <option value={FUSION_MODES.EXCLUSION}>Hard Exclusion</option>
              </select>

              {dataSource === DATA_SOURCE_MODES.DEMO && (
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
