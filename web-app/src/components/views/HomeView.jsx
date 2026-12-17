import React, { useState, useEffect, useMemo } from 'react';
import { Play, Pause, RotateCcw, ArrowUpRight } from 'lucide-react';
import Viewport3D from '../../scene/Viewport3D';
import BenchmarkTable from '../BenchmarkTable';
import ScenarioSelector from '../ScenarioSelector';
import DiagnosticsStrip from '../DiagnosticsStrip';
import LiveTelemetryPlot from '../shared/LiveTelemetryPlot';
import PlainEnglishStatusBanner from '../shared/PlainEnglishStatusBanner';
import { FUSION_MODES } from '../../types/telemetry';

const RAIL_SECTIONS = [
  { id: 'overview', num: '1', label: 'Overview' },
  { id: 'demo', num: '2', label: 'Interactive Demo' },
  { id: 'faults', num: '3', label: 'Fault Injection' },
  { id: 'benchmarks', num: '4', label: 'Benchmarks (E0–E9)' },
  { id: 'method', num: '5', label: 'How it works' },
];

const QUICK_SCENARIOS = [
  { id: 'E0', label: 'Nominal Baseline', tag: 'E0' },
  { id: 'E2', label: 'LiDAR Dropout', tag: 'E2' },
  { id: 'E5', label: 'Wheel Slip (50%)', tag: 'E5' },
  { id: 'E7', label: 'LiDAR Blackout', tag: 'E7' },
  { id: 'E8', label: 'Multi-Sensor Fault', tag: 'E8' },
];

export default function HomeView({
  store,
  snapshot,
  presentationMode,
  selectedScenario = 'E5',
  activeMode = FUSION_MODES.ADAPTIVE,
  onSelectMode,
  faults,
  onChangeFault,
  isSimRunning = true,
  onTogglePlay,
  onReset,
  onSelectInlineScenario,
  onOpenStudio,
}) {
  const [activeSection, setActiveSection] = useState('overview');

  const liveErrors = useMemo(() => {
    const gt = snapshot.trajectories?.groundTruth || [];
    const conv = snapshot.trajectories?.conventional || [];
    const adapt = snapshot.trajectories?.adaptive || [];
    const len = Math.min(gt.length, conv.length, adapt.length);
    if (len < 1) return { conv: null, adapt: null };
    const g = gt[len - 1];
    const c = conv[len - 1];
    const a = adapt[len - 1];
    return {
      conv: Math.hypot(c.x - g.x, c.y - g.y),
      adapt: Math.hypot(a.x - g.x, a.y - g.y),
    };
  }, [snapshot.trajectories]);

  useEffect(() => {
    const onScroll = () => {
      const scrollY = window.scrollY + 180;
      for (let i = RAIL_SECTIONS.length - 1; i >= 0; i--) {
        const el = document.getElementById(RAIL_SECTIONS[i].id);
        if (el && el.offsetTop <= scrollY) {
          setActiveSection(RAIL_SECTIONS[i].id);
          break;
        }
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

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
    <div className="bg-[#f9f9f9] text-[#333333] min-h-screen">
      {/* Fixed Left Scroll-Spy Rail (wide viewports >=1400px, matching 3dworldsimulator) */}
      <nav
        aria-label="Section navigation"
        className="hidden min-[1400px]:flex flex-col fixed left-[22px] top-1/2 -translate-y-1/2 max-w-[190px] z-20"
      >
        {RAIL_SECTIONS.map((sec) => {
          const isActive = activeSection === sec.id;
          return (
            <a
              key={sec.id}
              href={`#${sec.id}`}
              className={`text-[13px] leading-[1.4] py-1.5 pl-3 border-l-2 transition-colors ${
                isActive
                  ? 'border-[#333333] text-[#333333] font-medium'
                  : 'border-[#e2e2e2] text-[#9c9c9c] hover:text-[#333333]'
              }`}
            >
              <span className="mr-1.5 tabular-nums">{sec.num}</span>
              <span>{sec.label}</span>
            </a>
          );
        })}
      </nav>

      {/* Main Centered Container (max-width 1040px) */}
      <main className="max-w-[1040px] mx-auto px-4 sm:px-6 pt-10 sm:pt-16 pb-36">
        {/* Header: Centered Title, Author, Affiliation, Plain Underlined Links */}
        <header className="text-center">
          <h1 className="text-[34px] sm:text-[44px] font-bold leading-[1.08] tracking-[-0.02em] text-[#333333] max-w-[820px] mx-auto mb-3.5">
            Sensor-Failure-Aware SLAM and Autonomous Navigation in ROS 2
          </h1>

          <p className="text-[18px] leading-[1.6] text-[#333333] mb-1">
            <a
              href="#overview"
              className="hover:underline underline-offset-[3px]"
            >
              Dhruv Gupta
            </a>
            <sup className="text-[11px] text-[#6b6b6b] ml-[1px]">1</sup>
          </p>

          <p className="text-[15px] text-[#6b6b6b] mb-5">
            <sup>1</sup>Autonomous Robotics &amp; Perception Research &nbsp;&middot;&nbsp; ROS 2 Jazzy &amp; Gazebo Harmonic
          </p>

          {/* Plain Underlined Text Links (matching 3dworldsimulator) */}
          <div className="flex flex-wrap items-center justify-center gap-x-[18px] gap-y-1.5 text-[16px] text-[#333333] mb-9">
            <button
              onClick={onOpenStudio}
              className="inline-flex items-center gap-1 underline underline-offset-[3px] font-medium hover:opacity-70"
            >
              <span>Open 3D Studio</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
            <a
              href="https://github.com"
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-[3px] hover:opacity-70"
            >
              Code
            </a>
            <a href="#faults" className="underline underline-offset-[3px] hover:opacity-70">
              Fault Injection
            </a>
            <a href="#benchmarks" className="underline underline-offset-[3px] hover:opacity-70">
              Benchmarks
            </a>
            <a href="#method" className="underline underline-offset-[3px] hover:opacity-70">
              How it works
            </a>
          </div>

          {/* Teaser Figure */}
          <figure className="text-left">
            <div className="rounded-[4px] overflow-hidden border border-[#e2e2e2] bg-white">
              <Viewport3D
                store={store}
                snapshot={snapshot}
                presentationMode={presentationMode}
                heightClass="h-[380px] sm:h-[460px]"
              />
            </div>

            {/* Minimal Playback + Quick Scenario + Studio Launch Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 mt-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={onTogglePlay}
                  aria-label={isSimRunning ? 'Pause simulation' : 'Play simulation'}
                  className="w-7 h-7 rounded-full bg-white border border-[#cccccc] flex items-center justify-center text-[#333333] hover:border-[#333333] transition-colors"
                >
                  {isSimRunning ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3 ml-0.5" />}
                </button>
                <button
                  onClick={onReset}
                  aria-label="Reset simulation"
                  className="w-7 h-7 rounded-full bg-white border border-[#cccccc] flex items-center justify-center text-[#333333] hover:border-[#333333] transition-colors"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>

                <div className="flex items-center gap-1 ml-1">
                  {QUICK_SCENARIOS.map((sc) => {
                    const active = selectedScenario === sc.id;
                    return (
                      <button
                        key={sc.id}
                        onClick={() => onSelectInlineScenario?.(sc.id)}
                        title={sc.label}
                        className={`px-2 py-0.5 rounded-[4px] text-[12px] font-mono border transition-colors ${
                          active
                            ? 'bg-[#333333] text-white border-[#333333]'
                            : 'bg-white text-[#6b6b6b] border-[#e2e2e2] hover:border-[#333333] hover:text-[#333333]'
                        }`}
                      >
                        {sc.tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-[12px]">
                {liveErrors.conv !== null && (
                  <div className="flex items-center gap-2.5 font-mono tabular-nums">
                    <span className="text-[#b03a2e]">
                      Conv: {liveErrors.conv.toFixed(2)}m
                    </span>
                    <span className="text-[#1f7a3f] font-semibold">
                      Adapt: {liveErrors.adapt.toFixed(2)}m
                    </span>
                  </div>
                )}

                <select
                  value={activeMode}
                  onChange={(e) => onSelectMode?.(e.target.value)}
                  className="bg-white border border-[#e2e2e2] rounded-[4px] px-2 py-1 text-[12px] text-[#333333] focus:outline-none focus:border-[#333333] cursor-pointer"
                  aria-label="Fusion Mode"
                >
                  <option value={FUSION_MODES.ADAPTIVE}>Adaptive Fusion</option>
                  <option value={FUSION_MODES.CONVENTIONAL}>Conventional EKF</option>
                  <option value={FUSION_MODES.EXCLUSION}>Hard Exclusion</option>
                </select>

                <button
                  onClick={onOpenStudio}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[4px] bg-[#333333] text-white text-[12px] font-medium hover:bg-[#1a1a1a] transition-colors"
                >
                  <span>Open in Studio</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <figcaption className="text-[14px] text-[#6b6b6b] leading-[1.5] mt-2">
              <b className="text-[#333333] font-semibold">ResilientNav live localization under sensor faults.</b>{' '}
              The green trajectory shows ground truth, red shows conventional fixed-covariance EKF drifting under
              injected faults, and cyan shows ResilientNav maintaining tracking accuracy via online covariance scaling.
            </figcaption>
          </figure>
        </header>

        {/* Section 1: Overview */}
        <section id="overview" className="mt-28 sm:mt-36 pt-12 sm:pt-14 border-t border-[#e2e2e2]">
          <div className="max-w-[760px] mx-auto">
            <h2 className="text-[27px] font-bold leading-[1.2] tracking-[-0.01em] text-[#333333] mb-3.5">
              <span className="text-[#9c9c9c] font-medium mr-2.5 tabular-nums">1</span>
              Overview of ResilientNav
            </h2>
            <p className="text-[17px] leading-[1.55] text-[#333333] mb-4">
              Autonomous mobile robots routinely encounter progressive and intermittent sensor degradation—wheel slip on
              wet floors, LiDAR packet dropout, or thermal IMU bias drift. Conventional Extended Kalman Filter (EKF)
              localization pipelines assume fixed measurement noise covariances, causing corrupted sensors to pull state
              estimates off-trajectory.
            </p>
            <ul className="list-disc pl-5 space-y-2 text-[17px] leading-[1.55] text-[#333333]">
              <li>
                <strong className="font-semibold">Online statistical health scoring:</strong> continuously scores 2D
                LiDAR, IMU, and wheel odometry streams on a <span className="text-[#b22222] font-medium">[0, 1]</span>{' '}
                trust scale in real time.
              </li>
              <li>
                <strong className="font-semibold">Smooth covariance conditioning:</strong> scales measurement noise
                covariances dynamically without hard-switching discontinuities, achieving{' '}
                <span className="text-[#b22222] font-medium">up to 74% lower trajectory RMSE</span> than conventional EKF.
              </li>
              <li>
                <strong className="font-semibold">Reproducible E0–E9 fault suite:</strong> benchmarks localization,
                SLAM, and Nav2 navigation across ten standardized degradation scenarios in Gazebo Harmonic.
              </li>
            </ul>
          </div>
        </section>

        {/* Section 2: Interactive Demo & Scenario Switcher */}
        <section id="demo" className="mt-28 sm:mt-36 pt-12 sm:pt-14 border-t border-[#e2e2e2]">
          <div className="max-w-[760px] mx-auto mb-8">
            <h2 className="text-[27px] font-bold leading-[1.2] tracking-[-0.01em] text-[#333333] mb-3.5">
              <span className="text-[#9c9c9c] font-medium mr-2.5 tabular-nums">2</span>
              Interactive fault scenarios
            </h2>
            <p className="text-[17px] leading-[1.55] text-[#333333]">
              Select a degradation scenario below to inject faults into the live 3D simulation above and compare
              conventional EKF against ResilientNav adaptive fusion.
            </p>
          </div>

          {/* 5-card selector styled like 3dworldsimulator mode cards */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 mb-4">
            {QUICK_SCENARIOS.map((sc) => {
              const isSelected = selectedScenario === sc.id;
              return (
                <button
                  key={sc.id}
                  onClick={() => onSelectInlineScenario?.(sc.id)}
                  className={`text-left bg-white rounded-[8px] p-3 border transition-colors ${
                    isSelected
                      ? 'border-[#333333] shadow-[inset_0_0_0_1px_#333333]'
                      : 'border-[#e2e2e2] hover:border-[#9c9c9c]'
                  }`}
                >
                  <div className="text-[12px] font-mono text-[#6b6b6b]">{sc.tag}</div>
                  <div className="text-[14px] font-semibold text-[#333333] mt-0.5 leading-snug">
                    {sc.label}
                  </div>
                </button>
              );
            })}
          </div>

          <PlainEnglishStatusBanner
            snapshot={snapshot}
            selectedScenario={selectedScenario}
            activeMode={activeMode}
          />
        </section>

        {/* Section 3: Fault Injection & Live Diagnostics */}
        <section id="faults" className="mt-28 sm:mt-36 pt-12 sm:pt-14 border-t border-[#e2e2e2]">
          <div className="max-w-[760px] mx-auto mb-8">
            <h2 className="text-[27px] font-bold leading-[1.2] tracking-[-0.01em] text-[#333333] mb-3.5">
              <span className="text-[#9c9c9c] font-medium mr-2.5 tabular-nums">3</span>
              Fault injection &amp; live sensor diagnostics
            </h2>
            <p className="text-[17px] leading-[1.55] text-[#333333]">
              Tune wheel slip, LiDAR packet dropout, and IMU gyro drift in real time to observe how the health
              monitoring layer inflates covariance multipliers (<i>R</i><sub>adaptive</sub>) and bounds trajectory drift.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-5">
              <ScenarioSelector
                selectedScenario={selectedScenario}
                onSelectScenario={onSelectInlineScenario}
                faults={faults}
                onChangeFault={onChangeFault}
              />
            </div>
            <div className="lg:col-span-7 space-y-4">
              <DiagnosticsStrip health={normalizedHealthForStrip} activeMode={activeMode} />
              <LiveTelemetryPlot snapshot={snapshot} />
            </div>
          </div>
        </section>

        {/* Section 4: Benchmarks */}
        <section id="benchmarks" className="mt-28 sm:mt-36 pt-12 sm:pt-14 border-t border-[#e2e2e2]">
          <div className="max-w-[760px] mx-auto mb-8">
            <h2 className="text-[27px] font-bold leading-[1.2] tracking-[-0.01em] text-[#333333] mb-3.5">
              <span className="text-[#9c9c9c] font-medium mr-2.5 tabular-nums">4</span>
              Benchmark evaluation across E0–E9
            </h2>
            <p className="text-[17px] leading-[1.55] text-[#333333]">
              Across 30 Gazebo Harmonic trials,{' '}
              <span className="inline-block px-2 py-0.5 rounded-full text-[13px] font-semibold bg-[#1f7a3f] text-white">
                Adaptive Fusion
              </span>{' '}
              consistently outperforms{' '}
              <span className="inline-block px-2 py-0.5 rounded-full text-[13px] font-semibold bg-[#b03a2e] text-white">
                Conventional EKF
              </span>{' '}
              and hard sensor exclusion. Click any row to load that scenario in the 3D viewer.
            </p>
          </div>

          <BenchmarkTable
            selectedScenario={selectedScenario}
            onSelectScenario={(scId) => {
              onSelectInlineScenario?.(scId);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        </section>

        {/* Section 5: How it works */}
        <section id="method" className="mt-28 sm:mt-36 pt-12 sm:pt-14 border-t border-[#e2e2e2]">
          <div className="max-w-[760px] mx-auto space-y-10">
            <div>
              <h2 className="text-[27px] font-bold leading-[1.2] tracking-[-0.01em] text-[#333333] mb-3.5">
                <span className="text-[#9c9c9c] font-medium mr-2.5 tabular-nums">5</span>
                How it works
              </h2>
              <p className="text-[17px] leading-[1.55] text-[#333333]">
                ResilientNav sits between raw ROS 2 sensor drivers and the state estimator, conditioning measurement
                covariances before fusion into EKF localization, SLAM Toolbox, and Nav2.
              </p>
            </div>

            <div>
              <h3 className="text-[20px] font-bold tracking-[-0.005em] text-[#333333] mt-8 mb-2.5">
                EMA Sensor Health Scoring
              </h3>
              <p className="text-[17px] leading-[1.55] text-[#333333]">
                Each modality computes an instantaneous quality score <i>s</i>(<i>t</i>) &isin; [0, 1] from scan
                return ratios, innovation gating residuals, and wheel-IMU kinematic consistency, smoothed with an
                exponential moving average <i>H</i><sub>k</sub> = &alpha;&thinsp;<i>s</i>(<i>t</i>) + (1 &minus; &alpha;)&thinsp;<i>H</i><sub>k&minus;1</sub>.
              </p>
            </div>

            <div>
              <h3 className="text-[20px] font-bold tracking-[-0.005em] text-[#333333] mt-8 mb-2.5">
                Dynamic Covariance Conditioning
              </h3>
              <p className="text-[17px] leading-[1.55] text-[#333333]">
                Instead of abruptly dropping a noisy sensor, ResilientNav scales its nominal covariance matrix by{' '}
                <i>S</i><sub>k</sub> = 1 + &beta;&thinsp;(1 &minus; <i>H</i><sub>k</sub>)<sup>2</sup>, letting healthy
                sensors dominate state updates smoothly while avoiding filter shocks.
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
