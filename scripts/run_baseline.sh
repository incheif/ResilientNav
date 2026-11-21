#!/usr/bin/env bash
set -e

echo "=== Launching ResilientNav Baseline Navigation ==="
source /opt/ros/jazzy/setup.bash
WS_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
source "$WS_DIR/ros2_ws/install/setup.bash"

ros2 launch resilientnav_navigation localization.launch.py
