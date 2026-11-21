#!/usr/bin/env bash
set -e

echo "=== SYSTEM AUDIT ==="
uname -a
lsb_release -a
echo ""

echo "=== MEMORY & DISK ==="
free -h
df -h /
echo ""

echo "=== ROS 2 ENVIRONMENT ==="
if [ -f /opt/ros/jazzy/setup.bash ]; then
    echo "Sourcing ROS 2 Jazzy..."
    source /opt/ros/jazzy/setup.bash
    echo "ROS_DISTRO: $ROS_DISTRO"
    echo "RMW_IMPLEMENTATION: $RMW_IMPLEMENTATION"
else
    echo "ROS 2 not found in /opt/ros/jazzy"
fi
echo ""

echo "=== ROS 2 PACKAGES OF INTEREST ==="
for pkg in rclpy robot_state_publisher ros2_control diff_drive_controller robot_localization slam_toolbox nav2_bringup nav2_costmap_2d ros_gz_sim ros_gz_bridge rviz2; do
    if ros2 pkg prefix "$pkg" >/dev/null 2>&1; then
        echo "  [INSTALLED] $pkg -> $(ros2 pkg prefix "$pkg")"
    else
        echo "  [MISSING]   $pkg"
    fi
done
echo ""

echo "=== BUILD TOOLS ==="
which colcon || echo "colcon not in path"
which cmake || echo "cmake not in path"
which gcc || echo "gcc not in path"
which g++ || echo "g++ not in path"
echo ""

echo "=== PYTHON ENVIRONMENT ==="
python3 --version
python3 -c "
for mod in ['numpy', 'scipy', 'matplotlib', 'pytest', 'yaml', 'rclpy']:
    try:
        m = __import__(mod)
        ver = getattr(m, '__version__', 'available')
        print(f'  [OK] {mod}: {ver}')
    except ImportError as e:
        print(f'  [MISSING] {mod}: {e}')
"
echo ""

echo "=== GAZEBO SIMULATION ==="
which gz || echo "gz not found"
gz sim --version 2>/dev/null || echo "gz sim check completed"

echo "=== AUDIT COMPLETE ==="
