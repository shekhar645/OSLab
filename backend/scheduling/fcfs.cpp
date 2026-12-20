#include "scheduler.hpp"
#include <algorithm>
#include <stdexcept>

namespace oslab {

ScheduleResult fcfs(std::vector<Process> processes) {

    if (processes.empty() || processes.size() > 20)
        throw std::invalid_argument("Enter 1 to 20 processes.");

    for (const auto& p : processes) {
        if (p.arrival < 0 || p.arrival > 1000 ||
            p.burst < 1 || p.burst > 100)
            throw std::invalid_argument("Invalid process time.");
    }

    std::stable_sort(processes.begin(), processes.end(),
        [](const Process& a, const Process& b) {
            return a.arrival < b.arrival;
        });

    ScheduleResult result;

    int time = 0;
    int busyTime = 0;

    for (const auto& p : processes) {

        int start = std::max(time, p.arrival);

        if (start > time)
            result.timeline.push_back({0, time, start});

        int completion = start + p.burst;
        int turnaround = completion - p.arrival;
        int waiting = turnaround - p.burst;
        int response = start - p.arrival;

        result.processes.push_back({
            p.id, p.arrival, p.burst,
            start, completion,
            turnaround, waiting, response
        });

        result.timeline.push_back({
            p.id, start, completion
        });

        result.averageWaiting += waiting;
        result.averageTurnaround += turnaround;
        result.averageResponse += response;

        busyTime += p.burst;
        time = completion;
    }

    result.averageWaiting /= processes.size();
    result.averageTurnaround /= processes.size();
    result.averageResponse /= processes.size();

    result.totalTime = time;
    result.cpuUtilization = 100.0 * busyTime / time;

    return result;
}

}