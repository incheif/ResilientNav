import React from 'react';
import { X, BookOpen, ShieldAlert, Cpu, GitBranch, Layers, CheckCircle2, ArrowRight } from 'lucide-react';

export default function ProjectGuideModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-4xl max-h-[90vh] bg-[var(--color-paper-1)] border border-[var(--color-rule-focus)] rounded-xl shadow-2xl overflow-hidden flex flex-col font-mono text-sm">
        
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-[var(--color-rule)] bg-[var(--color-paper-2)]">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-cyan-950 border border-cyan-700/60 text-cyan-400">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-display font-bold text-white tracking-wide">
                ResilientNav: How It Works & Architecture Guide
              </h2>
              <p className="text-xs text-[var(--color-ink-muted)]">
                Autonomous mobile robotics research on adaptive sensor uncertainty & online health estimation
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg border border-[var(--color-rule)] text-[var(--color-ink-muted)] hover:text-white hover:border-gray-500 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-slate-300 leading-relaxed">
          
          {/* Section 1: The Core Problem */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-cyan-400 font-bold text-sm uppercase tracking-wider font-display">
              <ShieldAlert className="w-4 h-4" />
              1. The Problem: Why Robots Crash During Sensor Failures
            </div>
            <p className="text-sm text-slate-300">
              Autonomous mobile robots rely on multiple complementary sensors: <strong className="text-white">2D LiDAR</strong> (for laser scanning & map alignment), <strong className="text-white">6-Axis IMU</strong> (for high-rate angular velocity & acceleration), and <strong className="text-white">Wheel Encoders</strong> (for wheel odometry).
            </p>
            <p className="text-sm text-slate-300">
              In standard robotics stacks (like default ROS 2 <code className="text-cyan-300 bg-cyan-950/60 px-1.5 py-0.5 rounded">robot_localization</code>), the Extended Kalman Filter (EKF) is configured with <em>static</em>, hardcoded measurement covariance matrices (<strong className="text-white">R</strong>). When real-world hazards occur—such as wheels slipping on wet tile, LiDAR beams failing in dust, or gyroscopes accumulating thermal drift—the filter continues to trust corrupted sensor measurements as if they were perfectly accurate. This causes severe localization drift, warped maps, missed obstacles, and complete navigation failure.
            </p>
          </div>

          {/* Section 2: ResilientNav Innovation */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm uppercase tracking-wider font-display">
              <Cpu className="w-4 h-4" />
              2. Our Solution: Online Sensor-Health & Adaptive Covariance
            </div>
            <p className="text-sm text-slate-300">
              ResilientNav introduces a real-time, online sensor-health monitoring and measurement uncertainty adaptation layer. The architecture follows a 4-stage pipeline:
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
              <div className="bg-[var(--color-paper-2)] p-3.5 rounded-lg border border-[var(--color-rule)] space-y-1">
                <span className="text-cyan-400 font-bold text-xs">Stage 1: Statistical Health Scoring</span>
                <p className="text-xs text-slate-300">
                  Each sensor stream is evaluated at runtime (0.0 to 1.0). Metrics include valid beam return ratios, Mahalanobis innovation gating, and kinematic wheel slip disparity, smoothed via Exponential Moving Average (EMA) hysteresis.
                </p>
              </div>
              <div className="bg-[var(--color-paper-2)] p-3.5 rounded-lg border border-[var(--color-rule)] space-y-1">
                <span className="text-cyan-400 font-bold text-xs">Stage 2: Continuous Covariance Inflation</span>
                <p className="text-xs text-slate-300">
                  Instead of abruptly disconnecting sensors (hard exclusion), ResilientNav exponentially inflates the measurement covariance matrix: <span className="text-cyan-300 font-mono">R_adaptive = R_nominal × e^(λ · (1 - H))</span>. Unreliable sensors are smoothly downweighted.
                </p>
              </div>
              <div className="bg-[var(--color-paper-2)] p-3.5 rounded-lg border border-[var(--color-rule)] space-y-1">
                <span className="text-cyan-400 font-bold text-xs">Stage 3: Safety Exclusion Gating</span>
                <p className="text-xs text-slate-300">
                  If health falls below critical threshold (<span className="text-amber-300 font-mono">H &lt; 0.20</span>), measurements are completely gated out to prevent covariance explosion and filter divergence.
                </p>
              </div>
              <div className="bg-[var(--color-paper-2)] p-3.5 rounded-lg border border-[var(--color-rule)] space-y-1">
                <span className="text-cyan-400 font-bold text-xs">Stage 4: Asymmetric Recovery Hysteresis</span>
                <p className="text-xs text-slate-300">
                  When a sensor recovers, trust is restored gradually over multiple confirmation cycles to prevent oscillatory switching (filter chattering).
                </p>
              </div>
            </div>
          </div>

          {/* Section 3: Understanding the 3 Trajectories */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-amber-400 font-bold text-sm uppercase tracking-wider font-display">
              <Layers className="w-4 h-4" />
              3. What You See in the Live Simulation Viewport
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex items-start gap-2.5 bg-[var(--color-paper-2)] p-3 rounded-lg border border-emerald-900/50">
                <span className="w-3 h-3 rounded-full bg-emerald-400 mt-1 shrink-0" />
                <div>
                  <strong className="text-emerald-400">Green Dashed Line (Ground Truth):</strong>
                  <p className="text-slate-300 mt-0.5">
                    The true physical trajectory of the robot simulated in Gazebo. Represents 100% ground reality.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5 bg-[var(--color-paper-2)] p-3 rounded-lg border border-red-900/50">
                <span className="w-3 h-3 rounded-full bg-red-400 mt-1 shrink-0" />
                <div>
                  <strong className="text-red-400">Red Solid Line (Conventional EKF):</strong>
                  <p className="text-slate-300 mt-0.5">
                    The estimated position produced by standard ROS 2 navigation. When faults (like wheel slip or LiDAR noise) are active, it drifts off course and crashes.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5 bg-[var(--color-paper-2)] p-3 rounded-lg border border-cyan-900/50">
                <span className="w-3 h-3 rounded-full bg-cyan-400 mt-1 shrink-0" />
                <div>
                  <strong className="text-cyan-400">Cyan Solid Line (Adaptive ResilientNav):</strong>
                  <p className="text-slate-300 mt-0.5">
                    Our adaptive system. When wheel slip occurs, it detects the disparity, scales down wheel trust, and relies on LiDAR and IMU to maintain millimeter-accurate tracking.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Section 4: Validated ROS 2 Packages */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-purple-400 font-bold text-sm uppercase tracking-wider font-display">
              <GitBranch className="w-4 h-4" />
              4. ROS 2 Package Architecture
            </div>
            <p className="text-xs text-slate-300">
              The underlying system is built as 8 modular ROS 2 Jazzy packages, tested with 20 automated unit tests (100% pass) and 30 repeatable Gazebo Harmonic trials:
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono pt-1">
              <div className="bg-[var(--color-paper-2)] p-2 rounded border border-[var(--color-rule)]">
                <div className="text-cyan-400 font-semibold">resilientnav_interfaces</div>
                <div className="text-[11px] text-[var(--color-ink-muted)]">Custom msgs & srvs</div>
              </div>
              <div className="bg-[var(--color-paper-2)] p-2 rounded border border-[var(--color-rule)]">
                <div className="text-cyan-400 font-semibold">resilientnav_description</div>
                <div className="text-[11px] text-[var(--color-ink-muted)]">URDF/Xacro diff-drive</div>
              </div>
              <div className="bg-[var(--color-paper-2)] p-2 rounded border border-[var(--color-rule)]">
                <div className="text-cyan-400 font-semibold">resilientnav_simulation</div>
                <div className="text-[11px] text-[var(--color-ink-muted)]">Gazebo Harmonic arena</div>
              </div>
              <div className="bg-[var(--color-paper-2)] p-2 rounded border border-[var(--color-rule)]">
                <div className="text-cyan-400 font-semibold">resilientnav_fault_injection</div>
                <div className="text-[11px] text-[var(--color-ink-muted)]">Configurable fault nodes</div>
              </div>
              <div className="bg-[var(--color-paper-2)] p-2 rounded border border-[var(--color-rule)]">
                <div className="text-cyan-400 font-semibold">resilientnav_sensor_health</div>
                <div className="text-[11px] text-[var(--color-ink-muted)]">Online health monitors</div>
              </div>
              <div className="bg-[var(--color-paper-2)] p-2 rounded border border-[var(--color-rule)]">
                <div className="text-cyan-400 font-semibold">resilientnav_adaptive_fusion</div>
                <div className="text-[11px] text-[var(--color-ink-muted)]">Adaptive covariance node</div>
              </div>
              <div className="bg-[var(--color-paper-2)] p-2 rounded border border-[var(--color-rule)]">
                <div className="text-cyan-400 font-semibold">resilientnav_navigation</div>
                <div className="text-[11px] text-[var(--color-ink-muted)]">Nav2 & slam_toolbox</div>
              </div>
              <div className="bg-[var(--color-paper-2)] p-2 rounded border border-[var(--color-rule)]">
                <div className="text-cyan-400 font-semibold">resilientnav_experiments</div>
                <div className="text-[11px] text-[var(--color-ink-muted)]">Automated benchmarking</div>
              </div>
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[var(--color-rule)] bg-[var(--color-paper-2)] flex items-center justify-between">
          <span className="text-xs text-[var(--color-ink-muted)]">
            Empirical Results: 72.4% error reduction under severe wheel slip (Scenario E5)
          </span>
          <button
            onClick={onClose}
            className="btn-workbench btn-primary-workbench text-xs px-4 py-1.5"
          >
            Close & Explore Simulation
          </button>
        </div>

      </div>
    </div>
  );
}
