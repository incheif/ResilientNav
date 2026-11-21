from setuptools import find_packages, setup
import os
from glob import glob

package_name = 'resilientnav_sensor_health'

setup(
    name=package_name,
    version='0.1.0',
    packages=find_packages(exclude=['test']),
    data_files=[
        ('share/ament_index/resource_index/packages', ['resource/' + package_name]),
        ('share/' + package_name, ['package.xml']),
        (os.path.join('share', package_name, 'launch'), glob('launch/*.launch.py')),
        (os.path.join('share', package_name, 'config'), glob('config/*.yaml')),
    ],
    install_requires=['setuptools'],
    zip_safe=True,
    maintainer='ResilientNav Developer',
    maintainer_email='dev@resilientnav.local',
    description='Online statistical anomaly detector and sensor health scoring engine for ResilientNav',
    license='Apache-2.0',
    tests_require=['pytest'],
    entry_points={
        'console_scripts': [
            'health_monitor_node = resilientnav_sensor_health.health_monitor_node:main',
        ],
    },
)
