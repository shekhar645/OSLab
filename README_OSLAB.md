# OSLab — Systems Simulation | Upgrade 01

This incremental upgrade is for the existing Windows project CPU-Scheduler after Step 15.
It requires the original Crow header and MSYS2 UCRT64 compiler/Asio already installed, the tested scheduling/algorithms.cpp and scheduler.hpp from Step 15, and the existing Vite project with its proxy to http://127.0.0.1:18080. It does not overwrite those files or package.json.

## What is new
- CPU scheduling: FCFS, SJF, SRTF, Round Robin, preemptive and non-preemptive priority; ready queue scheduling in C++.
- CPU comparison: six requests to the C++ engine with the same workload, waiting/turnaround/response charts and table.
- Virtual memory: FIFO, LRU, Optimal, Clock with per-reference frame snapshots, page faults, hits and step navigation.
- Disk scheduling: FCFS, SSTF, SCAN, C-SCAN, LOOK, C-LOOK; head movement and path.
- Shared React layouts, independently mounted pages, live backend health indicator and responsive design.
- Backward-compatible POST /api/fcfs; new POST /api/schedule, /api/pages, /api/disk; GET /api/health.

## Install

Stop the C++ and Vite terminals before extracting. From the third PowerShell terminal in the *project root*:

    cd "$HOME\Documents\CPU-Scheduler"
    git add .
    git commit -m "Tested modular CPU engine checkpoint"

Extract ZIP directly into that existing directory, allowing replacement of the included files only. Do not create a nested OSLab_Upgrade_01 directory:

    Expand-Archive -Path "$HOME\Downloads\OSLab_Upgrade_01.zip" -DestinationPath "$HOME\Documents\CPU-Scheduler" -Force

Use the actual download location if different.

Test both new C++ engines:

    g++ -std=c++17 -Wall -Wextra backend/memory/page_replacement.cpp backend/disk/disk_scheduler.cpp backend/tests/test_os_modules.cpp -o backend/tests/test_os_modules.exe
    .\backend\tests\test_os_modules.exe

Expected: Page replacement and disk scheduling tests passed!

Compile the upgraded backend from the root:

    g++ -std=c++17 -D_WIN32_WINNT=0x0A00 backend/server.cpp backend/scheduling/algorithms.cpp backend/memory/page_replacement.cpp backend/disk/disk_scheduler.cpp -o backend/server.exe -lws2_32 -lmswsock -pthread

    .\backend\server.exe

Keep it running on port 18080. Open a different terminal and start the frontend:

    cd "$HOME\Documents\CPU-Scheduler\frontend"
    npm run dev

Open the localhost URL printed by Vite (normally 5173). No new npm dependencies are needed.

## Smoke tests
- CPU / FCFS: defaults average waiting 3.33, turnaround 6.67; Compare all six should show six rows.
- CPU / Round Robin q=2: with default arrivals and bursts, process completion times 10, 9, 6 and Gantt segments 0–2 P1, 2–4 P2, 4–6 P3, 6–8 P1, 8–9 P2, 9–10 P1.
- Virtual Memory: default stream with 3 frames, FIFO 10 faults, LRU 9, Optimal 7. Next/Previous inspect snapshots.
- Disk / default FCFS: total movement 640; default SSTF: 236. Direction only affects SCAN/LOOK families.
- Backend health: http://127.0.0.1:18080/api/health responds with JSON status ok.
- In frontend: npm run build; npm run lint (if your scaffold includes a lint command).

## Design notes and limitations
All calculations are performed in C++; React handles inputs and presentation. CPU simulates one processor, one burst per process, no context switching overhead. Priority uses lower numeric values for higher priority. RR enqueues arrivals before requeuing the just-executed process. Page replacement uses -1 for empty frames. Disk sweep algorithms stop after the last request; the physical wrap distance is included. This is a simulator, not a real kernel scheduler. No memory allocation, synchronization, deadlock, filesystem or native system monitor module yet.

The new page replacement and disk engines were compiled and tested, and the JS sequence parser was checked. The CPU engine was already tested on your computer in Step 15. The Crow server and React/Vite integration require your existing Windows dependencies and are not end-to-end verified in the creation environment. If a compile error or network error occurs, send the screenshot before editing additional files.

## Next checkpoint
After all three pages work, run from the root:
    git add .
    git commit -m "Add OSLab dashboard, CPU comparisons, virtual memory and disk simulation"

Next: contiguous memory allocation + deadlock/Banker's algorithm, then concurrency, filesystem, native system monitor, CMake and CI.
