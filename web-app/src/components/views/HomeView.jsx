import React from 'react';
import { ArrowRight, ChevronDown } from 'lucide-react';
import Viewport3D from '../../scene/Viewport3D';

const QUICK_TESTS = [
  {
    id: 'E5',
    title: 'Wet Floor (Wheel Slip)',
    plain: 'Wheels spin 50% faster than the robot actually moves.',
    win: '72.4% less error',
  },
  {
    id: 'E2',
    title: 'Laser Packet Loss',
    plain: '45% of LiDAR distance scans drop out mid-navigation.',
    win: '55.1% less error',
  },
  {
    id: 'E7',
    title: 'Total LiDAR Blackout',
    plain: 'Primary laser scanner goes offline temporarily.',
    win: '74.0% less error',
  },
  {
    id: 'E8',
    title: 'Multi-Sensor Failure',
    plain: 'Wheel slip, laser dropout, and IMU bias all at once.',
    win: '69.0% less error',
  },
];

export default function HomeView({
  store,
  snapshot,
  presentationMode,
  onLaunchStudio,
  onTryScenario,
  onOpenBenchmarks,
}) {
  return (
    <div className="max-w-5xl mx-auto px-5 md:px-8 space-y-24 pb-20">
      {/* Section 1: Calm Hero — Single Focal Point */}
      <section className="min-h-[78vh] flex flex-col justify-center py-8 space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 space-y-5">
            <div className="text-[11px] font-mono text-[var(--color-ink-muted)] tracking-wider uppercase">
              ResilientNav · Autonomous Navigation
            </div>

            <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight text-white leading-[1.12]">
              Robots that keep their bearings when sensors fail.
            </h1>

            <p className="text-sm text-[var(--color-ink-dim)] leading-relaxed">
              When a robot&apos;s wheels slip or its laser scanner drops out, standard navigation drifts off course.
              ResilientNav detects failing sensors in real time and shifts trust to healthy ones.
            </p>

            <div className="flex items-center gap-3 pt-2">
              <button
                onClick={onLaunchStudio}
                className="btn-workbench btn-primary-workbench px-5 py-2.5 text-xs font-semibold"
              >
                <span>Open 3D Studio</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <a
                href="#how-it-works"
                className="text-xs text-[var(--color-ink-dim)] hover:text-white flex items-center gap-1 px-2 py-2 transition-colors"
              >
                <span>How it works</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-7">
            <Viewport3D
              store={store}
              snapshot={snapshot}
              presentationMode={presentationMode}
              heightClass="h-[360px] md:h-[420px]"
            />
          </div>
        </div>
      </section>

      {/* Section 2: Scrollable Plain-English Explanation */}
      <section id="how-it-works" className="space-y-8 pt-4 border-t border-[var(--color-rule)]">
        <div className="max-w-xl space-y-2">
          <div className="text-[11px] font-mono text-[var(--color-accent)]">HOW IT WORKS</div>
          <h2 className="font-display text-2xl font-bold text-white">
            Three steps from sensor failure to safe recovery.
          </h2>
          <p className="text-sm text-[var(--color-ink-dim)]">
            In the 3D scene above, <span className="text-emerald-400">green</span> is where the robot truly is,{' '}
            <span className="text-red-400">red</span> is standard navigation drifting, and{' '}
            <span className="text-[var(--color-accent)]">cyan</span> is ResilientNav staying on track.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-2">
            <div className="text-xs font-mono text-[var(--color-ink-muted)]">01</div>
            <h3 className="font-display font-bold text-base text-white">Watch Every Sensor</h3>
            <p className="text-xs text-[var(--color-ink-dim)] leading-relaxed">
              Continuously scores the LiDAR, IMU, and wheel encoders from 0.0 to 1.0 by checking for dropped packets,
              noise, and wheel slip.
            </p>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-mono text-[var(--color-ink-muted)]">02</div>
            <h3 className="font-display font-bold text-base text-white">Lower Trust Smoothly</h3>
            <p className="text-xs text-[var(--color-ink-dim)] leading-relaxed">
              Instead of trusting bad data or abruptly shutting down, ResilientNav inflates the failing sensor&apos;s
              uncertainty so healthy sensors take over.
            </p>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-mono text-[var(--color-ink-muted)]">03</div>
            <h3 className="font-display font-bold text-base text-white">Recover Without Shock</h3>
            <p className="text-xs text-[var(--color-ink-dim)] leading-relaxed">
              Once a sensor stabilizes again, trust is restored gradually so the robot&apos;s map and trajectory never
              jitter.
            </p>
          </div>
        </div>
      </section>

      {/* Section 3: Try a Failure */}
      <section className="space-y-5 pt-4 border-t border-[var(--color-rule)]">
        <div className="flex items-baseline justify-between">
          <div>
            <div className="text-[11px] font-mono text-[var(--color-accent)]">INTERACTIVE TESTS</div>
            <h2 className="font-display text-xl font-bold text-white mt-1">Try a Sensor Failure in 3D</h2>
          </div>
          <button
            onClick={onOpenBenchmarks}
            className="text-xs text-[var(--color-ink-dim)] hover:text-white transition-colors"
          >
            View all 30 trials →
          </button>
        </div>

        <div className="divide-y divide-[var(--color-rule-subtle)] border-y border-[var(--color-rule)]">
          {QUICK_TESTS.map((item) => (
            <button
              key={item.id}
              onClick={() => onTryScenario(item.id)}
              className="w-full text-left py-3.5 px-2 hover:bg-[var(--color-paper-1)] transition-colors flex items-center justify-between gap-4 group"
            >
              <div className="flex items-baseline gap-4 min-w-0">
                <span className="font-mono text-xs text-[var(--color-accent)] shrink-0">{item.id}</span>
                <div>
                  <span className="text-sm font-medium text-white group-hover:text-[var(--color-accent)] transition-colors">
                    {item.title}
                  </span>
                  <span className="text-xs text-[var(--color-ink-muted)] block sm:inline sm:ml-3">
                    {item.plain}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0 font-mono text-xs">
                <span className="text-emerald-400">{item.win}</span>
                <ArrowRight className="w-3.5 h-3.5 text-[var(--color-ink-muted)] group-hover:text-white transition-colors" />
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
