#!/usr/bin/env bash
set -e

echo "=== Setting up ResilientNav Workspace Environment ==="
if [ -f /opt/ros/jazzy/setup.bash ]; then
    echo "Sourcing ROS 2 Jazzy..."
    source /opt/ros/jazzy/setup.bash
else
    echo "Error: /opt/ros/jazzy/setup.bash not found."
    exit 1
fi

WS_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
echo "ResilientNav directory: $WS_DIR"

if [ -f "$WS_DIR/ros2_ws/install/setup.bash" ]; then
    echo "Sourcing ResilientNav workspace overlay..."
    source "$WS_DIR/ros2_ws/install/setup.bash"
fi

echo "Environment ready."
