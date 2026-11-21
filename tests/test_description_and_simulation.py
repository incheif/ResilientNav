import os
import subprocess
import xml.etree.ElementTree as ET
import pytest

def test_urdf_xacro_compilation():
    """Verify that the robot xacro compiles to valid XML and contains all essential links."""
    xacro_path = os.path.expanduser("~/ResilientNav/ros2_ws/src/resilientnav_description/urdf/robot.urdf.xacro")
    assert os.path.exists(xacro_path), f"File not found: {xacro_path}"

    cmd = ["xacro", xacro_path]
    res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    assert res.returncode == 0, f"Xacro error: {res.stderr}"

    xml_text = res.stdout
    root = ET.fromstring(xml_text)
    assert root.tag == "robot"
    assert root.attrib.get("name") == "resilientnav_bot"

    links = {child.attrib.get("name") for child in root if child.tag == "link"}
    required_links = {"base_footprint", "base_link", "left_wheel", "right_wheel", "laser_frame", "imu_frame"}
    assert required_links.issubset(links), f"Missing links: {required_links - links}"

def test_simulation_world_sdf():
    """Verify that the simulation SDF world is well-formed and contains required plugins."""
    sdf_path = os.path.expanduser("~/ResilientNav/ros2_ws/src/resilientnav_simulation/worlds/indoor_world.sdf")
    assert os.path.exists(sdf_path), f"File not found: {sdf_path}"

    root = ET.parse(sdf_path).getroot()
    assert root.tag == "sdf"
    world = root.find("world")
    assert world is not None
    assert world.attrib.get("name") == "indoor_world"

    plugin_names = [p.attrib.get("name") for p in world.findall("plugin")]
    assert "gz::sim::systems::Physics" in plugin_names
    assert "gz::sim::systems::Sensors" in plugin_names
    assert "gz::sim::systems::Imu" in plugin_names
