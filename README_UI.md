# OSLab — Professional UI upgrade

Requires the working OSLab Upgrade 03 project. This archive changes exactly three React frontend files. It does not replace the existing C++ backend, Crow, API endpoints, or the other module components.

## Windows installation

1. Commit the current project in Git, as a checkpoint.
2. Stop only the Vite frontend terminal with Ctrl+C. Leave the C++ server on port 18080 running.
3. In a PowerShell terminal run:

```powershell
Expand-Archive -Path "$HOME\Downloads\OSLab_Pro_UI.zip" -DestinationPath "$HOME\Documents\CPU-Scheduler" -Force
cd "$HOME\Documents\CPU-Scheduler\frontend"
npm run dev
```

4. Open the Vite Local URL (normally http://localhost:5173/). The new default theme is dark. Use the theme button to switch to light.

## What changed

- A trace-first CPU scheduling workspace; statistics are across the top, followed by a full-width animated trace with CPU and per-process execution lanes.
- Editable workloads and result table below the trace; four workload presets, all six algorithms, comparison and CSV export of the latest matching result.
- Replay controls, timeline scrubbing, changed-workload status and a redesigned dark-first visual system across all eight existing modules.
- The previous backend API contract and Vite proxy are unchanged. No further npm packages are required.

## Quick smoke test

Use the Sample workload and FCFS. Expected average waiting 3.33, turnaround 6.67, response 3.33, CPU utilization 100%, finish time 10.
Press Play, try Round Robin with quantum 2, compare all six, try the Idle gaps preset and CSV export, and switch to the other modules.
Use "npm run build" to check the Vite bundle. The live browser rendering and production bundle have not been verified in the patch-authoring environment.
