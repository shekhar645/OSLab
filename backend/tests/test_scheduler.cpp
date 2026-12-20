#include "../scheduling/scheduler.hpp"
#include <cassert>
#include <cmath>
#include <iostream>
#include <stdexcept>

int main() {

    auto result = oslab::fcfs({
        {1, 0, 5},
        {2, 1, 3},
        {3, 2, 2}
    });

    assert(result.processes[0].completion == 5);
    assert(result.processes[1].completion == 8);
    assert(result.processes[2].completion == 10);

    assert(std::abs(result.averageWaiting - 10.0 / 3) < 0.0001);
    assert(std::abs(result.averageTurnaround - 20.0 / 3) < 0.0001);
    assert(result.cpuUtilization == 100.0);

    auto idle = oslab::fcfs({{1, 3, 2}});

    assert(idle.timeline[0].id == 0);
    assert(idle.timeline[0].end == 3);
    assert(idle.totalTime == 5);
    assert(idle.cpuUtilization == 40.0);

    auto unsorted = oslab::fcfs({
        {1, 4, 1},
        {2, 0, 2}
    });

    assert(unsorted.processes[0].id == 2);

    bool rejected = false;

    try {
        oslab::fcfs({{1, 0, 0}});
    } catch (const std::invalid_argument&) {
        rejected = true;
    }

    assert(rejected);

    std::cout << "All FCFS tests passed!\n";
}