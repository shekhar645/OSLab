cmake_minimum_required(VERSION 3.20)
project(OSLab VERSION 0.3.0 LANGUAGES CXX)
set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
find_package(Threads REQUIRED)
add_library(oslab_engines STATIC
  backend/scheduling/fcfs.cpp
  backend/scheduling/algorithms.cpp
  backend/memory/page_replacement.cpp
  backend/disk/disk_scheduler.cpp
  backend/allocation/allocator.cpp
  backend/deadlock/banker.cpp
  backend/concurrency/sync_lab.cpp
  backend/filesystem/fs_lab.cpp
  backend/monitor/system_monitor.cpp
)
target_link_libraries(oslab_engines PUBLIC Threads::Threads)
if(WIN32)
  target_compile_definitions(oslab_engines PUBLIC _WIN32_WINNT=0x0A00)
endif()
enable_testing()
foreach(name test_scheduler test_algorithms test_os_modules test_memory_deadlock test_advanced)
  add_executable(${name} backend/tests/${name}.cpp)
  target_link_libraries(${name} PRIVATE oslab_engines)
  add_test(NAME ${name} COMMAND ${name})
endforeach()
# The Crow single header and standalone Asio must already be installed to build the API.
option(OSLAB_BUILD_SERVER "Build the local Crow API" OFF)
if(OSLAB_BUILD_SERVER)
  if(NOT EXISTS "${CMAKE_CURRENT_SOURCE_DIR}/backend/crow_all.h")
    message(FATAL_ERROR "Download Crow's crow_all.h into backend/ first.")
  endif()
  add_executable(oslab_server backend/server.cpp)
  target_link_libraries(oslab_server PRIVATE oslab_engines)
  if(WIN32)
    target_link_libraries(oslab_server PRIVATE ws2_32 mswsock)
  endif()
endif()
