#include "sync_lab.hpp"
#include <algorithm>
#include <chrono>
#include <condition_variable>
#include <deque>
#include <mutex>
#include <shared_mutex>
#include <stdexcept>
#include <thread>

namespace oslab {
SyncResult producerConsumer(int producers,int consumers,int capacity,int items){
    if(producers<1||producers>4||consumers<1||consumers>4||capacity<1||capacity>12||items<1||items>20)
        throw std::invalid_argument("Use 1–4 producers/consumers, capacity 1–12, and 1–20 items per producer.");
    std::mutex mutex;
    std::condition_variable notEmpty,notFull;
    std::deque<int> queue;
    int finished=0;
    SyncResult result;
    std::vector<std::thread> threads;
    auto log=[&](const std::string& actor,const std::string& action,int item){
        result.events.push_back({actor,action,item,0,0,0,{queue.begin(),queue.end()}});
    };
    for(int p=0;p<producers;++p){
        threads.emplace_back([&,p]{
            auto actor="Producer "+std::to_string(p+1);
            for(int i=0;i<items;++i){
                int item=p*items+i+1;
                std::unique_lock<std::mutex> lock(mutex);
                notFull.wait(lock,[&]{return queue.size()<static_cast<size_t>(capacity);});
                queue.push_back(item); ++result.produced;
                result.maxBuffered=std::max(result.maxBuffered,static_cast<int>(queue.size()));
                log(actor,"produce",item);
                lock.unlock();notEmpty.notify_one();
                std::this_thread::sleep_for(std::chrono::milliseconds(1));
            }
            {std::lock_guard<std::mutex> lock(mutex);++finished;}
            notEmpty.notify_all();
        });
    }
    for(int c=0;c<consumers;++c){
        threads.emplace_back([&,c]{
            auto actor="Consumer "+std::to_string(c+1);
            while(true){
                std::unique_lock<std::mutex> lock(mutex);
                notEmpty.wait(lock,[&]{return !queue.empty()||finished==producers;});
                if(queue.empty()&&finished==producers)break;
                int item=queue.front();queue.pop_front();++result.consumed;
                log(actor,"consume",item);
                lock.unlock();notFull.notify_one();
                std::this_thread::sleep_for(std::chrono::milliseconds(2));
            }
        });
    }
    for(auto& t:threads)t.join();
    return result;
}

SyncResult readersWriters(int readers,int writers,int iterations){
    if(readers<1||readers>4||writers<1||writers>4||iterations<1||iterations>10)
        throw std::invalid_argument("Use 1–4 readers/writers and 1–10 iterations.");
    std::shared_mutex resource;
    std::mutex trace;
    int value=0,activeReaders=0,activeWriters=0;
    SyncResult result;
    std::vector<std::thread> threads;
    auto log=[&](const std::string& actor,const std::string& action){
        // Caller holds both the resource lock and trace mutex.
        result.events.push_back({actor,action,-1,activeReaders,activeWriters,value,{}});
    };
    for(int i=0;i<readers;++i)threads.emplace_back([&,i]{
        auto actor="Reader "+std::to_string(i+1);
        for(int j=0;j<iterations;++j){
            std::shared_lock<std::shared_mutex> lock(resource);
            {std::lock_guard<std::mutex> l(trace);++activeReaders;log(actor,"read start");}
            std::this_thread::sleep_for(std::chrono::milliseconds(3));
            {std::lock_guard<std::mutex> l(trace);--activeReaders;log(actor,"read end");}
            lock.unlock();
            std::this_thread::sleep_for(std::chrono::milliseconds(1));
        }
    });
    for(int i=0;i<writers;++i)threads.emplace_back([&,i]{
        auto actor="Writer "+std::to_string(i+1);
        for(int j=0;j<iterations;++j){
            std::unique_lock<std::shared_mutex> lock(resource);
            {std::lock_guard<std::mutex> l(trace);++activeWriters;++value;log(actor,"write start");}
            std::this_thread::sleep_for(std::chrono::milliseconds(2));
            {std::lock_guard<std::mutex> l(trace);--activeWriters;log(actor,"write end");}
            lock.unlock();
            std::this_thread::sleep_for(std::chrono::milliseconds(1));
        }
    });
    for(auto& t:threads)t.join();
    result.finalValue=value;
    return result;
}
}
