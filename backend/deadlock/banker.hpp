#pragma once
#include <vector>
namespace oslab {
using Matrix = std::vector<std::vector<int>>;
struct SafetyStep { int process; std::vector<int> workBefore, workAfter; };
struct SafetyResult {
    bool safe=false;
    Matrix need;
    std::vector<int> sequence, unfinished;
    std::vector<SafetyStep> steps;
};
SafetyResult checkSafety(const Matrix& allocation,const Matrix& maximum,const std::vector<int>& available);
}
