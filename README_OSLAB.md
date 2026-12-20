# OSLab | Upgrade 03

Incremental upgrade for the working CPU-Scheduler project after Upgrade 02. Existing Crow header, scheduling files,
Vite proxy and npm dependency manifests are preserved. Includes professional UI polish, light/dark theme, simulation playback,
actual synchronized C++ threads, file system simulation, and a native read-only process monitor.

## Install quickly

Stop the previous C++ and frontend servers using Ctrl+C in each terminal.
In the main project's root, save a local checkpoint:

    cd "$HOME\Documents\CPU-Scheduler"
    git add .
    git commit -m "OSLab five-module working checkpoint"

Extract the downloaded ZIP directly into the existing project root:

    Expand-Archive -Path "$HOME\Downloads\OSLab_Upgrade_03.zip" -DestinationPath "$HOME\Documents\CPU-Scheduler" -Force

Use the real download path if different. Run:

    .\test-oslab.bat
    .\build-oslab.bat
    .\backend\server.exe

In a second terminal:

    cd "$HOME\Documents\CPU-Scheduler\frontend"
    npm run dev

Open the actual local Vite URL, normally http://localhost:5173.
No new frontend npm dependencies. Confirm the engine status is online.

## Smoke test every module

- CPU: default FCFS averages 3.33 and 6.67. Play the timeline, change speed, scrub and compare all 6.
- Virtual memory: FIFO default gives 10 page faults, LRU 9 and Optimal 7. Replay frame trace.
- Memory allocation: default First Fit final free memory 530, largest hole 400. Replay operations.
- Disk: default FCFS movement 640. Click Play; the head should move between cylinder positions.
- Banker: default safe state, 5 processes finish. Replay released resources.
- Synchronization: default bounded producer-consumer creates and consumes 12 items with no overflow. Each event is recorded under mutex; runs may have different interleavings. Readers-writers with 2 writers × 6 iterations finishes at value 12.
- File system: choose contiguous, linked or indexed policy; run virtual operations and replay block changes. Indexed allocation reserves an index block. It does not create or delete any real file.
- System monitor: Windows CPU percentage, physical RAM, uptime, logical CPU count and visible executable/PID/thread list. Refresh, pause polling, sort and filter. It reads only and binds the API to loopback. Never treat system-wide metrics as an application benchmark.
- Switch dark/light theme; choice persists in local browser storage. Reduced-motion preference suppresses decorative animations.

## Technical verification
New synchronization and filesystem test cases succeeded, and the native monitor smoke test succeeded on Linux.
Earlier page replacement and disk scheduling, allocation and Banker's tests were rerun in the previous batch.
The CPU engine was tested on your Windows computer. Native Windows monitoring, full React integration, and optional CMake/CI
need verification on your machine. Chromium was not available to render the complete frontend in the authoring environment.

## Checkpoint
Once all pages work:

    git add .
    git commit -m "OSLab eight modules with playback and native monitor"

## Scope
This is an educational systems lab, not a replacement OS. The CPU scheduler ignores context-switch cost and I/O bursts.
The allocator is a contiguous variable-sized model, not a real allocator. Banker's checks safety, not runtime deadlock
detection. Concurrency uses real threads and locks; its trace is a teaching demonstration, not a throughput benchmark.
File system uses virtual blocks and directories, not a mounted file system. The monitor is read-only and only exposes data
observable to the local process. Windows and Linux native APIs are supported by code; the Linux branch was tested here.
Dining philosophers, IPC, buddy allocation, multicore/multilevel feedback scheduling and priority optimizations are possible
future improvements, not included in this release.
