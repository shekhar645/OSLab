#include "disk_scheduler.hpp"
#include <algorithm>
#include <cstdlib>
#include <stdexcept>
namespace oslab {
DiskResult scheduleDisk(const std::vector<int>& requests,int head,int maximum,
                        const std::string& algo,const std::string& direction) {
    if (maximum<1 || maximum>100000 || head<0 || head>maximum ||
        requests.empty() || requests.size()>200)
        throw std::invalid_argument("Invalid head, disk size or request count.");
    for (int r:requests) if (r<0 || r>maximum) throw std::invalid_argument("Request outside disk bounds.");
    if (direction!="up" && direction!="down") throw std::invalid_argument("Invalid direction.");
    DiskResult result;
    result.path.push_back({head,"start"});
    auto add = [&](int x, const std::string& kind) {
        result.movement += std::abs(x-result.path.back().cylinder);
        result.path.push_back({x,kind});
    };
    if (algo=="FCFS") {
        for (int x:requests) add(x,"request");
    } else if (algo=="SSTF") {
        auto remaining=requests;
        while (!remaining.empty()) {
            int here=result.path.back().cylinder;
            auto nearest=std::min_element(remaining.begin(),remaining.end(),[&](int a,int b){
                int da=std::abs(a-here), db=std::abs(b-here);
                return da==db ? a<b : da<db;
            });
            add(*nearest,"request");
            remaining.erase(nearest);
        }
    } else if (algo=="SCAN" || algo=="CSCAN" || algo=="LOOK" || algo=="CLOOK") {
        std::vector<int> left,right;
        for (int x:requests) {
            if (x==head) add(x,"request");
            else (x<head ? left:right).push_back(x);
        }
        std::sort(left.begin(),left.end());
        std::sort(right.begin(),right.end());
        auto asc=[&](const std::vector<int>& v){for(int x:v)add(x,"request");};
        auto desc=[&](const std::vector<int>& v){for(auto i=v.rbegin();i!=v.rend();++i)add(*i,"request");};
        bool circular=algo=="CSCAN" || algo=="CLOOK";
        bool edge=algo=="SCAN" || algo=="CSCAN";
        // Stop once all requests are served. Include physical wrap distance.
        if (direction=="up") {
            asc(right);
            if (!left.empty()) {
                if (edge && result.path.back().cylinder!=maximum) add(maximum,"boundary");
                if (algo=="CSCAN" && result.path.back().cylinder!=0) add(0,"wrap");
                if (circular) asc(left); else desc(left);
            }
        } else {
            desc(left);
            if (!right.empty()) {
                if (edge && result.path.back().cylinder!=0) add(0,"boundary");
                if (algo=="CSCAN" && result.path.back().cylinder!=maximum) add(maximum,"wrap");
                if (circular) desc(right); else asc(right);
            }
        }
    } else throw std::invalid_argument("Unknown disk algorithm.");
    return result;
}
}
