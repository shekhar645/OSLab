# OSLab — Operating Systems Simulation | Upgrade 02

Applies to the working CPU-Scheduler folder after Upgrade 01. Preserves your installed Crow v1.3.4 header,
MSYS2 UCRT64/Asio and Vite project (package.json and vite.config.js are unchanged); uses the tested original
scheduling/algorithms.cpp and scheduler.hpp. The ZIP contains no executables or node_modules.

New: first/best/worst fit variable-size allocation with releases and coalescing, Banker's safety algorithm,
a compact light engineering-workstation UI, and Windows build/test scripts. CPU, virtual memory and disk
scheduling remain available.

## Upgrade on Windows

1. Stop the backend and Vite terminals with Ctrl+C. Open a third terminal in the project's root.
2. Checkpoint the current project:
   git add .
   git commit -m "OSLab upgrade 01 working checkpoint"
3. Download the new ZIP. Extract into the existing project root, not into a nested directory:
   Expand-Archive -Path "$HOME\Downloads\OSLab_Upgrade_02.zip" -DestinationPath "$HOME\Documents\CPU-Scheduler" -Force
   (Use your actual Downloads location if different.)
4. From the root:
   .\test-oslab.bat
   .\build-oslab.bat
   .\backend\server.exe
5. In a separate terminal:
   cd "$HOME\Documents\CPU-Scheduler\frontend"
   npm run dev
6. Visit the Vite URL (normally localhost:5173). No new npm dependencies.

## Verify
- CPU: initial FCFS example runs against C++ automatically (average waiting 3.33, turnaround 6.67). Compare all six.
- CPU/RR: default quantum 2; completion times P1=10, P2=9, P3=6.
- Virtual memory: defaults with 3 frames; FIFO 10 faults, LRU 9, Optimal 7.
- Disk: FCFS 640 cylinders, SSTF 236 for default request sequence.
- Allocation: run default events; inspect previous/next events and free blocks. First-fit default final free memory = 530, largest hole 400.
- Banker's algorithm: textbook example default should be safe, with five processes finishing.
  Set all three available values to 0: this example should be unsafe. An unsafe state is not proof of an actual deadlock.
- In frontend run: npm run build (and npm run lint, if desired).

## Architecture
The C++ server uses /api/schedule, /api/pages, /api/disk, /api/allocation, /api/banker and /api/health.
Each algorithm is implemented in an independent C++ module, with executable engine tests. React uses a shared
API service and separate module pages. The original /api/fcfs continues to work.
The frontend uses the backend timeline for preemptive algorithms and stores results locally while switching modules.

## Scope and assumptions
CPU: one processor, one burst, no context switching overhead. RR includes arrivals before requeue.
Memory simulation: exact variable-size contiguous allocations; adjacent holes coalesce; internal fragmentation is
zero in this model. Fragmented free memory = total free minus the largest hole. No buddy allocator yet.
Virtual memory: -1 indicates an empty frame. Disk: stop once all requests are served; wrap movement is included.
Banker's safety checks exact allocation/max/available matrices; not a full resource-request grant simulator
or deadlock detection algorithm. All five modules are simulations, not live system controls.
Concurrency, real OS monitor, filesystem, build-system modernization and CI are future upgrades.

New C++ allocation and safety test suites were compiled and passed in the authoring environment;
the previous page and disk tests passed again. Crow + Vite integration and Windows batch scripts need verification
on your existing machine. No data is sent to an external server. For any compilation error, report the first error
line and stop before further modifications.

After all test suites and pages work:
   git add .
   git commit -m "OSLab compact workspace, allocation and Banker safety"
