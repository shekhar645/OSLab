#include "../allocation/allocator.hpp"
#include "../deadlock/banker.hpp"
#include <cassert>
#include <iostream>
#include <stdexcept>
using namespace oslab;
int main(){
    for(auto strategy:{"FIRST","BEST","WORST"}) {
        auto r=simulateAllocation(1000,{{"alloc","A",200},{"alloc","B",300},{"free","A",0},{"free","B",0}},strategy);
        assert(r.steps.back().blocks.size()==1);
        assert(r.steps.back().largestHole==1000);
        assert(r.steps.back().usedMemory==0);
    }
    std::vector<AllocationEvent> ev{{"alloc","A",200},{"alloc","B",300},{"alloc","C",100},{"free","A",0},{"alloc","D",120}};
    auto first=simulateAllocation(1000,ev,"FIRST");
    auto best=simulateAllocation(1000,ev,"BEST");
    auto worst=simulateAllocation(1000,ev,"WORST");
    assert(first.steps.back().blocks.front().owner=="D");
    assert(best.steps.back().blocks.front().owner=="D");
    assert(worst.steps.back().blocks.front().owner.empty());
    auto blocked=simulateAllocation(100,{{"alloc","A",60},{"alloc","B",60}},"FIRST");
    assert(!blocked.steps.back().success && blocked.steps.back().freeMemory==40);
    for(auto& s:first.steps){int end=0;for(auto& b:s.blocks){assert(b.start==end&&b.size>0);end+=b.size;}assert(end==1000);assert(s.freeMemory+s.usedMemory==1000);}
    Matrix a{{0,1,0},{2,0,0},{3,0,2},{2,1,1},{0,0,2}};
    Matrix m{{7,5,3},{3,2,2},{9,0,2},{2,2,2},{4,3,3}};
    auto safe=checkSafety(a,m,{3,3,2});
    assert(safe.safe&&safe.sequence.size()==5);
    assert((safe.need[0]==std::vector<int>{7,4,3}));
    assert((safe.steps.back().workAfter==std::vector<int>{10,5,7}));
    auto unsafe=checkSafety({{1},{1}},{{2},{2}},{0});
    assert(!unsafe.safe && unsafe.unfinished.size()==2);
    auto zero=checkSafety({{0}},{{0}},{0});
    assert(zero.safe);
    bool invalid=false;
    try {checkSafety({{2}},{{1}},{1});} catch(const std::invalid_argument&){invalid=true;}
    assert(invalid);
    std::cout<<"Memory allocation and Banker's safety tests passed!\n";
}
