#pragma once
#include <string>
#include <vector>
namespace oslab {
struct PageStep {
    int reference, evicted;
    bool fault;
    std::vector<int> frames; // -1 = empty
};
struct PageResult {
    int faults = 0, hits = 0;
    std::vector<PageStep> steps;
};
PageResult replacePages(const std::vector<int>& refs, int frameCount, const std::string& algorithm);
}
