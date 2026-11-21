#!/usr/bin/env bash
set -e

echo "=== Running ResilientNav Automated Benchmark Harness ==="
source /opt/ros/jazzy/setup.bash
WS_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
source "$WS_DIR/ros2_ws/install/setup.bash"

python3 "$WS_DIR/ros2_ws/src/resilientnav_experiments/resilientnav_experiments/experiment_runner.py"
python3 "$WS_DIR/scripts/generate_report.py"
echo "=== Benchmarks Complete ==="
