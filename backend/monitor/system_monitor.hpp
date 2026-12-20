#pragma once
#include <string>
#include <vector>
namespace oslab {
struct NativeProcess { unsigned long pid, parent, threads; std::string name; };
struct NativeSnapshot {
    std::string platform;
    double cpuPercent=0, uptimeSeconds=0;
    unsigned int logicalCpus=0;
    unsigned long long totalBytes=0, availableBytes=0;
    std::vector<NativeProcess> processes;
};
NativeSnapshot readSystem();
}
