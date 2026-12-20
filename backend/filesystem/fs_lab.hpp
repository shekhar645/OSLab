#pragma once
#include <string>
#include <vector>
namespace oslab {
struct FsEvent { std::string operation,path; int size=0; };
struct FsFile { std::string path; std::vector<int> data; int indexBlock=-1; };
struct FsBlock { std::string owner; bool index=false; };
struct FsStep {
    FsEvent event;
    bool success;
    std::string message;
    std::vector<FsBlock> blocks;
    std::vector<FsFile> files;
    std::vector<std::string> directories;
};
struct FsResult { std::vector<FsStep> steps; };
FsResult simulateFileSystem(int total,const std::vector<FsEvent>& events,const std::string& policy);
}
