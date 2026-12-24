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
  const [comparisonSnap, setComparisonSnap] = useState(null);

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

  return (
    <div className="bg-[#f9f9f9] text-[#333333] min-h-screen">
      {/* Left Scroll-Spy Menu */}
      <nav
        aria-label="Page sections"
        className="hidden lg:flex flex-col fixed left-5 top-1/2 -translate-y-1/2 w-[184px] z-20"
      >
        <div className="text-[11px] font-mono uppercase tracking-wider text-[#64748b] mb-2 pl-3">
          Contents
        </div>
        {RAIL_SECTIONS.map((sec) => {
          const isActive = activeSection === sec.id;
          return (
            <a
              key={sec.id}
              href={`#${sec.id}`}
              className={`text-[13px] leading-[1.4] py-1.5 pl-3 border-l-2 transition-colors ${
                isActive
                  ? 'border-[#0f172a] text-[#0f172a] font-semibold'
                  : 'border-[#e2e8f0] text-[#64748b] hover:text-[#0f172a]'
              }`}
            >
              <span className="mr-1.5 tabular-nums">{sec.num}</span>
              <span>{sec.label}</span>
            </a>
          );
        })}

        <div className="mt-4 pt-3 pl-3 border-t border-[#e2e8f0]">
          <button
            onClick={onOpenWorkstation}
            className="inline-flex items-center gap-1 text-[13px] font-medium text-[#0f172a] underline underline-offset-[3px] hover:opacity-70"
          >
            <span>Research Workstation</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-[1180px] mx-auto px-4 sm:px-6 lg:pl-[228px] lg:pr-10 pt-10 sm:pt-14 pb-20">
        {/* Header */}
        <header className="text-center max-w-[820px] mx-auto">
          <h1 className="text-[32px] sm:text-[42px] font-bold leading-[1.1] tracking-[-0.02em] text-[#0f172a] mb-3">
            Can a robot keep navigating when its sensors fail?
          </h1>

          <p className="text-[18px] leading-[1.5] text-[#334155] mb-2">
            <strong>ResilientNav</strong>: Fault-Aware Sensor Fusion and Navigation in ROS 2
          </p>

          <p className="text-[15px] text-[#475569] mb-1">
            Dhruv Gupta<sup>1</sup>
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
              Mobile robots use <strong>LiDAR</strong> to scan their surroundings, an <strong>IMU</strong> to measure motion,
              and <strong>wheel odometry</strong> to estimate distance travelled. In this project, an Extended Kalman
              Filter (EKF) combines IMU and odometry measurements. A separate SLAM system uses LiDAR scans to build
              a map and help locate the robot.
            </p>
            <p className="text-[16px] leading-[1.6] text-[#334155]">
              Wheel slip, missed LiDAR scans and IMU drift can make position estimates less reliable. If the system
              continues to treat faulty measurements as accurate, the robot may lose track of its position or miss
              its destination. <strong>ResilientNav</strong> tests a way to detect these problems and reduce the
              influence of unreliable IMU and odometry measurements. The goal is to improve navigation under sensor
              faults, not to assume that every fault can be recovered from.
            </p>
          </div>
        </section>

        {/* 2. Interactive Side-by-Side Comparison (Primary Experience) */}
        <section id="comparison" className="mt-12 pt-8 border-t border-[#e2e8f0]">
          <div className="max-w-[780px] mx-auto mb-5">
            <h2 className="text-[24px] font-bold tracking-[-0.01em] text-[#0f172a] mb-2">
              <span className="text-[#64748b] font-medium mr-2.5 tabular-nums">2</span>
              Comparison: fixed versus adaptive sensor weighting
            </h2>
            <p className="text-[15px] leading-[1.55] text-[#475569]">
              The two browser simulations use the same starting position, route and sensor fault settings.
              Compare a fixed-covariance estimator with one that adjusts measurement uncertainty as sensor
              health changes. This is an illustration, not a measured Gazebo result.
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
              The system monitors incoming sensor data, assigns health scores and adjusts the measurement covariance
              passed to the state estimator. Lower-confidence measurements then have less influence on its
              position estimate.
            </p>
          </div>

          <PipelineDiagram health={comparisonSnap?.health} />
        </section>

        {/* 4. Experiments & Scientific Integrity */}
        <section id="experiments" className="mt-12 pt-8 border-t border-[#e2e8f0]">
          <div className="max-w-[780px] mx-auto mb-5">
            <h2 className="text-[24px] font-bold tracking-[-0.01em] text-[#0f172a] mb-2">
              <span className="text-[#64748b] font-medium mr-2.5 tabular-nums">4</span>
              Experiments: what the results show
            </h2>
            <p className="text-[15px] leading-[1.55] text-[#475569]">
              The browser comparison and Python benchmarks use synthetic data. The ROS 2 packages are separate,
              and their end-to-end navigation performance still needs testing in Gazebo.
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
                Research workstation
              </h2>
              <p className="text-[14px] text-[#475569]">
                Inspect the robot model, coordinate frames, position-error plots and sensor diagnostics. You can also
                connect the workstation to a running ROS 2 system using <code className="font-mono">rosbridge_websocket</code>.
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
      </main>
    </div>
  );
}
