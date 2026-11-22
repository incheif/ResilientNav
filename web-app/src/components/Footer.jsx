import React from 'react';
import { Layers, Terminal, BookOpen, GitCommit } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="mt-8 pt-6 pb-12 border-t border-[var(--color-rule)] font-mono text-xs text-[var(--color-ink-muted)] space-y-4">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
        
        {/* REP-105 Spec */}
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-cyan-500" />
          <span>Coordinate Tree: <code className="text-gray-300">map &rarr; odom &rarr; base_footprint &rarr; base_link &rarr; laser_frame</code></span>
        </div>

        {/* Git & Build */}
        <div className="flex items-center gap-4 text-[11px]">
          <span className="flex items-center gap-1">
            <GitCommit className="w-3.5 h-3.5 text-emerald-400" />
            Commit: <code className="text-gray-300 font-mono">ca29f32</code>
          </span>
          <span>ROS 2 Jazzy Jalisco · Gazebo Sim Harmonic</span>
        </div>
      </div>

      <div className="max-w-7xl mx-auto text-[10px] text-gray-500 flex flex-wrap justify-between gap-2">
        <p>ResilientNav: Sensor-Failure-Aware Autonomous Navigation and Adaptive Sensor Fusion.</p>
        <p>Built with React 18, Tailwind CSS & Hallmark Anti-Slop Design System.</p>
      </div>
    </footer>
  );
}
