#include "banker.hpp"
#include <stdexcept>
namespace oslab {
SafetyResult checkSafety(const Matrix& a,const Matrix& max,const std::vector<int>& available) {
    const size_t n=a.size(), m=available.size();
    if(n==0 || n>12 || m==0 || m>8 || max.size()!=n)
        throw std::invalid_argument("Enter 1–12 processes and 1–8 resource types.");
    for(int x:available) if(x<0 || x>10000) throw std::invalid_argument("Invalid available resources.");
    SafetyResult result;
    result.need.assign(n,std::vector<int>(m));
    for(size_t i=0;i<n;++i) {
        if(a[i].size()!=m || max[i].size()!=m) throw std::invalid_argument("Resource matrix dimensions differ.");
        for(size_t j=0;j<m;++j) {
            if(a[i][j]<0 || a[i][j]>10000 || max[i][j]<a[i][j] || max[i][j]>10000)
                throw std::invalid_argument("Maximum must be at least allocation; values 0–10000.");
            result.need[i][j]=max[i][j]-a[i][j];
        }
    }
    std::vector<bool> done(n,false);
    std::vector<int> work=available;
    while(result.sequence.size()<n) {
        bool progress=false;
        for(size_t i=0;i<n;++i) {
            if(done[i]) continue;
            bool eligible=true;
            for(size_t j=0;j<m;++j) if(result.need[i][j]>work[j]) {eligible=false;break;}
            if(!eligible) continue;
            SafetyStep step{static_cast<int>(i),work,{}};
            for(size_t j=0;j<m;++j) work[j]+=a[i][j];
            step.workAfter=work;
            result.steps.push_back(step);
            result.sequence.push_back(static_cast<int>(i));
            done[i]=true;progress=true;
        }
        if(!progress) break;
    }
    result.safe=result.sequence.size()==n;
    for(size_t i=0;i<n;++i) if(!done[i]) result.unfinished.push_back(static_cast<int>(i));
    return result;
}
}
