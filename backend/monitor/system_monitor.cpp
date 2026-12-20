#include "system_monitor.hpp"
#include <algorithm>
#include <chrono>
#include <stdexcept>
#include <thread>
#include <utility>
#ifdef _WIN32
#ifndef NOMINMAX
#define NOMINMAX
#endif
#include <windows.h>
#include <tlhelp32.h>
#elif defined(__linux__)
#include <filesystem>
#include <fstream>
#include <sstream>
#include <cctype>
#endif
namespace oslab {
namespace {
using Tick=unsigned long long;
double utilization(std::pair<Tick,Tick> before,std::pair<Tick,Tick> after){
    if(after.first<=before.first||after.second<before.second)return 0;
    auto total=after.first-before.first,idle=after.second-before.second;
    return idle>total?0:100.0*double(total-idle)/double(total);
}
#ifdef _WIN32
Tick ticks(FILETIME t){return (static_cast<Tick>(t.dwHighDateTime)<<32)|t.dwLowDateTime;}
std::pair<Tick,Tick> cpuTimes(){
    FILETIME idle,kernel,user;
    if(!GetSystemTimes(&idle,&kernel,&user))throw std::runtime_error("GetSystemTimes failed.");
    return {ticks(kernel)+ticks(user),ticks(idle)};
}
std::string utf8(const wchar_t* src){
    int n=WideCharToMultiByte(CP_UTF8,0,src,-1,nullptr,0,nullptr,nullptr);
    if(n<=0)return "(unknown)";
    std::string out(static_cast<size_t>(n),'\0');
    if(!WideCharToMultiByte(CP_UTF8,0,src,-1,out.data(),n,nullptr,nullptr))return "(unknown)";
    out.pop_back();return out;
}
#elif defined(__linux__)
std::pair<Tick,Tick> cpuTimes(){
    std::ifstream f("/proc/stat");std::string name;
    Tick user=0,nice=0,system=0,idle=0,iowait=0,irq=0,softirq=0,steal=0;
    if(!(f>>name>>user>>nice>>system>>idle>>iowait>>irq>>softirq>>steal))
        throw std::runtime_error("Cannot read /proc/stat.");
    return {user+nice+system+idle+iowait+irq+softirq+steal,idle+iowait};
}
#endif
}
NativeSnapshot readSystem(){
    NativeSnapshot s;
    s.logicalCpus=std::thread::hardware_concurrency();
#if defined(_WIN32) || defined(__linux__)
    auto first=cpuTimes();
    std::this_thread::sleep_for(std::chrono::milliseconds(150));
    s.cpuPercent=utilization(first,cpuTimes());
#endif
#ifdef _WIN32
    s.platform="Windows";
    s.uptimeSeconds=static_cast<double>(GetTickCount64())/1000.0;
    MEMORYSTATUSEX mem{};mem.dwLength=sizeof(mem);
    if(!GlobalMemoryStatusEx(&mem))throw std::runtime_error("GlobalMemoryStatusEx failed.");
    s.totalBytes=mem.ullTotalPhys;s.availableBytes=mem.ullAvailPhys;
    HANDLE snapshot=CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS,0);
    if(snapshot==INVALID_HANDLE_VALUE)throw std::runtime_error("Cannot enumerate processes.");
    struct HandleGuard {HANDLE h;~HandleGuard(){CloseHandle(h);}} guard{snapshot};
    PROCESSENTRY32W entry{};entry.dwSize=sizeof(entry);
    if(Process32FirstW(snapshot,&entry)){
        do{s.processes.push_back({entry.th32ProcessID,entry.th32ParentProcessID,entry.cntThreads,utf8(entry.szExeFile)});}
        while(Process32NextW(snapshot,&entry));
    }
#elif defined(__linux__)
    s.platform="Linux";
    {std::ifstream uptime("/proc/uptime");uptime>>s.uptimeSeconds;}
    {std::ifstream f("/proc/meminfo");std::string line;
      while(std::getline(f,line)){
        std::istringstream row(line);std::string key;Tick v=0;row>>key>>v;
        if(key=="MemTotal:")s.totalBytes=v*1024;
        if(key=="MemAvailable:")s.availableBytes=v*1024;
      }
    }
    if(!s.totalBytes)throw std::runtime_error("Cannot read memory information.");
    std::error_code ec;
    for(std::filesystem::directory_iterator it("/proc",ec),end;it!=end&&!ec;it.increment(ec)){
        auto name=it->path().filename().string();
        if(name.empty()||!std::all_of(name.begin(),name.end(),[](unsigned char c){return std::isdigit(c);}))continue;
        NativeProcess proc{std::stoul(name),0,0,""};
        std::ifstream f(it->path()/"status");std::string line;
        while(std::getline(f,line)){
            if(line.rfind("Name:",0)==0){auto pos=line.find_first_not_of(" \t",5);if(pos!=std::string::npos)proc.name=line.substr(pos);}
            else if(line.rfind("PPid:",0)==0){std::istringstream(line.substr(5))>>proc.parent;}
            else if(line.rfind("Threads:",0)==0){std::istringstream(line.substr(8))>>proc.threads;}
        }
        if(!proc.name.empty())s.processes.push_back(std::move(proc));
    }
#else
    throw std::runtime_error("Native monitor supports Windows and Linux.");
#endif
    return s;
}
}
