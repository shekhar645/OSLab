#include "scheduler.hpp"
#include <algorithm>
#include <deque>
#include <set>
#include <stdexcept>

namespace oslab {

ScheduleResult simulate(std::vector<Process> p,
                        Algorithm algorithm, int quantum) {

    if (p.empty() || p.size() > 20)
        throw std::invalid_argument("Enter 1 to 20 processes.");

    if (algorithm == Algorithm::RR &&
        (quantum < 1 || quantum > 100))
        throw std::invalid_argument("Invalid quantum.");

    std::set<int> ids;

    for (const auto& x : p) {
        if (x.id <= 0 || !ids.insert(x.id).second ||
            x.arrival < 0 || x.arrival > 1000 ||
            x.burst < 1 || x.burst > 100 ||
            x.priority < 0 || x.priority > 100)
            throw std::invalid_argument("Invalid process.");
    }

    std::stable_sort(p.begin(), p.end(),
        [](const Process& a, const Process& b) {
            return a.arrival < b.arrival;
        });

    const int n = static_cast<int>(p.size());

    std::vector<int> remaining(n);
    std::vector<int> first(n, -1);
    std::vector<int> completion(n, -1);

    std::deque<int> ready;

    ScheduleResult result;

    int time = 0, next = 0, finished = 0, busy = 0;

    for (int i = 0; i < n; i++)
        remaining[i] = p[i].burst;

    auto enqueue = [&]() {
        while (next < n && p[next].arrival <= time)
            ready.push_back(next++);
    };

    bool preemptive =
        algorithm == Algorithm::SRTF ||
        algorithm == Algorithm::PriorityPreemptive;

    auto score = [&](int i) {

        if (algorithm == Algorithm::SJF)
            return p[i].burst;

        if (algorithm == Algorithm::SRTF)
            return remaining[i];

        return p[i].priority;
    };

    while (finished < n) {

        enqueue();

        if (ready.empty()) {
            int target = p[next].arrival;

            result.timeline.push_back({
                0, time, target
            });

            time = target;
            enqueue();
        }

        auto selected = ready.begin();

        if (algorithm != Algorithm::FCFS &&
            algorithm != Algorithm::RR) {

            selected = std::min_element(
                ready.begin(), ready.end(),

                [&](int a, int b) {
                    if (score(a) != score(b))
                        return score(a) < score(b);

                    return a < b;
                });
        }

        int i = *selected;

        ready.erase(selected);

        if (first[i] == -1)
            first[i] = time;

        int duration = remaining[i];

        if (algorithm == Algorithm::RR)
            duration = std::min(quantum, remaining[i]);
        else if (preemptive)
            duration = 1;

        if (preemptive && !result.timeline.empty() &&
            result.timeline.back().id == p[i].id &&
            result.timeline.back().end == time) {

            result.timeline.back().end += duration;

        } else {

            result.timeline.push_back({
                p[i].id, time, time + duration
            });
        }

        time += duration;
        busy += duration;
        remaining[i] -= duration;

        enqueue();

        if (remaining[i] == 0) {

            completion[i] = time;
            finished++;

        } else {

            ready.push_back(i);
        }
    }

    for (int i = 0; i < n; i++) {

        int tat = completion[i] - p[i].arrival;
        int wt = tat - p[i].burst;
        int rt = first[i] - p[i].arrival;

        result.processes.push_back({
            p[i].id, p[i].arrival, p[i].burst,
            first[i], completion[i], tat, wt, rt
        });

        result.averageWaiting += wt;
        result.averageTurnaround += tat;
        result.averageResponse += rt;
    }

    result.averageWaiting /= n;
    result.averageTurnaround /= n;
    result.averageResponse /= n;

    result.totalTime = time;
    result.cpuUtilization = 100.0 * busy / time;

    return result;
}

}