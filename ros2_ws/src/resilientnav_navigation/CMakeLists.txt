cmake_minimum_required(VERSION 3.8)
project(resilientnav_navigation)

find_package(ament_cmake REQUIRED)

install(
  DIRECTORY config launch scripts rviz
  DESTINATION share/${PROJECT_NAME}
)

ament_package()
