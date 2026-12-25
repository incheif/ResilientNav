import React, { useState, useEffect } from 'react';
import { ArrowUpRight } from 'lucide-react';
import SideBySideComparison from '../SideBySideComparison';
import PipelineDiagram from '../PipelineDiagram';
import ExperimentsSection from '../ExperimentsSection';

const RAIL_SECTIONS = [
  { id: 'overview', num: '1', label: 'Overview' },
  { id: 'comparison', num: '2', label: 'Interactive Comparison' },
  { id: 'architecture', num: '3', label: 'Architecture' },
  { id: 'experiments', num: '4', label: 'Experiments' },
  { id: 'workstation', num: '5', label: 'Research Workstation' },
];

export default function HomeView({ onOpenWorkstation }) {
  const [activeSection, setActiveSection] = useState('overview');
  const [showRail, setShowRail] = useState(false);
  const [comparisonSnap, setComparisonSnap] = useState(null);

  useEffect(() => {
    const onScroll = () => {
      setShowRail(window.scrollY > 120);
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

  return (
    <div className="bg-[#f9f9f9] text-[#333333] min-h-screen">
      {/* Compact Left Scroll-Spy Menu (appears when scrolling) */}
      <nav
        aria-label="Page sections"
        className={`hidden xl:flex flex-col fixed left-4 top-1/2 -translate-y-1/2 w-[144px] z-20 transition-all duration-200 ${
          showRail ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-2 pointer-events-none'
        }`}
      >
        <div className="text-[10px] font-mono uppercase tracking-wider text-[#64748b] mb-1.5 pl-2.5">
          Contents
        </div>
        {RAIL_SECTIONS.map((sec) => {
          const isActive = activeSection === sec.id;
          return (
            <a
              key={sec.id}
              href={`#${sec.id}`}
              className={`text-[11.5px] leading-[1.35] py-1 pl-2.5 border-l-2 transition-colors ${
                isActive
                  ? 'border-[#0f172a] text-[#0f172a] font-semibold'
                  : 'border-[#e2e8f0] text-[#64748b] hover:text-[#0f172a]'
              }`}
            >
              <span className="mr-1 tabular-nums">{sec.num}</span>
              <span>{sec.label}</span>
            </a>
          );
        })}

        <div className="mt-2.5 pt-2 pl-2.5 border-t border-[#e2e8f0]">
          <button
            onClick={onOpenWorkstation}
            className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#0f172a] underline underline-offset-[3px] hover:opacity-70"
          >
            <span>Workstation</span>
            <ArrowUpRight className="w-3 h-3" />
          </button>
        </div>
      </nav>

      {/* Centered Main Content */}
      <main className="max-w-[980px] mx-auto px-4 sm:px-6 pt-10 sm:pt-14 pb-20">
        {/* Header */}
        <header className="text-center max-w-[820px] mx-auto">
          <h1 className="text-[32px] sm:text-[42px] font-bold leading-[1.1] tracking-[-0.02em] text-[#0f172a] mb-3">
            What happens when a robot&apos;s sensors fail?
          </h1>

          <p className="text-[18px] leading-[1.5] text-[#334155] mb-2">
            <strong>ResilientNav</strong>: Fault-Aware Sensor Fusion and Navigation in ROS 2
          </p>

          <p className="text-[15px] text-[#475569] mb-1">
            <a
              href="https://the-dhruvgupta-portfolio.vercel.app/"
              target="_blank"
              rel="noreferrer"
              className="hover:underline underline-offset-[3px]"
            >
              Dhruv Gupta
            </a>
            <sup>1</sup>
          </p>
          <p className="text-[13px] text-[#64748b] mb-5">
            <sup>1</sup>ROS 2 Jazzy &middot; Gazebo Harmonic &middot; Open-Source Research Project
          </p>

          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[15px] text-[#0f172a]">
            <a href="#comparison" className="underline underline-offset-[3px] font-medium hover:opacity-70">
              Interactive Comparison
            </a>
            <a href="#architecture" className="underline underline-offset-[3px] hover:opacity-70">
              Architecture
            </a>
            <a href="#experiments" className="underline underline-offset-[3px] hover:opacity-70">
              Experiments
            </a>
            <button
              onClick={onOpenWorkstation}
              className="inline-flex items-center gap-1 underline underline-offset-[3px] font-medium hover:opacity-70"
            >
              <span>Research Workstation</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
            <a
              href="https://github.com/incheif/ResilientNav"
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-[3px] hover:opacity-70"
            >
              GitHub
            </a>
          </div>
        </header>

        {/* 1. Overview */}
        <section id="overview" className="mt-10 pt-8 border-t border-[#e2e8f0]">
          <div className="max-w-[780px] mx-auto space-y-4">
            <h2 className="text-[24px] font-bold tracking-[-0.01em] text-[#0f172a]">
              <span className="text-[#64748b] font-medium mr-2.5 tabular-nums">1</span>
              Overview: What problem are we solving?
            </h2>
            <p className="text-[16px] leading-[1.6] text-[#334155]">
              Autonomous mobile robots rely on three primary sensors to estimate their position: <strong>2D LiDAR</strong>{' '}
              (matching laser scans against walls), an <strong>IMU</strong> (measuring angular velocity), and{' '}
              <strong>wheel odometry</strong> (counting wheel rotations). Standard ROS 2 localisation fuses these inputs
              using an Extended Kalman Filter (EKF) with fixed measurement covariance.
            </p>
            <p className="text-[16px] leading-[1.6] text-[#334155]">
              When a sensor degrades, such as when wheels slip on a wet floor, laser packets drop out, or an IMU drifts,
              a fixed-covariance filter keeps trusting those readings. That can cause <strong>localisation drift</strong>,{' '}
              <strong>distorted maps</strong>, and <strong>navigation failures</strong>.{' '}
              <strong>ResilientNav</strong> monitors sensor reliability in real time and adjusts each sensor&apos;s
              measurement covariance before fusion.
            </p>
          </div>
        </section>

        {/* 2. Interactive Side-by-Side Comparison (Primary Experience) */}
        <section id="comparison" className="mt-12 pt-8 border-t border-[#e2e8f0]">
          <div className="max-w-[780px] mx-auto mb-5">
            <h2 className="text-[24px] font-bold tracking-[-0.01em] text-[#0f172a] mb-2">
              <span className="text-[#64748b] font-medium mr-2.5 tabular-nums">2</span>
              Interactive comparison: Why does adaptive trust matter?
            </h2>
            <p className="text-[15px] leading-[1.55] text-[#475569]">
              Both robots below start at the same pose in the same arena with the same planned path and fault conditions.
              Compare how <strong>Conventional Navigation</strong> (fixed covariance) and <strong>ResilientNav</strong>{' '}
              (health-aware covariance scaling) respond to identical sensor faults.
            </p>
          </div>

          <SideBySideComparison onSnapshotUpdate={setComparisonSnap} />
        </section>

        {/* 3. Architecture */}
        <section id="architecture" className="mt-12 pt-8 border-t border-[#e2e8f0]">
          <div className="max-w-[780px] mx-auto mb-5">
            <h2 className="text-[24px] font-bold tracking-[-0.01em] text-[#0f172a] mb-2">
              <span className="text-[#64748b] font-medium mr-2.5 tabular-nums">3</span>
              Architecture: How does it work?
            </h2>
            <p className="text-[15px] leading-[1.55] text-[#475569]">
              ResilientNav sits between the raw sensor drivers and the state estimator, turning fault checks into
              covariance adjustments so more reliable sensors carry greater weight.
            </p>
          </div>

          <PipelineDiagram health={comparisonSnap?.health} />
        </section>

        {/* 4. Experiments & Scientific Integrity */}
        <section id="experiments" className="mt-12 pt-8 border-t border-[#e2e8f0]">
          <div className="max-w-[780px] mx-auto mb-5">
            <h2 className="text-[24px] font-bold tracking-[-0.01em] text-[#0f172a] mb-2">
              <span className="text-[#64748b] font-medium mr-2.5 tabular-nums">4</span>
              Experiments: What have we actually demonstrated?
            </h2>
            <p className="text-[15px] leading-[1.55] text-[#475569]">
              We separate illustrative browser demonstrations, synthetic Python runner outputs, and the current state of
              the ROS 2 and Gazebo integration.
            </p>
          </div>

          <ExperimentsSection />
        </section>

        {/* 5. Research Workstation */}
        <section id="workstation" className="mt-12 pt-8 border-t border-[#e2e8f0]">
          <div className="bg-white rounded-[6px] border border-[#e2e8f0] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-[20px] font-bold text-[#0f172a]">
                <span className="text-[#64748b] font-medium mr-2 tabular-nums">5</span>
                Research Workstation (3D Twin &amp; Live ROS 2)
              </h2>
              <p className="text-[14px] text-[#475569]">
                Open the full Three.js 3D workstation to inspect TF frames, live ATE plots, detailed sensor health
                diagnostics, or connect to a running Gazebo / ROS 2 stack via <code className="font-mono">rosbridge_websocket</code>.
              </p>
            </div>
            <button
              onClick={onOpenWorkstation}
              className="shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-[4px] bg-[#0f172a] text-white text-[13px] font-medium hover:bg-[#1e293b]"
            >
              <span>Open Research Workstation</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        </section>
        {/* Footer */}
        <footer className="mt-14 pt-6 border-t border-[#e2e8f0] flex flex-col sm:flex-row items-center justify-between gap-3 text-[13px] text-[#64748b]">
          <div>
            ResilientNav &middot; Built by{' '}
            <a
              href="https://the-dhruvgupta-portfolio.vercel.app/"
              target="_blank"
              rel="noreferrer"
              className="text-[#0f172a] font-medium hover:underline underline-offset-[3px]"
            >
              Dhruv Gupta
            </a>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-[#0f172a]">
            <a
              href="https://the-dhruvgupta-portfolio.vercel.app/"
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-[3px] hover:opacity-70"
            >
              Portfolio
            </a>
            <a
              href="https://github.com/incheif"
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-[3px] hover:opacity-70"
            >
              GitHub
            </a>
            <a
              href="https://www.linkedin.com/in/dhruv-gupta45"
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-[3px] hover:opacity-70"
            >
              LinkedIn
            </a>
            <a
              href="https://aero-live.onrender.com/"
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-[3px] hover:opacity-70"
            >
              AERO (Live)
            </a>
            <a
              href="https://github.com/incheif/Aero"
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-[3px] hover:opacity-70"
            >
              AERO (Code)
            </a>
          </div>
        </footer>
      </main>
    </div>
  );
}
