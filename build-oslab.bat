@echo off
setlocal
cd /d "%~dp0"
echo Building OSLab C++ backend...
g++ -std=c++17 -D_WIN32_WINNT=0x0A00 backend/server.cpp backend/scheduling/algorithms.cpp backend/memory/page_replacement.cpp backend/disk/disk_scheduler.cpp backend/allocation/allocator.cpp backend/deadlock/banker.cpp backend/concurrency/sync_lab.cpp backend/filesystem/fs_lab.cpp backend/monitor/system_monitor.cpp -o backend/server.exe -lws2_32 -lmswsock -pthread
if errorlevel 1 exit /b 1
echo Backend build succeeded.
