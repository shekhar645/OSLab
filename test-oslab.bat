@echo off
setlocal
cd /d "%~dp0"
g++ -std=c++17 -Wall -Wextra backend/scheduling/algorithms.cpp backend/tests/test_algorithms.cpp -o backend/tests/test_algorithms.exe
if errorlevel 1 exit /b 1
backend\tests\test_algorithms.exe
if errorlevel 1 exit /b 1
g++ -std=c++17 -Wall -Wextra backend/memory/page_replacement.cpp backend/disk/disk_scheduler.cpp backend/tests/test_os_modules.cpp -o backend/tests/test_os_modules.exe
if errorlevel 1 exit /b 1
backend\tests\test_os_modules.exe
if errorlevel 1 exit /b 1
g++ -std=c++17 -Wall -Wextra backend/allocation/allocator.cpp backend/deadlock/banker.cpp backend/tests/test_memory_deadlock.cpp -o backend/tests/test_memory_deadlock.exe
if errorlevel 1 exit /b 1
backend\tests\test_memory_deadlock.exe
if errorlevel 1 exit /b 1
g++ -std=c++17 -Wall -Wextra -D_WIN32_WINNT=0x0A00 -pthread backend/concurrency/sync_lab.cpp backend/filesystem/fs_lab.cpp backend/monitor/system_monitor.cpp backend/tests/test_advanced.cpp -o backend/tests/test_advanced.exe
if errorlevel 1 exit /b 1
backend\tests\test_advanced.exe
if errorlevel 1 exit /b 1
echo All OSLab engine test suites passed.
