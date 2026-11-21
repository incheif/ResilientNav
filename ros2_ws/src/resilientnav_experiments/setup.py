from setuptools import find_packages, setup
import os
from glob import glob

package_name = 'resilientnav_experiments'

setup(
    name=package_name,
    version='0.1.0',
    packages=find_packages(exclude=['test']),
    data_files=[
        ('share/ament_index/resource_index/packages', ['resource/' + package_name]),
        ('share/' + package_name, ['package.xml']),
    ],
    install_requires=['setuptools'],
    zip_safe=True,
    maintainer='ResilientNav Developer',
    maintainer_email='dev@resilientnav.local',
    description='Automated benchmarking, metrics calculation, and experiment harness for ResilientNav',
    license='Apache-2.0',
    tests_require=['pytest'],
    entry_points={
        'console_scripts': [
            'experiment_runner = resilientnav_experiments.experiment_runner:main',
        ],
    },
)
