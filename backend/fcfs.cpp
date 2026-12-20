#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

struct Process {
    int id, at, bt, ct, tat, wt;
};

int main() {
    int n, time = 0;

    cout << "Enter number of processes: ";
    cin >> n;

    if (n <= 0) return 1;

    vector<Process> p(n);

    for (int i = 0; i < n; i++) {
        p[i].id = i + 1;

        cout << "P" << i + 1
             << " Arrival and Burst Time: ";
        cin >> p[i].at >> p[i].bt;

        if (p[i].at < 0 || p[i].bt <= 0)
            return 1;
    }

    stable_sort(p.begin(), p.end(),
        [](Process a, Process b) {
            return a.at < b.at;
        });

    for (auto &x : p) {
        time = max(time, x.at);

        x.ct = time + x.bt;
        x.tat = x.ct - x.at;
        x.wt = x.tat - x.bt;

        time = x.ct;
    }

    cout << "\nPID\tAT\tBT\tCT\tTAT\tWT\n";

    for (auto x : p) {
        cout << "P" << x.id << "\t"
             << x.at << "\t"
             << x.bt << "\t"
             << x.ct << "\t"
             << x.tat << "\t"
             << x.wt << endl;
    }

    return 0;
}