import React from 'react';
import { Layers, Terminal, BookOpen, GitCommit, ShieldCheck, Heart } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="mt-10 pt-6 pb-12 border-t border-[var(--color-rule)] font-mono text-xs text-slate-400 space-y-4 px-4">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
        
        {/* REP-105 Spec */}
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-cyan-400" />
          <span>
            REP-105 TF Tree: <code className="text-slate-200">map &rarr; odom &rarr; base_footprint &rarr; base_link &rarr; laser_frame</code>
          </span>
        </div>

        {/* ROS 2 & Build Spec */}
        <div className="flex items-center gap-4 text-xs">
          <span className="flex items-center gap-1.5 text-slate-300">
            <GitCommit className="w-4 h-4 text-emerald-400" />
            Git: <code className="text-cyan-300 font-mono">5139a84</code>
          </span>
          <span className="text-slate-300">
            ROS 2 Jazzy Jalisco · Gazebo Harmonic 8.11
          </span>
        </div>
      </div>

      <div className="max-w-7xl mx-auto text-xs text-slate-400 flex flex-wrap justify-between gap-2 pt-2 border-t border-[var(--color-rule-subtle)]">
        <p>ResilientNav: Sensor-Failure-Aware Autonomous Navigation and Adaptive Sensor Fusion.</p>
        <p>Built with React 18, Tailwind CSS & Hallmark Anti-Slop Design System.</p>
      </div>
    </footer>
  );
}
