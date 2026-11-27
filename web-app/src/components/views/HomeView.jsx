import React from 'react';
import { ArrowRight, BarChart3, BookOpen } from 'lucide-react';
import Viewport3D from '../../scene/Viewport3D';

const QUICK_TESTS = [
  {
    id: 'E5',
    title: 'Wet Floor (Wheel Slip 50%)',
    plain: 'Drive wheels spin faster than the robot moves.',
    win: '72.4% less error',
    rmse: '0.049m vs 0.177m',
  },
  {
    id: 'E2',
    title: 'LiDAR Packet Dropout (45%)',
    plain: 'Nearly half of laser scan returns are lost mid-run.',
    win: '55.1% less error',
    rmse: '0.042m vs 0.094m',
  },
  {
    id: 'E7',
    title: 'Total LiDAR Blackout (100%)',
    plain: 'Laser scanner goes completely offline temporarily.',
    win: '74.0% less error',
    rmse: '0.057m vs 0.220m',
  },
  {
    id: 'E8',
    title: 'Simultaneous Multi-Fault',
    plain: 'Wheel slip + LiDAR dropout + IMU bias combined.',
    win: '69.0% less error',
    rmse: '0.046m vs 0.148m',
  },
];

export default function HomeView({
  store,
  snapshot,
  presentationMode,
  onLaunchStudio,
  onTryScenario,
  onOpenBenchmarks,
  onOpenGuide,
}) {
  return (
    <div className="max-w-6xl mx-auto py-6 px-4 md:px-6 space-y-10">
      {/* Split Hero with Live 3D Digital Twin */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center border-b border-[var(--color-rule)] pb-8">
        <div className="lg:col-span-5 space-y-5">
          <div className="inline-flex items-center gap-2 text-[11px] font-mono text-[var(--color-ink-dim)]">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-accent)] animate-pulse-subtle" />
            <span>ROS 2 JAZZY · GAZEBO HARMONIC</span>
          </div>

          <h1 className="font-display text-3xl md:text-[38px] font-bold tracking-tight text-white leading-[1.12]">
            Self-Healing Navigation When Robot Sensors Fail.
          </h1>

          <p className="text-sm text-[var(--color-ink-dim)] leading-relaxed">
            When wheels slip on wet floors or laser scans drop out, standard navigation blindly trusts broken readings
            and drifts off course. <span className="text-white">ResilientNav</span> scores every sensor live and shifts
            trust to healthy ones automatically.
          </p>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              onClick={onLaunchStudio}
              className="btn-workbench btn-primary-workbench px-4 py-2 text-xs font-semibold"
            >
              <span>Launch 3D Studio</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button onClick={onOpenBenchmarks} className="btn-workbench px-3.5 py-2 text-xs">
              <BarChart3 className="w-3.5 h-3.5 text-[var(--color-accent)]" />
              <span>Benchmarks</span>
            </button>
            <button onClick={onOpenGuide} className="btn-workbench px-3.5 py-2 text-xs text-[var(--color-ink-dim)]">
              <BookOpen className="w-3.5 h-3.5" />
              <span>Equations</span>
            </button>
          </div>

          {/* Inline Legend */}
          <div className="pt-3 border-t border-[var(--color-rule-subtle)] grid grid-cols-3 gap-2 text-[11px]">
            <div>
              <div className="flex items-center gap-1.5 font-medium text-emerald-400">
                <span className="w-2 h-0.5 bg-emerald-400" />
                True Path
              </div>
              <div className="text-[var(--color-ink-muted)] mt-0.5">Ground truth</div>
            </div>
            <div>
              <div className="flex items-center gap-1.5 font-medium text-red-400">
                <span className="w-2 h-0.5 bg-red-400" />
                Standard EKF
              </div>
              <div className="text-[var(--color-ink-muted)] mt-0.5">Drifts on fault</div>
            </div>
            <div>
              <div className="flex items-center gap-1.5 font-medium text-[var(--color-accent)]">
                <span className="w-2 h-0.5 bg-[var(--color-accent)]" />
                ResilientNav
              </div>
              <div className="text-[var(--color-ink-muted)] mt-0.5">Stays on track</div>
            </div>
          </div>
        </div>

        {/* Live Interactive 3D Preview */}
        <div className="lg:col-span-7">
          <Viewport3D
            store={store}
            snapshot={snapshot}
            presentationMode={presentationMode}
            heightClass="h-[360px] md:h-[400px]"
          />
        </div>
      </section>

      {/* Hairline 3-Stage Architecture Strip (Zero Card Soup) */}
      <section className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[var(--color-rule)] border border-[var(--color-rule)] bg-[var(--color-paper-1)] rounded">
        <div className="p-5 space-y-2">
          <div className="text-[11px] font-mono text-[var(--color-accent)]">01 · WATCH</div>
          <h2 className="font-display font-bold text-sm text-white">Score Sensor Health</h2>
          <p className="text-xs text-[var(--color-ink-dim)] leading-relaxed">
            Monitors LiDAR beam returns, IMU yaw consistency, and wheel slip in real time on a{' '}
            <span className="font-mono text-white">0.0–1.0</span> scale.
          </p>
          <div className="text-[11px] font-mono text-[var(--color-ink-muted)] pt-1">/sensor_health</div>
        </div>

        <div className="p-5 space-y-2">
          <div className="text-[11px] font-mono text-[var(--color-accent)]">02 · ADAPT</div>
          <h2 className="font-display font-bold text-sm text-white">Inflate Bad Uncertainty</h2>
          <p className="text-xs text-[var(--color-ink-dim)] leading-relaxed">
            Smoothly scales measurement covariance (<span className="font-mono text-white">R_adaptive</span>) so
            corrupted sensors are downweighted without crashing.
          </p>
          <div className="text-[11px] font-mono text-[var(--color-ink-muted)] pt-1">resilientnav_adaptive_fusion</div>
        </div>

        <div className="p-5 space-y-2">
          <div className="text-[11px] font-mono text-[var(--color-accent)]">03 · RECOVER</div>
          <h2 className="font-display font-bold text-sm text-white">Restore Without Shock</h2>
          <p className="text-xs text-[var(--color-ink-dim)] leading-relaxed">
            When a sensor comes back online, asymmetric hysteresis restores trust gradually to prevent filter chatter.
          </p>
          <div className="text-[11px] font-mono text-[var(--color-ink-muted)] pt-1">30 Gazebo Harmonic Trials</div>
        </div>
      </section>

      {/* Tabular Quick-Launch Fault Scenarios */}
      <section className="space-y-3 pb-4">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-base font-bold text-white">Try a Sensor Failure in 3D</h2>
          <span className="text-xs text-[var(--color-ink-muted)]">Click any row to launch</span>
        </div>

        <div className="border border-[var(--color-rule)] rounded bg-[var(--color-paper-1)] divide-y divide-[var(--color-rule-subtle)]">
          {QUICK_TESTS.map((item) => (
            <button
              key={item.id}
              onClick={() => onTryScenario(item.id)}
              className="w-full text-left px-4 py-3 hover:bg-[var(--color-paper-2)] transition-colors flex flex-wrap items-center justify-between gap-3 group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="font-mono text-xs font-bold text-[var(--color-accent)] w-6">{item.id}</span>
                <div>
                  <div className="text-xs font-semibold text-white group-hover:text-[var(--color-accent)] transition-colors">
                    {item.title}
                  </div>
                  <div className="text-[11px] text-[var(--color-ink-muted)]">{item.plain}</div>
                </div>
              </div>

              <div className="flex items-center gap-4 font-mono text-[11px]">
                <span className="text-[var(--color-ink-dim)] hidden sm:inline">{item.rmse}</span>
                <span className="text-emerald-400 font-semibold">{item.win}</span>
                <ArrowRight className="w-3.5 h-3.5 text-[var(--color-ink-muted)] group-hover:text-white group-hover:translate-x-0.5 transition-all" />
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
