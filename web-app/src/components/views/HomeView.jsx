import React from 'react';
import {
  ArrowRight,
  ShieldCheck,
  Activity,
  Sliders,
  BarChart3,
  AlertTriangle,
  Cpu,
  Radio,
  CheckCircle2,
} from 'lucide-react';

const QUICK_TESTS = [
  {
    id: 'E5',
    badge: 'Most Dramatic',
    title: 'Wet Floor (Wheel Slip)',
    plain: 'Wheels spin at 50% slip without moving the robot forward.',
    result: '72.4% less error (0.049m vs 0.177m)',
  },
  {
    id: 'E2',
    badge: 'LiDAR Fault',
    title: 'Laser Packet Dropout',
    plain: '45% of 2D LiDAR laser scans are lost mid-navigation.',
    result: '55.1% less error (0.042m vs 0.094m)',
  },
  {
    id: 'E7',
    badge: 'Extreme',
    title: 'Total LiDAR Blackout',
    plain: 'Primary laser scanner goes 100% offline temporarily.',
    result: '74.0% less error (0.057m vs 0.220m)',
  },
  {
    id: 'E8',
    badge: 'Multi-Fault',
    title: 'Simultaneous Sensor Failure',
    plain: 'Wheel slip + LiDAR dropout + IMU bias all at once.',
    result: '69.0% less error (0.046m vs 0.148m)',
  },
];

export default function HomeView({ onLaunchStudio, onTryScenario, onOpenBenchmarks, onOpenGuide }) {
  return (
    <div className="max-w-6xl mx-auto py-8 px-4 md:px-6 space-y-12">
      {/* Hero Section */}
      <section className="rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-1)] p-6 md:p-10 space-y-6">
        <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
          <span className="px-2.5 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/60">
            ROS 2 Jazzy · Gazebo Harmonic
          </span>
          <span className="px-2.5 py-0.5 rounded bg-[var(--color-paper-2)] text-slate-300 border border-[var(--color-rule)]">
            3D Digital Twin · Live Fault Lab
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight text-white leading-tight">
              Self-Healing Navigation When Robot Sensors Fail
            </h1>
            <p className="text-sm md:text-base text-slate-300 leading-relaxed">
              Autonomous robots rely on <strong>wheels</strong>, a <strong>laser scanner (LiDAR)</strong>, and a{' '}
              <strong>motion sensor (IMU)</strong> to know where they are. When a wheel slips on a wet floor or a
              sensor drops out, standard robots blindly trust the broken data and crash.{' '}
              <span className="text-cyan-300 font-medium">
                ResilientNav detects failing sensors in real time and automatically shifts trust to healthy ones.
              </span>
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                onClick={onLaunchStudio}
                className="btn-workbench btn-primary-workbench px-5 py-2.5 text-sm font-semibold flex items-center gap-2"
              >
                <span>Launch 3D Studio</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={onOpenBenchmarks}
                className="btn-workbench px-4 py-2.5 text-sm text-slate-200 flex items-center gap-2"
              >
                <BarChart3 className="w-4 h-4 text-cyan-400" />
                <span>View 30-Trial Benchmarks</span>
              </button>
              <button
                onClick={onOpenGuide}
                className="btn-workbench px-4 py-2.5 text-sm text-slate-300"
              >
                Technical Equations
              </button>
            </div>
          </div>

          {/* Plain-English Visual Legend Box */}
          <div className="lg:col-span-5 rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper)] p-5 space-y-3.5">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              What You Will See in the 3D Studio
            </div>
            <div className="space-y-2.5 text-xs">
              <div className="flex items-start gap-3 p-2.5 rounded bg-[var(--color-paper-1)] border border-[var(--color-rule-subtle)]">
                <span className="w-3 h-3 rounded-full bg-emerald-400 mt-0.5 shrink-0" />
                <div>
                  <div className="font-semibold text-emerald-300">Green Line — True Robot Position</div>
                  <div className="text-slate-400 mt-0.5">
                    Where the robot actually is in the room (Ground Truth for evaluation).
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-3 p-2.5 rounded bg-[var(--color-paper-1)] border border-[var(--color-rule-subtle)]">
                <span className="w-3 h-3 rounded-full bg-red-400 mt-0.5 shrink-0" />
                <div>
                  <div className="font-semibold text-red-300">Red Line — Standard Robot (Conventional EKF)</div>
                  <div className="text-slate-400 mt-0.5">
                    Trusts broken sensors equally, causing it to drift off course and hit walls.
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-3 p-2.5 rounded bg-[var(--color-paper-1)] border border-[var(--color-rule-subtle)]">
                <span className="w-3 h-3 rounded-full bg-cyan-400 mt-0.5 shrink-0" />
                <div>
                  <div className="font-semibold text-cyan-300">Cyan Line — ResilientNav (Adaptive Fusion)</div>
                  <div className="text-slate-400 mt-0.5">
                    Ignores bad readings automatically and stays locked onto the true path.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Key Metrics Strip */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { value: '72.4%', label: 'Less Error Under Wheel Slip', sub: '0.049m vs 0.177m RMSE' },
          { value: '74.0%', label: 'Error Cut in LiDAR Blackout', sub: 'Safe kinematic fallback' },
          { value: '3 Sensors', label: 'Monitored Continuously', sub: 'LiDAR · IMU · Wheel Odom' },
          { value: 'E0 – E9', label: 'Fault Scenarios Tested', sub: '30 Gazebo Harmonic trials' },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper-1)] p-4"
          >
            <div className="font-display text-2xl font-bold text-cyan-300">{stat.value}</div>
            <div className="text-xs font-semibold text-white mt-1">{stat.label}</div>
            <div className="text-[11px] text-slate-400 font-mono mt-0.5">{stat.sub}</div>
          </div>
        ))}
      </section>

      {/* How It Works (Layman + Engineer) */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-xl font-bold text-white">How It Works in 3 Steps</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Plain-language overview alongside the underlying ROS 2 pipeline.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper-1)] p-5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-cyan-400 font-bold">STEP 01 · WATCH</span>
              <Activity className="w-4 h-4 text-cyan-400" />
            </div>
            <h3 className="font-display font-bold text-base text-white">Score Sensor Health</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Every sensor gets a live reliability score from <strong>0.0 (broken)</strong> to{' '}
              <strong>1.0 (healthy)</strong> by checking for dropped laser beams, wheel-vs-gyro mismatch, and noise.
            </p>
            <div className="pt-2 border-t border-[var(--color-rule-subtle)] text-[11px] font-mono text-slate-400">
              Node: resilientnav_sensor_health → /sensor_health
            </div>
          </div>

          <div className="rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper-1)] p-5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-cyan-400 font-bold">STEP 02 · ADAPT</span>
              <ShieldCheck className="w-4 h-4 text-cyan-400" />
            </div>
            <h3 className="font-display font-bold text-base text-white">Dial Down Bad Sensors</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Instead of blindly trusting a slipping wheel or abruptly crashing, ResilientNav smoothly inflates its
              uncertainty (<code className="font-mono text-cyan-300">R_adaptive</code>) so the EKF trusts healthy sensors.
            </p>
            <div className="pt-2 border-t border-[var(--color-rule-subtle)] text-[11px] font-mono text-slate-400">
              Node: resilientnav_adaptive_fusion → robot_localization
            </div>
          </div>

          <div className="rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper-1)] p-5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-cyan-400 font-bold">STEP 03 · RECOVER</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            </div>
            <h3 className="font-display font-bold text-base text-white">Recover Without Shock</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              When a sensor comes back online (e.g., robot leaves a wet patch), trust is restored gradually so the
              navigation map stays stable without sudden jumps.
            </p>
            <div className="pt-2 border-t border-[var(--color-rule-subtle)] text-[11px] font-mono text-slate-400">
              Demo Mode (Synthetic) ↔ Live ROS 2 (rosbridge)
            </div>
          </div>
        </div>
      </section>

      {/* Try a Fault Right Now */}
      <section className="space-y-4 pb-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-bold text-white">Try a Sensor Failure Yourself</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Click any scenario below to open the 3D Studio with that fault active.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {QUICK_TESTS.map((item) => (
            <button
              key={item.id}
              onClick={() => onTryScenario(item.id)}
              className="text-left rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper-1)] hover:border-cyan-500/60 hover:bg-[var(--color-paper-2)] p-4 transition-colors flex flex-col justify-between space-y-3"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className="text-cyan-400 font-bold">{item.id}</span>
                  <span className="px-1.5 py-0.5 rounded bg-[var(--color-paper)] text-slate-400 border border-[var(--color-rule-subtle)]">
                    {item.badge}
                  </span>
                </div>
                <div className="font-display font-bold text-sm text-white">{item.title}</div>
                <p className="text-xs text-slate-400 leading-relaxed">{item.plain}</p>
              </div>
              <div className="pt-2 border-t border-[var(--color-rule-subtle)] flex items-center justify-between text-[11px]">
                <span className="text-emerald-400 font-mono">{item.result}</span>
                <ArrowRight className="w-3.5 h-3.5 text-cyan-400" />
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
