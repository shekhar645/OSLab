#include "allocator.hpp"
#include <algorithm>
#include <cctype>
#include <stdexcept>
namespace oslab {
AllocationResult simulateAllocation(int total,const std::vector<AllocationEvent>& events,const std::string& algo) {
    if(total<1 || total>100000 || events.empty() || events.size()>100)
        throw std::invalid_argument("Use memory size 1–100000 and 1–100 events.");
    if(algo!="FIRST" && algo!="BEST" && algo!="WORST") throw std::invalid_argument("Unknown allocation strategy.");
    std::vector<Block> blocks{{0,total,""}};
    AllocationResult result;
    for(const auto& event:events) {
        if(event.owner.empty() || event.owner.size()>16 ||
            !std::all_of(event.owner.begin(),event.owner.end(),[](unsigned char c){return std::isalnum(c)||c=='_'||c=='-';}))
            throw std::invalid_argument("Process name must contain 1–16 letters, digits, underscores or hyphens.");
        bool ok=false;
        std::string message;
        auto active=std::find_if(blocks.begin(),blocks.end(),[&](const Block& b){return b.owner==event.owner;});
        if(event.operation=="alloc") {
            if(event.size<1 || event.size>total) throw std::invalid_argument("Allocation size outside memory bounds.");
            if(active!=blocks.end()) message="Process already owns memory.";
            else {
                int chosen=-1;
                for(int i=0;i<static_cast<int>(blocks.size());++i){
                    if(!blocks[i].owner.empty() || blocks[i].size<event.size) continue;
                    if(chosen<0 || (algo=="BEST" && blocks[i].size<blocks[chosen].size) ||
                       (algo=="WORST" && blocks[i].size>blocks[chosen].size)) chosen=i;
                    if(algo=="FIRST") break;
                }
                if(chosen<0) message="No contiguous hole large enough.";
                else {
                    Block old=blocks[chosen];
                    blocks[chosen]={old.start,event.size,event.owner};
                    if(old.size>event.size) blocks.insert(blocks.begin()+chosen+1,{old.start+event.size,old.size-event.size,""});
                    ok=true; message="Allocated at address "+std::to_string(old.start)+".";
                }
            }
        } else if(event.operation=="free") {
            if(active==blocks.end()) message="Process has no allocated memory.";
            else {
                active->owner.clear();
                // Coalesce adjacent holes in ascending address order.
                for(size_t i=0;i+1<blocks.size();) {
                    if(blocks[i].owner.empty() && blocks[i+1].owner.empty()){
                        blocks[i].size+=blocks[i+1].size;
                        blocks.erase(blocks.begin()+i+1);
                    } else ++i;
                }
                ok=true; message="Released and merged adjacent free blocks.";
            }
        } else throw std::invalid_argument("Unknown event operation.");
        int free=0,largest=0;
        for(const auto& b:blocks) if(b.owner.empty()) {free+=b.size;largest=std::max(largest,b.size);}
        result.steps.push_back({event,ok,message,blocks,free,largest,total-free});
    }
    return result;
}
}
