#pragma once
#include <string>
#include <vector>
namespace oslab {
struct SyncEvent {
    std::string actor, action;
    int item=-1, readers=0, writers=0, value=0;
    std::vector<int> buffer;
};
struct SyncResult {
    std::vector<SyncEvent> events;
    int produced=0, consumed=0, finalValue=0, maxBuffered=0;
};
SyncResult producerConsumer(int producers,int consumers,int capacity,int items);
SyncResult readersWriters(int readers,int writers,int iterations);
}
