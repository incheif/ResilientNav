import React, { useState, useEffect, useMemo } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  ArrowUpRight,
  Compass,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import Viewport3D from '../../scene/Viewport3D';
import BenchmarkTable from '../BenchmarkTable';
import { FUSION_MODES } from '../../types/telemetry';

const RAIL_SECTIONS = [
  { id: 'what-it-is', num: '1', label: 'What this is' },
  { id: 'live-demo', num: '2', label: 'Live Demo' },
  { id: 'whats-new', num: '3', label: 'What is new' },
  { id: 'benchmarks', num: '4', label: 'Results (E0–E9)' },
  { id: 'studio-cta', num: '5', label: 'Studio Playground' },
];

const QUICK_SCENARIOS = [
  {
    id: 'E0',
    tag: 'E0',
    label: 'Normal Run',
    happening: 'All sensors work normally. True path (Green), Standard EKF (Red), and ResilientNav (Cyan) stay together.',
  },
  {
    id: 'E5',
    tag: 'E5',
    label: 'Wheel Slip (50%)',
    happening: 'Wheels spin 50% faster than ground speed. Standard EKF (Red) overshoots and drifts; ResilientNav (Cyan) down-weights wheel odom and stays on track.',
  },
  {
    id: 'E2',
    tag: 'E2',
    label: 'LiDAR Dropout',
    happening: '45% of laser scans drop out. ResilientNav inflates LiDAR covariance during blind gaps so bad scans do not pull the pose off.',
  },
  {
    id: 'E7',
    tag: 'E7',
    label: 'LiDAR Blackout',
    happening: 'Primary laser goes 100% offline. ResilientNav gates out LiDAR and falls back to IMU + wheel odometry.',
  },
  {
    id: 'E8',
    tag: 'E8',
    label: 'Multi-Fault',
    happening: 'Wheel slip, LiDAR dropout, and IMU bias happen together. Adaptive weighting balances whichever cues remain reliable.',
  },
];

const DEMO_STEPS = [
  {
    scenario: 'E0',
    mode: FUSION_MODES.ADAPTIVE,
    title: 'Step 1: Normal driving (no faults)',
    whatIsHappening:
      'Every sensor is healthy. Green is the real robot, Red is standard ROS 2 EKF, and Cyan is ResilientNav. Because nothing is broken yet, all three lines follow the same path.',
    howToExplore: 'Drag the 3D window to rotate the camera, or scroll to zoom.',
  },
  {
    scenario: 'E5',
    mode: FUSION_MODES.ADAPTIVE,
    title: 'Step 2: Injecting 50% wheel slip (E5)',
    whatIsHappening:
      'On a wet floor, wheel encoders report forward motion even though the tires are slipping. Standard EKF (Red) keeps trusting the wheels and drifts off-map. ResilientNav (Cyan) sees the mismatch against LiDAR/IMU, raises wheel covariance, and stays on the Green path.',
    howToExplore: 'Watch the live Conv vs. Adapt error numbers update below the 3D view.',
  },
  {
    scenario: 'E7',
    mode: FUSION_MODES.ADAPTIVE,
    title: 'Step 3: Total LiDAR blackout (E7)',
    whatIsHappening:
      'Now the laser scanner stops sending scans. Instead of crashing or jumping, ResilientNav drops LiDAR weight and rides out the blackout on IMU + odometry.',
    howToExplore: 'Switch the Mode dropdown to "Conventional EKF" to see what happens without adaptation.',
  },
  {
    scenario: null,
    mode: null,
    title: 'Step 4: Ready for the Studio Playground',
    whatIsHappening:
      'Now that you have seen how ResilientNav reacts to faults, scroll down to see what is new in the architecture and the 30-trial Gazebo results — or open the Studio Playground to break sensors yourself with live sliders.',
    howToExplore: 'Use the left menu to jump to any section, or click "Open Studio Playground" at the top.',
  },
];

export default function HomeView({
  store,
  snapshot,
  presentationMode,
  selectedScenario = 'E5',
  activeMode = FUSION_MODES.ADAPTIVE,
  onSelectMode,
  isSimRunning = true,
  onTogglePlay,
  onReset,
  onSelectInlineScenario,
  onOpenStudio,
}) {
  const [activeSection, setActiveSection] = useState('what-it-is');
  const [demoStep, setDemoStep] = useState(null);

  useEffect(() => {
    const onScroll = () => {
      const scrollY = window.scrollY + 200;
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

  const activeScenarioInfo =
    QUICK_SCENARIOS.find((s) => s.id === selectedScenario) || QUICK_SCENARIOS[1];

  const startGuidedDemo = () => {
    setDemoStep(0);
    onSelectMode?.(DEMO_STEPS[0].mode);
    onSelectInlineScenario?.(DEMO_STEPS[0].scenario);
    document.getElementById('live-demo')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const goToDemoStep = (idx) => {
    const clamped = Math.max(0, Math.min(DEMO_STEPS.length - 1, idx));
    setDemoStep(clamped);
    const step = DEMO_STEPS[clamped];
    if (step.mode) onSelectMode?.(step.mode);
    if (step.scenario) onSelectInlineScenario?.(step.scenario);
  };

  return (
    <div className="bg-[#f9f9f9] text-[#333333] min-h-screen">
      {/* Left Scroll-Spy Menu (visible on desktop >= 1024px) */}
      <nav
        aria-label="Page sections"
        className="hidden lg:flex flex-col fixed left-5 top-1/2 -translate-y-1/2 w-[176px] z-20"
      >
        <div className="text-[11px] font-mono uppercase tracking-wider text-[#737373] mb-2 pl-3">
          On this page
        </div>
        {RAIL_SECTIONS.map((sec) => {
          const isActive = activeSection === sec.id;
          return (
            <a
              key={sec.id}
              href={`#${sec.id}`}
              className={`text-[13px] leading-[1.4] py-1.5 pl-3 border-l-2 transition-colors ${
                isActive
                  ? 'border-[#333333] text-[#333333] font-semibold'
                  : 'border-[#e2e2e2] text-[#737373] hover:text-[#333333]'
              }`}
            >
              <span className="mr-1.5 tabular-nums">{sec.num}</span>
              <span>{sec.label}</span>
            </a>
          );
        })}

        <div className="mt-4 pt-3 pl-3 border-t border-[#e2e2e2]">
          <button
            onClick={onOpenStudio}
            className="inline-flex items-center gap-1 text-[13px] font-medium text-[#333333] underline underline-offset-[3px] hover:opacity-70"
          >
            <span>Studio Playground</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </nav>

      {/* Main Content Container (padded on lg+ so left menu never overlaps) */}
      <main className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:pl-[224px] lg:pr-10 pt-10 sm:pt-16 pb-36">
        {/* Header */}
        <header className="text-center max-w-[820px] mx-auto">
          <h1 className="text-[32px] sm:text-[42px] font-bold leading-[1.1] tracking-[-0.02em] text-[#333333] mb-3.5">
            ResilientNav: Sensor-Failure-Aware SLAM and Navigation in ROS 2
          </h1>

          <p className="text-[18px] leading-[1.6] text-[#333333] mb-1">
            <a href="#what-it-is" className="hover:underline underline-offset-[3px]">
              Dhruv Gupta
            </a>
            <sup className="text-[11px] text-[#6b6b6b] ml-[1px]">1</sup>
          </p>

          <p className="text-[15px] text-[#6b6b6b] mb-5">
            <sup>1</sup>ROS 2 Jazzy &middot; Gazebo Harmonic &middot; Nav2 &amp; SLAM Toolbox
          </p>

          {/* Plain Underlined Header Links */}
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[15px] text-[#333333] mb-4">
            <button
              onClick={startGuidedDemo}
              className="inline-flex items-center gap-1 underline underline-offset-[3px] font-medium text-[#b22222] hover:opacity-75"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Guided Demo</span>
            </button>
            <button
              onClick={onOpenStudio}
              className="inline-flex items-center gap-1 underline underline-offset-[3px] font-medium hover:opacity-70"
            >
              <span>Open Studio Playground</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
            <a
              href="https://github.com/incheif/ResilientNav"
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-[3px] hover:opacity-70"
            >
              Code
            </a>
            <a href="#whats-new" className="underline underline-offset-[3px] hover:opacity-70">
              What is new
            </a>
            <a href="#benchmarks" className="underline underline-offset-[3px] hover:opacity-70">
              Results
            </a>
          </div>
        </header>

        {/* Section 1: What this project is */}
        <section id="what-it-is" className="mt-16 pt-10 border-t border-[#e2e2e2]">
          <div className="max-w-[740px] mx-auto">
            <h2 className="text-[26px] font-bold leading-[1.2] tracking-[-0.01em] text-[#333333] mb-4">
              <span className="text-[#737373] font-medium mr-2.5 tabular-nums">1</span>
              What this project is
            </h2>
            <p className="text-[17px] leading-[1.6] text-[#333333] mb-4">
              Most mobile robots fuse LiDAR, IMU, and wheel encoders inside a fixed-covariance Extended Kalman Filter
              (EKF). That works on dry floors with clean sensors—but the moment wheels slip on a wet surface, laser
              packets drop, or an IMU drifts, the filter keeps trusting the broken numbers and pulls the robot off
              course.
            </p>
            <p className="text-[17px] leading-[1.6] text-[#333333]">
              <strong>ResilientNav</strong> is a ROS 2 Jazzy package suite that watches each sensor in real time,
              scores its reliability from 0 to 1, and scales down its weight in the EKF before bad data ruins SLAM or
              Nav2 path tracking.
            </p>
          </div>
        </section>

        {/* Section 2: Live Demo (What is happening) */}
        <section id="live-demo" className="mt-24 sm:mt-32 pt-10 border-t border-[#e2e2e2]">
          <div className="max-w-[740px] mx-auto mb-6">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h2 className="text-[26px] font-bold leading-[1.2] tracking-[-0.01em] text-[#333333]">
                <span className="text-[#737373] font-medium mr-2.5 tabular-nums">2</span>
                Live demo: see what happens under sensor faults
              </h2>
              {demoStep === null && (
                <button
                  onClick={startGuidedDemo}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[4px] border border-[#333333] bg-white text-[13px] font-medium text-[#333333] hover:bg-[#333333] hover:text-white transition-colors"
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>Start 4-Step Walkthrough</span>
                </button>
              )}
            </div>
            <p className="text-[16px] leading-[1.55] text-[#6b6b6b]">
              Pick a fault below (or start the 4-step walkthrough) to watch how standard navigation drifts while
              ResilientNav holds the true path.
            </p>
          </div>

          {/* Guided Walkthrough Card */}
          {demoStep !== null && (
            <div className="mb-4 rounded-[6px] border border-[#333333] bg-white p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-mono uppercase tracking-wider text-[#b22222] font-semibold">
                  Guided Demo &middot; Step {demoStep + 1} of {DEMO_STEPS.length}
                </span>
                <button
                  onClick={() => setDemoStep(null)}
                  className="text-[#6b6b6b] hover:text-[#333333] p-0.5"
                  aria-label="Close guided demo"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="text-[16px] font-bold text-[#333333]">
                {DEMO_STEPS[demoStep].title}
              </div>
              <p className="text-[14px] leading-[1.55] text-[#333333]">
                {DEMO_STEPS[demoStep].whatIsHappening}
              </p>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#e2e2e2]">
                <span className="text-[12px] text-[#6b6b6b]">
                  <strong className="text-[#333333]">Tip:</strong> {DEMO_STEPS[demoStep].howToExplore}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => goToDemoStep(demoStep - 1)}
                    disabled={demoStep === 0}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[4px] border border-[#e2e2e2] text-[12px] text-[#333333] disabled:opacity-40 hover:border-[#333333]"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>Back</span>
                  </button>
                  {demoStep < DEMO_STEPS.length - 1 ? (
                    <button
                      onClick={() => goToDemoStep(demoStep + 1)}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-[4px] bg-[#333333] text-white text-[12px] font-medium hover:bg-[#1a1a1a]"
                    >
                      <span>Next Step</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <button
                      onClick={() => setDemoStep(null)}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-[4px] bg-[#1f7a3f] text-white text-[12px] font-medium hover:opacity-90"
                    >
                      <span>Done</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 3D Viewport */}
          <figure className="text-left">
            <div className="rounded-[4px] overflow-hidden border border-[#e2e2e2] bg-white">
              <Viewport3D
                store={store}
                snapshot={snapshot}
                presentationMode={presentationMode}
                heightClass="h-[380px] sm:h-[450px]"
              />
            </div>

            {/* Plain-English Legend & Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 mt-2 rounded-[4px] bg-white border border-[#e2e2e2] text-[12px] text-[#6b6b6b]">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#1f7a3f]" />
                  <span><strong className="text-[#333333]">Green:</strong> True Robot</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#b03a2e]" />
                  <span><strong className="text-[#333333]">Red:</strong> Standard Nav (Drifts)</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#0284c7]" />
                  <span><strong className="text-[#333333]">Cyan:</strong> ResilientNav (Safe)</span>
                </span>
              </div>
              <span className="text-[11px] text-[#737373]">
                Drag to orbit &middot; Scroll to zoom
              </span>
            </div>

            {/* Playback + Scenario Pills + Error Readout */}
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

                <div className="flex flex-wrap items-center gap-1 ml-1">
                  {QUICK_SCENARIOS.map((sc) => {
                    const active = selectedScenario === sc.id;
                    return (
                      <button
                        key={sc.id}
                        onClick={() => onSelectInlineScenario?.(sc.id)}
                        className={`px-2.5 py-1 rounded-[4px] text-[12px] font-mono border transition-colors ${
                          active
                            ? 'bg-[#333333] text-white border-[#333333]'
                            : 'bg-white text-[#6b6b6b] border-[#e2e2e2] hover:border-[#333333] hover:text-[#333333]'
                        }`}
                      >
                        {sc.tag}: {sc.label}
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
                  id="research-fusion-mode"
                  name="fusion_mode"
                  value={activeMode}
                  onChange={(e) => onSelectMode?.(e.target.value)}
                  className="bg-white border border-[#e2e2e2] rounded-[4px] px-2 py-1 text-[12px] text-[#333333] focus:outline-none focus:border-[#333333] cursor-pointer"
                  aria-label="Fusion Mode"
                >
                  <option value={FUSION_MODES.ADAPTIVE}>Adaptive Fusion</option>
                  <option value={FUSION_MODES.CONVENTIONAL}>Conventional EKF</option>
                  <option value={FUSION_MODES.EXCLUSION}>Hard Exclusion</option>
                </select>
              </div>
            </div>

            {/* Plain-English status of what is happening right now */}
            <div className="mt-3 px-3.5 py-2.5 rounded-[4px] bg-white border border-[#e2e2e2] text-[13px] text-[#333333]">
              <strong>Right now ({activeScenarioInfo.tag} — {activeScenarioInfo.label}):</strong>{' '}
              {activeScenarioInfo.happening}
            </div>
          </figure>
        </section>

        {/* Section 3: What is new */}
        <section id="whats-new" className="mt-24 sm:mt-32 pt-10 border-t border-[#e2e2e2]">
          <div className="max-w-[740px] mx-auto space-y-6">
            <div>
              <h2 className="text-[26px] font-bold leading-[1.2] tracking-[-0.01em] text-[#333333] mb-4">
                <span className="text-[#737373] font-medium mr-2.5 tabular-nums">3</span>
                What is new in ResilientNav
              </h2>
              <p className="text-[17px] leading-[1.6] text-[#333333]">
                Standard ROS 2 localization (<code className="font-mono text-[15px]">robot_localization</code> +{' '}
                <code className="font-mono text-[15px]">slam_toolbox</code>) either trusts every sensor equally or
                forces you to write brittle on/off cutoffs. ResilientNav adds three new pieces:
              </p>
            </div>

            <div className="space-y-6">
              <div>
                <h3 className="text-[19px] font-bold text-[#333333] mb-1.5">
                  1. Per-sensor health scoring (<code className="font-mono text-[15px] font-normal">resilientnav_sensor_health</code>)
                </h3>
                <p className="text-[16px] leading-[1.6] text-[#333333]">
                  Tracks valid LiDAR beam ratios, wheel-vs-IMU speed disparity, and gyro innovation residuals, then
                  smooths each stream with an exponential moving average (<i>H</i><sub>k</sub> = &alpha;&thinsp;<i>s</i>(<i>t</i>) + (1 &minus; &alpha;)&thinsp;<i>H</i><sub>k&minus;1</sub>) so brief glitches do not cause chatter.
                </p>
              </div>

              <div>
                <h3 className="text-[19px] font-bold text-[#333333] mb-1.5">
                  2. Smooth covariance scaling instead of hard cutoffs (<code className="font-mono text-[15px] font-normal">resilientnav_adaptive_fusion</code>)
                </h3>
                <p className="text-[16px] leading-[1.6] text-[#333333]">
                  Rather than abruptly dropping a noisy sensor (which causes position jumps), ResilientNav inflates its
                  measurement covariance by <i>S</i><sub>k</sub> = 1 + &beta;&thinsp;(1 &minus; <i>H</i><sub>k</sub>)<sup>2</sup>.
                  During 50% wheel slip (E5), wheel covariance scales &times;11.6 automatically, cutting trajectory error
                  by <span className="text-[#b22222] font-semibold">72.4%</span> (0.177m down to 0.049m).
                </p>
              </div>

              <div>
                <h3 className="text-[19px] font-bold text-[#333333] mb-1.5">
                  3. Standardized E0–E9 Gazebo fault suite (<code className="font-mono text-[15px] font-normal">resilientnav_fault_injection</code>)
                </h3>
                <p className="text-[16px] leading-[1.6] text-[#333333]">
                  Injects repeatable Gaussian noise, packet dropout, gyro bias, thermal drift, and wheel slip in Gazebo
                  Harmonic so different fusion strategies can be compared under identical conditions.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 4: Benchmarks */}
        <section id="benchmarks" className="mt-24 sm:mt-32 pt-10 border-t border-[#e2e2e2]">
          <div className="max-w-[740px] mx-auto mb-6">
            <h2 className="text-[26px] font-bold leading-[1.2] tracking-[-0.01em] text-[#333333] mb-3">
              <span className="text-[#737373] font-medium mr-2.5 tabular-nums">4</span>
              Measured results across 30 Gazebo trials (E0–E9)
            </h2>
            <p className="text-[16px] leading-[1.55] text-[#333333]">
              Comparison of{' '}
              <span className="inline-block px-2 py-0.5 rounded-full text-[12px] font-semibold bg-[#1f7a3f] text-white">
                Adaptive Fusion
              </span>{' '}
              against{' '}
              <span className="inline-block px-2 py-0.5 rounded-full text-[12px] font-semibold bg-[#b03a2e] text-white">
                Conventional EKF
              </span>{' '}
              and hard sensor exclusion. Click any row to preview that scenario in the Live Demo above.
            </p>
          </div>

          <BenchmarkTable
            selectedScenario={selectedScenario}
            onSelectScenario={(scId) => {
              onSelectInlineScenario?.(scId);
              document.getElementById('live-demo')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
          />
        </section>

        {/* Section 5: Ready for Studio Playground */}
        <section id="studio-cta" className="mt-24 sm:mt-32 pt-10 border-t border-[#e2e2e2]">
          <div className="max-w-[740px] mx-auto rounded-[6px] border border-[#e2e2e2] bg-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="space-y-1.5">
              <h2 className="text-[22px] font-bold text-[#333333]">
                <span className="text-[#737373] font-medium mr-2 tabular-nums">5</span>
                Try it yourself in the Studio Playground
              </h2>
              <p className="text-[15px] text-[#6b6b6b] leading-relaxed">
                Open the dedicated Studio to drag live wheel-slip, LiDAR-dropout, and IMU-drift sliders, inspect
                per-sensor health gauges, and plot real-time ATE drift curves.
              </p>
            </div>
            <button
              onClick={onOpenStudio}
              className="shrink-0 inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-[4px] bg-[#333333] text-white text-[14px] font-medium hover:bg-[#1a1a1a] transition-colors"
            >
              <span>Open Studio Playground</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
