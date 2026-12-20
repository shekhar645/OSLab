#include "../concurrency/sync_lab.hpp"
#include "../filesystem/fs_lab.hpp"
#include "../monitor/system_monitor.hpp"
#include <cassert>
#include <iostream>
#include <set>
using namespace oslab;
int main(){
    for(int k=0;k<4;++k){
        auto pc=producerConsumer(2,2,3,8);
        assert(pc.produced==16&&pc.consumed==16&&pc.maxBuffered<=3);
        std::set<int> produced,consumed;
        for(auto&e:pc.events){
            assert(e.buffer.size()<=3);
            if(e.action=="produce")assert(produced.insert(e.item).second);
            if(e.action=="consume"){assert(produced.count(e.item));assert(consumed.insert(e.item).second);}
        }
        assert(produced==consumed);
        auto rw=readersWriters(3,2,4);
        assert(rw.finalValue==8);
        for(auto&e:rw.events){assert(e.readers>=0&&e.writers>=0&&e.writers<=1);assert(!(e.readers>0&&e.writers>0));}
    }
    for(auto p:{"CONTIGUOUS","LINKED","INDEXED"}){
        auto r=simulateFileSystem(16,{{"mkdir","/docs"},{"create","/docs/a",3},{"create","/docs/b",4},{"delete","/docs/a"},{"rmdir","/docs"},{"delete","/docs/b"},{"rmdir","/docs"}},p);
        assert(!r.steps[4].success);
        assert(r.steps[1].files[0].data.size()==3);
        assert((r.steps[1].files[0].indexBlock>=0)==(std::string(p)=="INDEXED"));
        assert(r.steps.back().success&&r.steps.back().files.empty());
        for(auto& b:r.steps.back().blocks)assert(b.owner.empty());
    }
    auto fragmented=simulateFileSystem(8,{{"create","/a",2},{"create","/b",2},{"create","/c",2},{"delete","/b"},{"create","/d",3}},"CONTIGUOUS");
    assert(!fragmented.steps.back().success);
    auto linked=simulateFileSystem(8,{{"create","/a",2},{"create","/b",2},{"create","/c",2},{"delete","/b"},{"create","/d",3}},"LINKED");
    assert(linked.steps.back().success);
    std::cout<<"Synchronization and file system tests passed!\n";
    auto monitor=readSystem();
    assert(monitor.totalBytes>0&&monitor.availableBytes<=monitor.totalBytes);
    assert(monitor.cpuPercent>=0&&monitor.cpuPercent<=100);
    std::cout<<"Native monitor smoke test passed ("<<monitor.platform<<").\n";
}
