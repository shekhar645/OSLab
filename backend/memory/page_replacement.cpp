#include "page_replacement.hpp"
#include <algorithm>
#include <stdexcept>
namespace oslab {
PageResult replacePages(const std::vector<int>& refs, int count, const std::string& algo) {
    if (refs.empty() || refs.size() > 200 || count < 1 || count > 20)
        throw std::invalid_argument("Enter 1–200 references and 1–20 frames.");
    if (algo!="FIFO" && algo!="LRU" && algo!="OPT" && algo!="CLOCK")
        throw std::invalid_argument("Unknown page replacement algorithm.");
    for (int page : refs)
        if (page < 0 || page > 10000) throw std::invalid_argument("Page numbers must be 0–10000.");
    std::vector<int> frames(count,-1), last(count,-1), used(count,0);
    int hand = 0;
    PageResult result;
    for (int t = 0; t < static_cast<int>(refs.size()); ++t) {
        int page = refs[t], evicted = -1;
        auto found = std::find(frames.begin(),frames.end(),page);
        bool fault = found == frames.end();
        int index;
        if (!fault) {
            index = static_cast<int>(found-frames.begin());
            ++result.hits;
        } else {
            ++result.faults;
            auto free = std::find(frames.begin(),frames.end(),-1);
            if (algo == "CLOCK") {
                while (frames[hand] != -1 && used[hand]) {
                    used[hand] = 0;
                    hand = (hand+1)%count;
                }
                index = hand;
                hand = (hand+1)%count;
            } else if (free != frames.end()) {
                index = static_cast<int>(free-frames.begin());
                if (algo == "FIFO") hand = (index+1)%count;
            } else if (algo == "FIFO") {
                index = hand;
                hand = (hand+1)%count;
            } else if (algo == "LRU") {
                index = static_cast<int>(std::min_element(last.begin(),last.end())-last.begin());
            } else {
                int farthest = -1; index = 0;
                for (int f=0; f<count; ++f) {
                    int k=t+1;
                    while (k<static_cast<int>(refs.size()) && refs[k]!=frames[f]) ++k;
                    if (k>farthest) { farthest=k; index=f; }
                }
            }
            evicted=frames[index];
            frames[index]=page;
        }
        used[index]=1;
        last[index]=t;
        result.steps.push_back({page,evicted,fault,frames});
    }
    return result;
}
}
