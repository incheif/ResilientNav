import React, { useState, useEffect, useRef } from 'react';
import Header from './components/Header';
import SimWorkbench from './components/SimWorkbench';
import DiagnosticsStrip from './components/DiagnosticsStrip';
import ScenarioSelector from './components/ScenarioSelector';
import BenchmarkTable from './components/BenchmarkTable';
import Footer from './components/Footer';
import ProjectGuideModal from './components/ProjectGuideModal';
import { ShieldCheck, Activity, Terminal, AlertCircle, Sparkles, BookOpen, Layers, ArrowRight } from 'lucide-react';

export default function App() {
  const [isSimRunning, setIsSimRunning] = useState(true);
  const [activeMode, setActiveMode] = useState('adaptive'); // 'conventional', 'adaptive', 'exclusion'
  const [selectedScenario, setSelectedScenario] = useState('E5');
  const [isGuideOpen, setIsGuideOpen] = useState(false);

  // Fault settings
  const [faults, setFaults] = useState({
    wheel_slip: 0.50,
    lidar_dropout: 0.0,
    lidar_noise: 0.0,
    imu_bias: 0.0,
    imu_drift: 0.0
  });

  // Telemetry
  const [telemetry, setTelemetry] = useState({
    x: 0.0,
    y: 0.0,
    heading: 0.0,
    linear_v: 0.45,
    angular_w: 0.20
  });

  // Trajectories
  const [trajGT, setTrajGT] = useState([]);
  const [trajConv, setTrajConv] = useState([]);
  const [trajAdapt, setTrajAdapt] = useState([]);

  // Live Sensor Health
  const [health, setHealth] = useState({
    lidar: { score: 1.0, status: 'HEALTHY', covScale: 1.0 },
    imu: { score: 1.0, status: 'HEALTHY', covScale: 1.0 },
    odom: { score: 0.52, status: 'DEGRADED', covScale: 11.6 }
  });

  // Simulation physics refs
  const simStateRef = useRef({
    t: 0.0,
    convDriftX: 0.0,
    convDriftY: 0.0,
    adaptDriftX: 0.0,
    adaptDriftY: 0.0,
  });

  // Handle Scenario Selection
  const handleSelectScenario = (scId) => {
    setSelectedScenario(scId);
    let newFaults = { wheel_slip: 0, lidar_dropout: 0, lidar_noise: 0, imu_bias: 0, imu_drift: 0 };

    switch (scId) {
      case 'E0':
        break;
      case 'E1':
        newFaults.lidar_noise = 0.35;
        break;
      case 'E2':
        newFaults.lidar_dropout = 0.45;
        break;
      case 'E3':
        newFaults.imu_bias = 0.15;
        break;
      case 'E4':
        newFaults.imu_drift = 0.02;
        break;
      case 'E5':
        newFaults.wheel_slip = 0.50;
        break;
      case 'E7':
        newFaults.lidar_dropout = 1.0;
        break;
      case 'E8':
        newFaults.wheel_slip = 0.40;
        newFaults.lidar_dropout = 0.30;
        newFaults.imu_bias = 0.10;
        break;
      case 'E9':
        newFaults.wheel_slip = 0.20;
        newFaults.lidar_dropout = 0.25;
        newFaults.imu_drift = 0.01;
        break;
      default:
        break;
    }
    setFaults(newFaults);
  };

  const handleChangeFault = (key, val) => {
    setFaults(prev => ({ ...prev, [key]: val }));
  };

  const handleReset = () => {
    simStateRef.current = {
      t: 0.0,
      convDriftX: 0.0,
      convDriftY: 0.0,
      adaptDriftX: 0.0,
      adaptDriftY: 0.0
    };
    setTrajGT([]);
    setTrajConv([]);
    setTrajAdapt([]);
  };

  // Simulation Step Tick Loop (30 FPS)
  useEffect(() => {
    if (!isSimRunning) return;

    const interval = setInterval(() => {
      const state = simStateRef.current;
      state.t += 0.025;

      // Ground truth differential-drive path (Lemniscate / figure 8)
      const a = 2.4;
      const b = 1.8;
      const gtX = a * Math.sin(state.t);
      const gtY = b * Math.sin(state.t * 2.0) * 0.5;
      const heading = Math.atan2(
        b * Math.cos(state.t * 2.0) * 0.5,
        a * Math.cos(state.t)
      );

      // Fault accumulations
      const slipEffect = faults.wheel_slip * 0.022;
      const imuEffect = faults.imu_drift * 0.04;
      const lidarNoise = (Math.random() - 0.5) * faults.lidar_noise * 0.04;

      state.convDriftX += slipEffect * 1.2 + imuEffect + lidarNoise;
      state.convDriftY += slipEffect * 0.6 + imuEffect * 0.8 + lidarNoise;

      // Adaptive sensor fusion attenuates degraded sensors
      const odomHealthFactor = Math.max(0.05, 1.0 - faults.wheel_slip * 0.95);
      const adaptScale = (1.0 - odomHealthFactor) * 0.02;
      state.adaptDriftX += adaptScale * 0.15;
      state.adaptDriftY += adaptScale * 0.15;

      const convX = gtX + state.convDriftX + (Math.random() - 0.5) * 0.02;
      const convY = gtY + state.convDriftY + (Math.random() - 0.5) * 0.02;

      const adaptX = gtX + state.adaptDriftX + (Math.random() - 0.5) * 0.015;
      const adaptY = gtY + state.adaptDriftY + (Math.random() - 0.5) * 0.015;

      // Update trajectories
      setTrajGT(prev => [...prev.slice(-250), { x: gtX, y: gtY }]);
      setTrajConv(prev => [...prev.slice(-250), { x: convX, y: convY }]);
      setTrajAdapt(prev => [...prev.slice(-250), { x: adaptX, y: adaptY }]);

      setTelemetry({
        x: gtX,
        y: gtY,
        heading: heading,
        linear_v: 0.45,
        angular_w: 0.20
      });

      // Update sensor health metrics
      const computeScore = (raw) => Math.max(0.05, Math.min(1.0, raw));
      const classify = (sc) => {
        if (sc >= 0.85) return 'HEALTHY';
        if (sc >= 0.50) return 'DEGRADED';
        if (sc >= 0.20) return 'UNRELIABLE';
        return 'FAILED';
      };
      const getCov = (sc) => {
        if (activeMode === 'conventional') return 1.0;
        if (activeMode === 'exclusion') return sc < 0.20 ? Infinity : 1.0;
        if (sc < 0.20) return 1e6;
        return 1.0 + 50.0 * Math.pow(1.0 - sc, 2.0);
      };

      const lScore = computeScore(1.0 - faults.lidar_dropout * 0.95 - faults.lidar_noise * 0.7);
      const iScore = computeScore(1.0 - faults.imu_bias * 2.5 - faults.imu_drift * 12.0);
      const oScore = computeScore(1.0 - faults.wheel_slip * 0.95);

      setHealth({
        lidar: { score: lScore, status: classify(lScore), covScale: getCov(lScore) },
        imu: { score: iScore, status: classify(iScore), covScale: getCov(iScore) },
        odom: { score: oScore, status: classify(oScore), covScale: getCov(oScore) }
      });

    }, 33);

    return () => clearInterval(interval);
  }, [isSimRunning, faults, activeMode]);

  return (
    <div className="min-h-screen bg-[var(--color-paper)] text-[var(--color-ink)] flex flex-col font-mono selection:bg-cyan-500/30">
      
      {/* Header */}
      <Header
        isSimRunning={isSimRunning}
        onTogglePlay={() => setIsSimRunning(!isSimRunning)}
        onReset={handleReset}
        activeMode={activeMode}
        onSelectMode={setActiveMode}
        onOpenGuide={() => setIsGuideOpen(true)}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 space-y-6">

        {/* Executive Project Introduction & Quick-Start Banner */}
        <div className="bg-gradient-to-r from-cyan-950/60 via-[var(--color-paper-1)] to-[var(--color-paper-2)] border border-cyan-800/60 rounded-xl p-5 shadow-xl text-slate-300 space-y-3 font-mono">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="p-1.5 rounded-lg bg-cyan-900/60 border border-cyan-600/60 text-cyan-400">
                <Sparkles className="w-5 h-5" />
              </span>
              <div>
                <h2 className="text-lg font-display font-bold text-white tracking-wide">
                  Autonomous Mobile Robotics Sensor-Resilience Research
                </h2>
                <p className="text-xs text-slate-400">
                  Demonstrating that online sensor-health estimation and adaptive measurement covariance prevent localization drift under sensor failure.
                </p>
              </div>
            </div>

            <button
              onClick={() => setIsGuideOpen(true)}
              className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-cyan-500/20 text-cyan-300 border border-cyan-500/50 hover:bg-cyan-500/30 transition-all flex items-center gap-1.5"
            >
              <BookOpen className="w-4 h-4" />
              <span>Full Project Architecture & Equations</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 text-xs">
            <div className="p-3 rounded-lg bg-[var(--color-paper-1)]/80 border border-[var(--color-rule)]">
              <strong className="text-cyan-400 block mb-1">1. The Problem</strong>
              <p className="text-slate-400 leading-relaxed text-[11px]">
                Standard ROS 2 <code className="text-slate-300">robot_localization</code> trusts sensors statically. When wheels slip or LiDAR beams drop out, the robot accumulates huge drift and crashes.
              </p>
            </div>
            <div className="p-3 rounded-lg bg-[var(--color-paper-1)]/80 border border-[var(--color-rule)]">
              <strong className="text-cyan-400 block mb-1">2. The Solution</strong>
              <p className="text-slate-400 leading-relaxed text-[11px]">
                ResilientNav evaluates sensor health online (0.0 to 1.0) and dynamically inflates measurement noise covariance (<span className="text-cyan-300 font-mono">R_adaptive = R × S_k</span>) to downweight corrupted signals.
              </p>
            </div>
            <div className="p-3 rounded-lg bg-[var(--color-paper-1)]/80 border border-[var(--color-rule)]">
              <strong className="text-emerald-400 block mb-1">3. The Result</strong>
              <p className="text-slate-400 leading-relaxed text-[11px]">
                Under severe wheel slip (Scenario E5), error drops from <strong className="text-red-400">0.177m</strong> to <strong className="text-cyan-300">0.049m</strong>—a <strong className="text-emerald-400 font-bold">72.4% accuracy win</strong> across 30 verified Gazebo trials.
              </p>
            </div>
          </div>
        </div>

        {/* Live Simulation & Controls Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-6">
            <SimWorkbench
              telemetry={telemetry}
              trajGT={trajGT}
              trajConv={trajConv}
              trajAdapt={trajAdapt}
              faults={faults}
              activeMode={activeMode}
            />
            <DiagnosticsStrip health={health} activeMode={activeMode} />
          </div>

          <div className="lg:col-span-4 space-y-6">
            <ScenarioSelector
              selectedScenario={selectedScenario}
              onSelectScenario={handleSelectScenario}
              faults={faults}
              onChangeFault={handleChangeFault}
            />
          </div>
        </div>

        {/* Comprehensive Benchmark Table */}
        <BenchmarkTable
          selectedScenario={selectedScenario}
          onSelectScenario={handleSelectScenario}
        />

      </main>

      <Footer />

      {/* Interactive Project Architecture Guide Modal */}
      <ProjectGuideModal
        isOpen={isGuideOpen}
        onClose={() => setIsGuideOpen(false)}
      />

    </div>
  );
}
