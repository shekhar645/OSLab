#include "../memory/page_replacement.hpp"
#include "../disk/disk_scheduler.hpp"
#include <algorithm>
#include <cassert>
#include <iostream>
#include <stdexcept>
using namespace oslab;
int main() {
    std::vector<int> refs{7,0,1,2,0,3,0,4,2,3,0,3,2};
    assert(replacePages(refs,3,"FIFO").faults==10);
    assert(replacePages(refs,3,"LRU").faults==9);
    assert(replacePages(refs,3,"OPT").faults==7);
    for(auto alg:{"FIFO","LRU","OPT","CLOCK"}) {
        auto r=replacePages(refs,3,alg);
        assert(r.hits+r.faults==int(refs.size()));
        assert(r.steps.size()==refs.size());
        for(auto& s:r.steps) {
            assert(s.frames.size()==3);
            assert(std::find(s.frames.begin(),s.frames.end(),s.reference)!=s.frames.end());
        }
        assert(replacePages({0,0,0},1,alg).faults==1);
    }
    std::vector<int> requests{98,183,37,122,14,124,65,67};
    assert(scheduleDisk(requests,53,199,"FCFS","up").movement==640);
    assert(scheduleDisk(requests,53,199,"SSTF","up").movement==236);
    assert(scheduleDisk(requests,53,199,"SCAN","up").movement==331);
    assert(scheduleDisk(requests,53,199,"CSCAN","up").movement==382);
    assert(scheduleDisk(requests,53,199,"LOOK","up").movement==299);
    assert(scheduleDisk(requests,53,199,"CLOOK","up").movement==322);
    for(auto alg:{"FCFS","SSTF","SCAN","CSCAN","LOOK","CLOOK"}) {
        for(auto dir:{"up","down"}) {
            auto r=scheduleDisk({0,199,53,53,30,30},53,199,alg,dir);
            std::vector<int> seen;
            int distance=0;
            for(size_t i=1;i<r.path.size();++i) {
                distance+=std::abs(r.path[i].cylinder-r.path[i-1].cylinder);
                if(r.path[i].kind=="request") seen.push_back(r.path[i].cylinder);
            }
            std::sort(seen.begin(),seen.end());
            assert((seen==std::vector<int>{0,30,30,53,53,199}));
            assert(distance==r.movement);
        }
    }
    std::cout<<"Page replacement and disk scheduling tests passed!\n";
}
