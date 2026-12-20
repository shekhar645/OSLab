#include "crow_all.h"
#include "scheduling/scheduler.hpp"
#include "memory/page_replacement.hpp"
#include "disk/disk_scheduler.hpp"
#include "allocation/allocator.hpp"
#include "deadlock/banker.hpp"
#include "concurrency/sync_lab.hpp"
#include "filesystem/fs_lab.hpp"
#include "monitor/system_monitor.hpp"
#include <cmath>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

namespace {
using crow::json::rvalue;
using crow::json::wvalue;

int readInt(const rvalue& value,int min,int max) {
    if(value.t()!=crow::json::type::Number) throw std::invalid_argument("Expected a number.");
    double n=value.d();
    if(!std::isfinite(n) || std::floor(n)!=n || n<min || n>max)
        throw std::invalid_argument("Number outside allowed integer range.");
    return static_cast<int>(n);
}
std::string readText(const rvalue& value) {
    if(value.t()!=crow::json::type::String) throw std::invalid_argument("Expected text.");
    return std::string(value.s());
}
rvalue parseBody(const crow::request& req) {
    if(req.body.size()>32768) throw std::invalid_argument("Request too large.");
    auto body=crow::json::load(req.body);
    if(!body || body.t()!=crow::json::type::Object) throw std::invalid_argument("Invalid JSON object.");
    return body;
}
std::vector<int> readList(const rvalue& input,int min,int max) {
    if(input.t()!=crow::json::type::List || input.size()==0 || input.size()>200)
        throw std::invalid_argument("Enter 1 to 200 values.");
    std::vector<int> result;
    for(const auto& x:input) result.push_back(readInt(x,min,max));
    return result;
}
oslab::Algorithm parseAlgorithm(const std::string& a) {
    using A=oslab::Algorithm;
    if(a=="FCFS") return A::FCFS;
    if(a=="SJF") return A::SJF;
    if(a=="SRTF") return A::SRTF;
    if(a=="RR") return A::RR;
    if(a=="PRIORITY") return A::Priority;
    if(a=="PRIORITY_PREEMPTIVE") return A::PriorityPreemptive;
    throw std::invalid_argument("Unknown CPU scheduling algorithm.");
}
wvalue toJson(const oslab::ScheduleResult& r) {
    wvalue out;
    wvalue::list rows,timeline;
    for(const auto& p:r.processes) {
        wvalue row;
        row["id"]=p.id; row["arrival"]=p.arrival; row["burst"]=p.burst;
        row["start"]=p.start; row["completion"]=p.completion;
        row["turnaround"]=p.turnaround; row["waiting"]=p.waiting; row["response"]=p.response;
        rows.push_back(std::move(row));
    }
    for(const auto& s:r.timeline) {
        wvalue x;
        x["id"]=s.id; x["start"]=s.start; x["end"]=s.end;
        timeline.push_back(std::move(x));
    }
    out["processes"]=std::move(rows); out["timeline"]=std::move(timeline);
    out["averageWaiting"]=r.averageWaiting;
    out["averageTurnaround"]=r.averageTurnaround;
    out["averageResponse"]=r.averageResponse;
    out["cpuUtilization"]=r.cpuUtilization;
    out["totalTime"]=r.totalTime;
    return out;
}
crow::response cpuApi(const crow::request& req,bool legacy) {
    try {
        auto body=parseBody(req);
        if(!body.has("processes")) throw std::invalid_argument("Missing processes.");
        const auto& input=body["processes"];
        if(input.t()!=crow::json::type::List || input.size()==0 || input.size()>20)
            throw std::invalid_argument("Enter 1 to 20 processes.");
        std::vector<oslab::Process> p;
        int id=1;
        for(const auto& x:input) {
            if(x.t()!=crow::json::type::Object || !x.has("arrival") || !x.has("burst"))
                throw std::invalid_argument("Each process needs arrival and burst times.");
            p.push_back({id++,readInt(x["arrival"],0,1000),readInt(x["burst"],1,100),
                x.has("priority") ? readInt(x["priority"],0,100) : 0});
        }
        auto algo=legacy || !body.has("algorithm") ? std::string("FCFS") : readText(body["algorithm"]);
        int quantum=body.has("quantum") ? readInt(body["quantum"],1,100) : 2;
        auto output=toJson(oslab::simulate(p,parseAlgorithm(algo),quantum));
        output["algorithm"]=algo;
        return crow::response(output);
    } catch(const std::exception& e) { return crow::response(400,e.what()); }
}
crow::response pageApi(const crow::request& req) {
    try {
        auto body=parseBody(req);
        if(!body.has("references") || !body.has("frames") || !body.has("algorithm"))
            throw std::invalid_argument("Missing page settings.");
        auto result=oslab::replacePages(readList(body["references"],0,10000),
            readInt(body["frames"],1,20),readText(body["algorithm"]));
        wvalue out; wvalue::list steps;
        for(const auto& s:result.steps) {
            wvalue row; wvalue::list frames;
            for(int p:s.frames) frames.push_back(wvalue(p));
            row["reference"]=s.reference; row["fault"]=s.fault;
            row["evicted"]=s.evicted; row["frames"]=std::move(frames);
            steps.push_back(std::move(row));
        }
        out["steps"]=std::move(steps); out["faults"]=result.faults; out["hits"]=result.hits;
        out["hitRate"]=100.0*result.hits/(result.hits+result.faults);
        return crow::response(out);
    } catch(const std::exception& e) { return crow::response(400,e.what()); }
}
crow::response diskApi(const crow::request& req) {
    try {
        auto body=parseBody(req);
        for(auto key:{"requests","head","maxCylinder","algorithm","direction"})
            if(!body.has(key)) throw std::invalid_argument("Missing disk settings.");
        int max=readInt(body["maxCylinder"],1,100000);
        auto result=oslab::scheduleDisk(readList(body["requests"],0,max),
            readInt(body["head"],0,max),max,readText(body["algorithm"]),readText(body["direction"]));
        wvalue out; wvalue::list path;
        for(const auto& s:result.path) {
            wvalue row; row["cylinder"]=s.cylinder; row["kind"]=s.kind;
            path.push_back(std::move(row));
        }
        out["path"]=std::move(path); out["movement"]=result.movement;
        return crow::response(out);
    } catch(const std::exception& e) { return crow::response(400,e.what()); }
}
wvalue::list jsonInts(const std::vector<int>& values) {
    wvalue::list list;
    for(int x:values) list.push_back(wvalue(x));
    return list;
}
crow::response allocationApi(const crow::request& req) {
    try {
        auto b=parseBody(req);
        if(!b.has("total") || !b.has("events") || !b.has("algorithm"))
            throw std::invalid_argument("Missing allocation settings.");
        int total=readInt(b["total"],1,100000);
        const auto& input=b["events"];
        if(input.t()!=crow::json::type::List || input.size()==0 || input.size()>100)
            throw std::invalid_argument("Enter 1 to 100 events.");
        std::vector<oslab::AllocationEvent> events;
        for(const auto& e:input) {
            if(e.t()!=crow::json::type::Object || !e.has("operation") || !e.has("owner"))
                throw std::invalid_argument("Invalid memory event.");
            auto op=readText(e["operation"]);
            int size=op=="alloc" && e.has("size") ? readInt(e["size"],1,total) : 0;
            events.push_back({op,readText(e["owner"]),size});
        }
        auto r=oslab::simulateAllocation(total,events,readText(b["algorithm"]));
        wvalue out; wvalue::list steps;
        for(const auto& s:r.steps) {
            wvalue row; wvalue::list blocks;
            for(const auto& block:s.blocks) {
                wvalue x; x["start"]=block.start; x["size"]=block.size; x["owner"]=block.owner;
                blocks.push_back(std::move(x));
            }
            row["operation"]=s.event.operation; row["owner"]=s.event.owner; row["size"]=s.event.size;
            row["success"]=s.success; row["message"]=s.message;
            row["freeMemory"]=s.freeMemory; row["largestHole"]=s.largestHole; row["usedMemory"]=s.usedMemory;
            row["blocks"]=std::move(blocks); steps.push_back(std::move(row));
        }
        out["steps"]=std::move(steps); out["total"]=total;
        return crow::response(out);
    } catch(const std::exception& e) { return crow::response(400,e.what()); }
}
oslab::Matrix readMatrix(const rvalue& x) {
    if(x.t()!=crow::json::type::List || x.size()==0 || x.size()>12)
        throw std::invalid_argument("Invalid matrix.");
    oslab::Matrix out;
    for(const auto& row:x) out.push_back(readList(row,0,10000));
    return out;
}
crow::response bankerApi(const crow::request& req) {
    try {
        auto b=parseBody(req);
        if(!b.has("allocation") || !b.has("maximum") || !b.has("available"))
            throw std::invalid_argument("Missing resource matrices.");
        auto r=oslab::checkSafety(readMatrix(b["allocation"]),readMatrix(b["maximum"]),readList(b["available"],0,10000));
        wvalue out; wvalue::list need,steps;
        for(const auto& row:r.need) { wvalue item; item=jsonInts(row); need.push_back(std::move(item)); }
        for(const auto& s:r.steps) {
            wvalue x; x["process"]=s.process; x["before"]=jsonInts(s.workBefore); x["after"]=jsonInts(s.workAfter);
            steps.push_back(std::move(x));
        }
        out["safe"]=r.safe; out["sequence"]=jsonInts(r.sequence); out["unfinished"]=jsonInts(r.unfinished);
        out["need"]=std::move(need); out["steps"]=std::move(steps);
        return crow::response(out);
    } catch(const std::exception& e) { return crow::response(400,e.what()); }
}
crow::response syncApi(const crow::request& req) {
    try {
        auto b=parseBody(req);
        if(!b.has("mode")||!b.has("first")||!b.has("second")||!b.has("iterations"))
            throw std::invalid_argument("Missing synchronization settings.");
        auto mode=readText(b["mode"]);
        int first=readInt(b["first"],1,4),second=readInt(b["second"],1,4);
        oslab::SyncResult result;
        if(mode=="PC"){
            if(!b.has("capacity"))throw std::invalid_argument("Missing buffer capacity.");
            result=oslab::producerConsumer(first,second,readInt(b["capacity"],1,12),readInt(b["iterations"],1,20));
        }else if(mode=="RW"){
            result=oslab::readersWriters(first,second,readInt(b["iterations"],1,10));
        }else throw std::invalid_argument("Unknown synchronization mode.");
        wvalue out; wvalue::list events;
        for(const auto& e:result.events){
            wvalue x;x["actor"]=e.actor;x["action"]=e.action;x["item"]=e.item;
            x["readers"]=e.readers;x["writers"]=e.writers;x["value"]=e.value;x["buffer"]=jsonInts(e.buffer);
            events.push_back(std::move(x));
        }
        out["events"]=std::move(events);out["produced"]=result.produced;out["consumed"]=result.consumed;
        out["finalValue"]=result.finalValue;out["maxBuffered"]=result.maxBuffered;
        return crow::response(out);
    }catch(const std::exception& e){return crow::response(400,e.what());}
}
crow::response fsApi(const crow::request& req) {
    try {
        auto b=parseBody(req);
        if(!b.has("total")||!b.has("events")||!b.has("policy"))throw std::invalid_argument("Missing file system settings.");
        int total=readInt(b["total"],4,256);const auto& input=b["events"];
        if(input.t()!=crow::json::type::List||input.size()==0||input.size()>60)throw std::invalid_argument("Enter 1–60 events.");
        std::vector<oslab::FsEvent> events;
        for(const auto& x:input){
            if(x.t()!=crow::json::type::Object||!x.has("operation")||!x.has("path"))throw std::invalid_argument("Invalid file event.");
            auto op=readText(x["operation"]);
            int size=op=="create"&&x.has("size")?readInt(x["size"],1,total):0;
            events.push_back({op,readText(x["path"]),size});
        }
        auto r=oslab::simulateFileSystem(total,events,readText(b["policy"]));
        wvalue out;wvalue::list steps;
        for(const auto& s:r.steps){
            wvalue row;wvalue::list blocks,files,dirs;
            for(const auto& b:s.blocks){wvalue x;x["owner"]=b.owner;x["index"]=b.index;blocks.push_back(std::move(x));}
            for(const auto& f:s.files){wvalue x;x["path"]=f.path;x["data"]=jsonInts(f.data);x["indexBlock"]=f.indexBlock;files.push_back(std::move(x));}
            for(const auto& d:s.directories)dirs.push_back(wvalue(d));
            row["operation"]=s.event.operation;row["path"]=s.event.path;row["size"]=s.event.size;
            row["success"]=s.success;row["message"]=s.message;row["blocks"]=std::move(blocks);
            row["files"]=std::move(files);row["directories"]=std::move(dirs);steps.push_back(std::move(row));
        }
        out["steps"]=std::move(steps);out["total"]=total;
        return crow::response(out);
    }catch(const std::exception& e){return crow::response(400,e.what());}
}
crow::response systemApi(){
    try{
        auto s=oslab::readSystem();wvalue out;wvalue::list processes;
        for(const auto& p:s.processes){
            wvalue row;row["pid"]=static_cast<double>(p.pid);row["parent"]=static_cast<double>(p.parent);
            row["threads"]=static_cast<double>(p.threads);row["name"]=p.name;processes.push_back(std::move(row));
        }
        out["platform"]=s.platform;out["cpuPercent"]=s.cpuPercent;out["logicalCpus"]=s.logicalCpus;
        out["uptimeSeconds"]=s.uptimeSeconds;out["totalBytes"]=static_cast<double>(s.totalBytes);
        out["availableBytes"]=static_cast<double>(s.availableBytes);out["processes"]=std::move(processes);
        return crow::response(out);
    }catch(const std::exception& e){return crow::response(503,e.what());}
}
}
int main() {
    crow::SimpleApp app;
    CROW_ROUTE(app,"/")([] { return "OSLab Backend is Running"; });
    CROW_ROUTE(app,"/api/health")([] {
        wvalue out; out["status"]="ok"; out["engine"]="C++"; return out;
    });
    CROW_ROUTE(app,"/api/fcfs").methods(crow::HTTPMethod::Post)
        ([](const crow::request& req){return cpuApi(req,true);});
    CROW_ROUTE(app,"/api/schedule").methods(crow::HTTPMethod::Post)
        ([](const crow::request& req){return cpuApi(req,false);});
    CROW_ROUTE(app,"/api/pages").methods(crow::HTTPMethod::Post)
        ([](const crow::request& req){return pageApi(req);});
    CROW_ROUTE(app,"/api/disk").methods(crow::HTTPMethod::Post)
        ([](const crow::request& req){return diskApi(req);});
    CROW_ROUTE(app,"/api/allocation").methods(crow::HTTPMethod::Post)
        ([](const crow::request& req){return allocationApi(req);});
    CROW_ROUTE(app,"/api/banker").methods(crow::HTTPMethod::Post)
        ([](const crow::request& req){return bankerApi(req);});
    CROW_ROUTE(app,"/api/sync").methods(crow::HTTPMethod::Post)
        ([](const crow::request& req){return syncApi(req);});
    CROW_ROUTE(app,"/api/filesystem").methods(crow::HTTPMethod::Post)
        ([](const crow::request& req){return fsApi(req);});
    CROW_ROUTE(app,"/api/system")([]{return systemApi();});
    app.bindaddr("127.0.0.1").port(18080).run();
}
