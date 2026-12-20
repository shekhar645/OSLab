#include "../scheduling/scheduler.hpp"
#include <cassert>
#include <iostream>

using namespace oslab;

int main() {

    std::vector<Process> p = {
        {1, 0, 5, 2},
        {2, 1, 3, 1},
        {3, 2, 2, 0}
    };

    auto fc = simulate(p, Algorithm::FCFS);
    assert(fc.processes[1].completion == 8);

    auto sjf = simulate(p, Algorithm::SJF);
    assert(sjf.processes[2].completion == 7);

    auto srtf = simulate(p, Algorithm::SRTF);
    assert(srtf.processes[1].completion == 4);
    assert(srtf.processes[0].completion == 10);

    auto rr = simulate(p, Algorithm::RR, 2);
    assert(rr.processes[0].completion == 10);
    assert(rr.processes[1].completion == 9);
    assert(rr.processes[2].completion == 6);

    auto priority = simulate(p, Algorithm::Priority);
    assert(priority.processes[2].completion == 7);

    auto pp = simulate(p, Algorithm::PriorityPreemptive);
    assert(pp.processes[2].completion == 4);
    assert(pp.processes[1].completion == 6);

    for (auto algorithm : {
            Algorithm::FCFS, Algorithm::SJF,
            Algorithm::SRTF, Algorithm::RR,
            Algorithm::Priority,
            Algorithm::PriorityPreemptive}) {

        auto r = simulate({
            {1, 3, 2},
            {2, 10, 1}
        }, algorithm);

        assert(r.timeline.front().id == 0);
        assert(r.timeline.front().end == 3);
        assert(r.totalTime == 11);
        assert(r.processes[0].waiting == 0);
        assert(r.processes[1].waiting == 0);
    }

    std::cout << "All 6 scheduling algorithms passed!\n";
}