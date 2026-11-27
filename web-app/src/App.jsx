import React, { useState, useEffect, useRef } from 'react';
import TopBar from './components/layout/TopBar';
import NavRail from './components/layout/NavRail';
import InspectorPanel from './components/layout/InspectorPanel';
import HomeView from './components/views/HomeView';
import SystemLogsView from './components/views/SystemLogsView';
import Viewport3D from './scene/Viewport3D';
import LiveTelemetryPlot from './components/shared/LiveTelemetryPlot';
import PlainEnglishStatusBanner from './components/shared/PlainEnglishStatusBanner';
import DiagnosticsStrip from './components/DiagnosticsStrip';
import ScenarioSelector from './components/ScenarioSelector';
import BenchmarkTable from './components/BenchmarkTable';
import ProjectGuideModal from './components/ProjectGuideModal';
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
  const [activeTab, setActiveTab] = useState('home');
  const [navCollapsed, setNavCollapsed] = useState(false);
  const [inspectorCollapsed, setInspectorCollapsed] = useState(false);

  const [dataSource, setDataSource] = useState(DATA_SOURCE_MODES.DEMO);
  const [rosUrl, setRosUrl] = useState('ws://localhost:9090');
  const [presentationMode, setPresentationMode] = useState(PRESENTATION_MODES.OPERATOR);
  const [isSimRunning, setIsSimRunning] = useState(true);
  const [activeMode, setActiveMode] = useState(FUSION_MODES.ADAPTIVE);
  const [selectedScenario, setSelectedScenario] = useState('E5');
  const [isGuideOpen, setIsGuideOpen] = useState(false);

  const [faults, setFaults] = useState(SCENARIO_PRESETS.E5);

  const storeRef = useRef(null);
  const demoProviderRef = useRef(null);
  const rosProviderRef = useRef(null);
  if (!storeRef.current) {
    storeRef.current = new TelemetryStore(DATA_SOURCE_MODES.DEMO);
    demoProviderRef.current = new DemoDataProvider(storeRef.current);
    rosProviderRef.current = new RosbridgeProvider(storeRef.current, rosUrl);
  }

  const [snapshot, setSnapshot] = useState(() => storeRef.current.getSnapshot());
  const [logs, setLogs] = useState(() => storeRef.current.getLogs());

  // Subscribe to throttled UI updates from TelemetryStore
  useEffect(() => {
    return storeRef.current.subscribe((nextSnapshot, nextLogs) => {
      setSnapshot(nextSnapshot);
      setLogs(nextLogs);
    });
  }, []);

  // Manage active data provider (explicitly separated DEMO MODE vs LIVE ROS MODE)
  useEffect(() => {
    const demo = demoProviderRef.current;
    const ros = rosProviderRef.current;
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
  }, [dataSource, isSimRunning]);

  // Sync fault/fusion config into DemoDataProvider without restarting interval
  useEffect(() => {
    demoProviderRef.current?.setConfig({ activeMode, faults });
  }, [activeMode, faults]);

  const sendLiveFaults = (nextFaults) => {
    if (dataSource !== DATA_SOURCE_MODES.LIVE_ROS) return;
    const ros = rosProviderRef.current;
    if (nextFaults.lidar_dropout > 0) ros.callFaultCommand('lidar', 'dropout', nextFaults.lidar_dropout);
    else if (nextFaults.lidar_noise > 0) ros.callFaultCommand('lidar', 'noise', nextFaults.lidar_noise);
    else ros.callFaultCommand('lidar', 'none', 0);

    if (nextFaults.imu_bias > 0) ros.callFaultCommand('imu', 'bias', nextFaults.imu_bias);
    else if (nextFaults.imu_drift > 0) ros.callFaultCommand('imu', 'drift', nextFaults.imu_drift);
    else ros.callFaultCommand('imu', 'none', 0);

    if (nextFaults.wheel_slip > 0) ros.callFaultCommand('odom', 'slip', nextFaults.wheel_slip);
    else ros.callFaultCommand('odom', 'none', 0);
  };

  const handleSelectScenario = (scId) => {
    setSelectedScenario(scId);
    const preset = SCENARIO_PRESETS[scId] || SCENARIO_PRESETS.E0;
    const nextFaults = { ...preset };
    setFaults(nextFaults);
    storeRef.current.addLog('INFO', 'FAULT_LAB', `Selected scenario ${scId}.`);
    sendLiveFaults(nextFaults);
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
      demoProviderRef.current.reset();
    } else {
      storeRef.current.reset(DATA_SOURCE_MODES.LIVE_ROS);
    }
  };

  const normalizedHealthForStrip = {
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
    <div className="h-screen w-screen overflow-hidden bg-[var(--color-paper)] text-[var(--color-ink)] flex flex-col">
      <TopBar
        onGoHome={() => setActiveTab('home')}
        dataSource={dataSource}
        onChangeDataSource={setDataSource}
        connectionStatus={snapshot.connectionStatus}
        presentationMode={presentationMode}
        onChangePresentationMode={setPresentationMode}
        activeMode={activeMode}
        onSelectMode={setActiveMode}
        isSimRunning={isSimRunning}
        onTogglePlay={() => setIsSimRunning((v) => !v)}
        onReset={handleReset}
        onOpenGuide={() => setIsGuideOpen(true)}
      />

      <div className="flex-1 flex min-h-0 overflow-hidden">
        <NavRail
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          collapsed={navCollapsed}
          onToggleCollapse={() => setNavCollapsed((v) => !v)}
        />

        <main className="flex-1 min-w-0 overflow-y-auto p-3 md:p-4 space-y-4">
          {activeTab === 'home' && (
            <HomeView
              store={storeRef.current}
              snapshot={snapshot}
              presentationMode={presentationMode}
              onLaunchStudio={() => setActiveTab('overview')}
              onTryScenario={(scId) => {
                handleSelectScenario(scId);
                handleReset();
                setActiveTab('overview');
              }}
              onOpenBenchmarks={() => setActiveTab('benchmarks')}
              onOpenGuide={() => setIsGuideOpen(true)}
            />
          )}

          {activeTab === 'overview' && (
            <div className="space-y-4">
              <PlainEnglishStatusBanner
                snapshot={snapshot}
                selectedScenario={selectedScenario}
                activeMode={activeMode}
              />
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
                <div className="xl:col-span-8">
                  <Viewport3D
                    store={storeRef.current}
                    snapshot={snapshot}
                    presentationMode={presentationMode}
                    heightClass="h-[460px]"
                  />
                </div>
                <div className="xl:col-span-4">
                  <ScenarioSelector
                    selectedScenario={selectedScenario}
                    onSelectScenario={handleSelectScenario}
                    faults={faults}
                    onChangeFault={handleChangeFault}
                  />
                </div>
              </div>
              <DiagnosticsStrip health={normalizedHealthForStrip} activeMode={activeMode} />
            </div>
          )}

          {activeTab === 'studio' && (
            <div className="space-y-3">
              <PlainEnglishStatusBanner
                snapshot={snapshot}
                selectedScenario={selectedScenario}
                activeMode={activeMode}
              />
              <Viewport3D
                store={storeRef.current}
                snapshot={snapshot}
                presentationMode={presentationMode}
                heightClass="h-[calc(100vh-19rem)]"
              />
              <LiveTelemetryPlot snapshot={snapshot} />
            </div>
          )}

          {activeTab === 'faults' && (
            <ScenarioSelector
              selectedScenario={selectedScenario}
              onSelectScenario={handleSelectScenario}
              faults={faults}
              onChangeFault={handleChangeFault}
            />
          )}

          {activeTab === 'diagnostics' && (
            <DiagnosticsStrip health={normalizedHealthForStrip} activeMode={activeMode} />
          )}

          {activeTab === 'benchmarks' && (
            <BenchmarkTable
              selectedScenario={selectedScenario}
              onSelectScenario={handleSelectScenario}
            />
          )}

          {activeTab === 'logs' && (
            <SystemLogsView
              snapshot={snapshot}
              logs={logs}
              rosUrl={rosUrl}
              onUpdateRosUrl={(url) => {
                setRosUrl(url);
                rosProviderRef.current?.setUrl(url);
              }}
              onReconnectRos={() => rosProviderRef.current?.connect()}
            />
          )}
        </main>

        {activeTab !== 'home' && (
          <InspectorPanel
            snapshot={snapshot}
            presentationMode={presentationMode}
            selectedScenario={selectedScenario}
            activeMode={activeMode}
            collapsed={inspectorCollapsed}
            onToggleCollapse={() => setInspectorCollapsed((v) => !v)}
          />
        )}
      </div>

      <ProjectGuideModal isOpen={isGuideOpen} onClose={() => setIsGuideOpen(false)} />
    </div>
  );
}
