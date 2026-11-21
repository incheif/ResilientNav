#!/usr/bin/env bash
set -e

echo "=== Building ResilientNav ROS 2 Workspace ==="
source /opt/ros/jazzy/setup.bash

WS_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$WS_DIR/ros2_ws"

colcon build --symlink-install
echo "=== Build Complete ==="
