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
            <p className="text-sm text-slate-700">
              In standard robotics stacks (such as default ROS 2 <code className="text-sky-700 bg-sky-50 px-1.5 py-0.5 rounded">robot_localization</code>), the Extended Kalman Filter (EKF) uses static measurement covariance matrices (<strong>R</strong>). When faults occur, such as wheels slipping on wet tile, LiDAR beams dropping in dust, or gyroscopes accumulating thermal drift, the filter continues to trust unreliable measurements. This can cause localisation drift, distorted maps, and navigation failures.
            </p>
          </div>

          {/* Section 2: ResilientNav Innovation */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-emerald-700 font-bold text-sm uppercase tracking-wider font-display">
              <Cpu className="w-4 h-4" />
              2. ResilientNav: Online Sensor Health and Adaptive Covariance
            </div>
            <p className="text-sm text-slate-700">
              ResilientNav monitors sensor reliability and adjusts how much each measurement influences the robot&apos;s position estimate:
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
              <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200 space-y-1">
                <span className="text-sky-700 font-bold text-xs">Stage 1: Statistical Health Scoring</span>
                <p className="text-xs text-slate-700">
                  Each sensor stream is scored from 0.0 to 1.0 using valid beam ratios, innovation checks, and wheel-vs-IMU disparity, smoothed with an Exponential Moving Average (EMA).
                </p>
              </div>
              <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200 space-y-1">
                <span className="text-sky-700 font-bold text-xs">Stage 2: Polynomial Covariance Scaling</span>
                <p className="text-xs text-slate-700">
                  Instead of abruptly disconnecting sensors, ResilientNav scales measurement covariance using <span className="text-sky-700 font-mono">S_k = 1.0 + 50.0 × (1 - H)^2</span> so unreliable readings carry less weight.
                </p>
              </div>
              <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200 space-y-1">
                <span className="text-sky-700 font-bold text-xs">Stage 3: Safety Exclusion Gating</span>
                <p className="text-xs text-slate-700">
                  If health falls below the threshold (<span className="text-amber-700 font-mono">H &lt; 0.20</span>), measurements are heavily penalised (or gated out in exclusion mode) to protect the state estimate.
                </p>
              </div>
              <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200 space-y-1">
                <span className="text-sky-700 font-bold text-xs">Stage 4: Gradual Recovery</span>
                <p className="text-xs text-slate-700">
                  When a sensor recovers, EMA smoothing restores trust gradually over multiple cycles to avoid oscillatory switching.
                </p>
              </div>
            </div>
          </div>

          {/* Section 3: Understanding the 3 Trajectories */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-amber-700 font-bold text-sm uppercase tracking-wider font-display">
              <Layers className="w-4 h-4" />
              3. What You See in the Simulation Viewport
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex items-start gap-2.5 bg-slate-50 p-3 rounded-lg border border-emerald-200">
                <span className="w-3 h-3 rounded-full bg-emerald-600 mt-1 shrink-0" />
                <div>
                  <strong className="text-emerald-800">Green Line (Ground Truth):</strong>
                  <p className="text-slate-700 mt-0.5">
                    The actual physical trajectory of the robot in the simulation.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5 bg-slate-50 p-3 rounded-lg border border-red-200">
                <span className="w-3 h-3 rounded-full bg-red-600 mt-1 shrink-0" />
                <div>
                  <strong className="text-red-800">Red Line (Conventional EKF):</strong>
                  <p className="text-slate-700 mt-0.5">
                    The estimated position produced by fixed-covariance fusion, which may drift when faults are active.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5 bg-slate-50 p-3 rounded-lg border border-sky-200">
                <span className="w-3 h-3 rounded-full bg-sky-600 mt-1 shrink-0" />
                <div>
                  <strong className="text-sky-800">Cyan / Blue Line (Adaptive ResilientNav):</strong>
                  <p className="text-slate-700 mt-0.5">
                    The adaptive estimate, which lowers trust in degraded odometry or IMU readings and relies more on healthy sensors.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Section 4: Validated ROS 2 Packages */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-slate-800 font-bold text-sm uppercase tracking-wider font-display">
              <GitBranch className="w-4 h-4" />
              4. ROS 2 Package Architecture
            </div>
            <p className="text-xs text-slate-700">
              The ROS 2 Jazzy workspace contains 8 packages alongside Python unit tests and a deterministic synthetic experiment runner (<code className="font-mono">experiment_runner.py</code>):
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
