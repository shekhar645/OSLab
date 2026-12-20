#pragma once
#include <string>
#include <vector>
namespace oslab {
struct DiskStep { int cylinder; std::string kind; };
struct DiskResult { std::vector<DiskStep> path; int movement=0; };
DiskResult scheduleDisk(const std::vector<int>& requests, int head, int maxCylinder,
                        const std::string& algorithm, const std::string& direction);
}
