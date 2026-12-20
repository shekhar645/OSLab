#include "fs_lab.hpp"
#include <algorithm>
#include <cctype>
#include <map>
#include <set>
#include <stdexcept>
namespace oslab {
namespace {
bool validPath(const std::string& path){
    if(path.empty()||path[0]!='/'||path.size()>100||path.back()=='/'||path.find("//")!=std::string::npos) return false;
    size_t start=1;
    while(start<path.size()){
        auto end=path.find('/',start); if(end==std::string::npos)end=path.size();
        auto part=path.substr(start,end-start);
        if(part.empty()||part=="."||part==".."||!std::all_of(part.begin(),part.end(),[](unsigned char c){return std::isalnum(c)||c=='_'||c=='-'||c=='.';}))return false;
        start=end+1;
    }
    return true;
}
std::string parent(const std::string& path){auto k=path.rfind('/');return k==0?"/":path.substr(0,k);}
}
FsResult simulateFileSystem(int total,const std::vector<FsEvent>& events,const std::string& policy){
    if(total<4||total>256||events.empty()||events.size()>60)throw std::invalid_argument("Use 4–256 disk blocks and 1–60 operations.");
    if(policy!="CONTIGUOUS"&&policy!="LINKED"&&policy!="INDEXED")throw std::invalid_argument("Unknown file allocation strategy.");
    std::vector<FsBlock> disk(total);
    std::map<std::string,FsFile> files;
    std::set<std::string> dirs{"/"};
    FsResult result;
    for(const auto& e:events){
        if(!validPath(e.path))throw std::invalid_argument("Invalid absolute path. Use /docs/file.txt without spaces or traversal.");
        bool ok=false; std::string message;
        if(e.operation=="mkdir"||e.operation=="create"){
            if(dirs.count(e.path)||files.count(e.path))message="Path already exists.";
            else if(!dirs.count(parent(e.path)))message="Parent directory does not exist.";
            else if(e.operation=="mkdir"){dirs.insert(e.path);ok=true;message="Directory created.";}
            else{
                if(e.size<1||e.size>total)throw std::invalid_argument("Invalid file size in blocks.");
                std::vector<int> selected;
                int index=-1;
                if(policy=="CONTIGUOUS"){
                    int run=0;
                    for(int i=0;i<total;++i){
                        run=disk[i].owner.empty()?run+1:0;
                        if(run==e.size){for(int j=i-run+1;j<=i;++j)selected.push_back(j);break;}
                    }
                }else{
                    for(int i=0;i<total;++i)if(disk[i].owner.empty())selected.push_back(i);
                    int needed=e.size+(policy=="INDEXED"?1:0);
                    if(static_cast<int>(selected.size())<needed)selected.clear();
                    else{
                        selected.resize(needed);
                        if(policy=="INDEXED"){index=selected.front();selected.erase(selected.begin());}
                    }
                }
                if(static_cast<int>(selected.size())!=e.size)message="Insufficient suitable free blocks.";
                else{
                    for(int i:selected)disk[i]={e.path,false};
                    if(index>=0)disk[index]={e.path,true};
                    files.emplace(e.path,FsFile{e.path,selected,index});
                    ok=true;message="File allocated.";
                }
            }
        }else if(e.operation=="delete"){
            auto file=files.find(e.path);
            if(file==files.end())message="File not found.";
            else{
                for(int i:file->second.data)disk[i]={};
                if(file->second.indexBlock>=0)disk[file->second.indexBlock]={};
                files.erase(file);ok=true;message="File deleted and blocks freed.";
            }
        }else if(e.operation=="rmdir"){
            if(!dirs.count(e.path))message="Directory not found.";
            else{
                bool child=false;auto prefix=e.path+"/";
                for(const auto& d:dirs)if(d.rfind(prefix,0)==0)child=true;
                for(const auto& f:files)if(f.first.rfind(prefix,0)==0)child=true;
                if(child)message="Directory must be empty.";
                else{dirs.erase(e.path);ok=true;message="Directory removed.";}
            }
        }else throw std::invalid_argument("Unknown file system operation.");
        std::vector<FsFile> snapshot;
        for(const auto& pair:files)snapshot.push_back(pair.second);
        result.steps.push_back({e,ok,message,disk,snapshot,{dirs.begin(),dirs.end()}});
    }
    return result;
}
}
