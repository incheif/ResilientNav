import os
import yaml
import pytest

def test_ekf_config_validity():
    config_path = os.path.expanduser("~/ResilientNav/ros2_ws/src/resilientnav_navigation/config/ekf.yaml")
    assert os.path.exists(config_path)
    with open(config_path, 'r') as f:
        data = yaml.safe_load(f)

    assert "ekf_filter_node" in data
    params = data["ekf_filter_node"]["ros__parameters"]
    assert params["publish_tf"] is True
    assert params["map_frame"] == "map"
    assert params["odom_frame"] == "odom"
    assert params["base_link_frame"] == "base_footprint"
    assert params["odom0"] == "/odom"
    assert params["imu0"] == "/imu/data"
    assert len(params["odom0_config"]) == 15
    assert len(params["imu0_config"]) == 15

def test_slam_toolbox_config_validity():
    config_path = os.path.expanduser("~/ResilientNav/ros2_ws/src/resilientnav_navigation/config/slam_toolbox.yaml")
    assert os.path.exists(config_path)
    with open(config_path, 'r') as f:
        data = yaml.safe_load(f)

    assert "slam_toolbox" in data
    params = data["slam_toolbox"]["ros__parameters"]
    assert params["odom_frame"] == "odom"
    assert params["map_frame"] == "map"
    assert params["base_frame"] == "base_footprint"
    assert params["scan_topic"] == "/scan"

def test_nav2_config_validity():
    config_path = os.path.expanduser("~/ResilientNav/ros2_ws/src/resilientnav_navigation/config/nav2.yaml")
    assert os.path.exists(config_path)
    with open(config_path, 'r') as f:
        data = yaml.safe_load(f)

    assert "controller_server" in data
    assert "planner_server" in data
    assert "local_costmap" in data
    assert "global_costmap" in data
