from setuptools import find_packages, setup
import os
from glob import glob

package_name = 'resilientnav_fault_injection'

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
    description='Configurable and deterministic sensor fault injection layer for ResilientNav',
    license='Apache-2.0',
    tests_require=['pytest'],
    entry_points={
        'console_scripts': [
            'fault_injector_node = resilientnav_fault_injection.fault_injector_node:main',
        ],
    },
)
