# OSLab — Operating Systems Simulation & Analysis

An interactive operating-systems laboratory that combines a **modern C++ simulation engine**, a local Crow REST API
and a React workspace. It connects OS theory to executable algorithms, synchronization primitives and native system APIs.

## Modules

| Module | Implementation |
|---|---|
| CPU Scheduling | FCFS, SJF, SRTF, RR, preemptive/non-preemptive priority; execution trace and comparison |
| Virtual Memory | FIFO, LRU, Optimal, Clock; frame snapshots and hit/fault metrics |
| Memory Allocation | First/Best/Worst Fit; split and coalesce variable-size holes |
| Disk Scheduling | FCFS, SSTF, SCAN, C-SCAN, LOOK, C-LOOK; seek path and movement |
| Deadlock Avoidance | Banker's safe-state algorithm with need matrix and work trace |
| Synchronization | Native producer-consumer using mutex and condition variables; readers-writers using shared_mutex |
| File System | Virtual directories and files, contiguous/linked/indexed allocation |
| Native Monitor | Read-only CPU, RAM, uptime, logical processors, PID/executable/threads via Windows/Linux APIs |

The UI includes interactive trace playback, speed controls, visual data structures, responsive layout, and light/dark themes.

## Architecture

```text
React pages + visualization components
          |
          | JSON / HTTP (Vite proxy)
          v
Crow REST API (127.0.0.1:18080)
          |
          v
Independent C++17 engines
 scheduling | memory | allocation | disk | deadlock | concurrency | filesystem
          |
Native system API (monitor only)
 Windows: GetSystemTimes / GlobalMemoryStatusEx / Toolhelp32
 Linux: procfs
```

Algorithm code is independent of the HTTP server. Core tests run without Crow or a frontend.

## Build on Windows (MSYS2 UCRT64)

Prerequisites: GCC with C++17, standalone Asio, Node.js and npm.
Install Asio using the UCRT64 terminal if needed:

```bash
pacman -S --needed mingw-w64-ucrt-x86_64-asio
```

From project root in PowerShell, download Crow v1.3.4 if not already present:

```powershell
Invoke-WebRequest -Uri "https://github.com/CrowCpp/Crow/releases/download/v1.3.4/crow_all.h" -OutFile "backend/crow_all.h"
.\test-oslab.bat
.\build-oslab.bat
.\backend\server.exe
```

In another terminal:

```powershell
cd frontend
npm install
npm run dev
```

Visit the printed Vite address.

## Optional portable engine build with CMake

With CMake 3.20+ installed, from project root:

```bash
cmake -S . -B build -DCMAKE_BUILD_TYPE=Debug
cmake --build build
ctest --test-dir build --output-on-failure
```

For the Crow server, configure with `-DOSLAB_BUILD_SERVER=ON` after installing its dependencies. The default CMake build tests
the engines only. The repository includes a Linux CI workflow that runs these tests; it runs when pushed to GitHub
(if Actions are enabled). On Windows, the supplied batch scripts are the primary tested-by-user build route.

## HTTP interface

| Method | Endpoint |
|---|---|
| GET | /api/health |
| POST | /api/schedule |
| POST | /api/pages |
| POST | /api/allocation |
| POST | /api/disk |
| POST | /api/banker |
| POST | /api/sync |
| POST | /api/filesystem |
| GET | /api/system |

An older /api/fcfs endpoint is preserved. Inputs have size limits and validations.

## Model limitations

OSLab is a single-CPU teaching simulator, not a kernel or a mounted filesystem. CPU context-switch overhead and I/O bursts
are omitted. Memory allocation models exact-size blocks and coalesces adjacent holes. SCAN variants stop after all requests
are served and count physical circular wrap movement. An unsafe Banker's state is not necessarily an actual deadlock.
Thread scheduling is nondeterministic; synchronization tests check invariants, not a fixed event order. The native monitor
is read-only, does not terminate processes or inspect process memory, and returns local process metadata to the
loopback-only API. No remote publishing is configured.

Testing: the new advanced engine tests were validated on Linux; the Windows-native branch and browser integration
must be checked on the user's Windows environment. See README_OSLAB.md for upgrade and smoke-test steps.
