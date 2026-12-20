#pragma once
#include <vector>

namespace oslab {

struct Process {
    int id;
    int arrival;
    int burst;
    int priority = 0;
};

struct ProcessResult {
    int id, arrival, burst;
    int start, completion;
    int turnaround, waiting, response;
};

struct Slice {
    int id, start, end;
};

struct ScheduleResult {
    std::vector<ProcessResult> processes;
    std::vector<Slice> timeline;

    double averageWaiting = 0;
    double averageTurnaround = 0;
    double averageResponse = 0;
    double cpuUtilization = 0;

    int totalTime = 0;
};

ScheduleResult fcfs(std::vector<Process> processes);

enum class Algorithm {
    FCFS,
    SJF,
    SRTF,
    RR,
    Priority,
    PriorityPreemptive
};

ScheduleResult simulate(
    std::vector<Process> processes,
    Algorithm algorithm,
    int quantum = 2
);

}