#pragma once
#include <string>
#include <vector>
namespace oslab {
struct AllocationEvent { std::string operation, owner; int size; };
struct Block { int start, size; std::string owner; };
struct AllocationStep {
    AllocationEvent event;
    bool success;
    std::string message;
    std::vector<Block> blocks;
    int freeMemory, largestHole, usedMemory;
};
struct AllocationResult { std::vector<AllocationStep> steps; };
AllocationResult simulateAllocation(int total, const std::vector<AllocationEvent>& events,
                                    const std::string& algorithm);
}
