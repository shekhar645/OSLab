#include "crow_all.h"
#include <vector>
#include <algorithm>

using namespace std;

struct Process {
    int id, at, bt;
};

int main() {
    crow::SimpleApp app;

    CROW_ROUTE(app, "/")([]() {
        return "CPU Scheduler Backend";
    });

    CROW_ROUTE(app, "/api/fcfs")
    .methods(crow::HTTPMethod::Post)
    ([](const crow::request& req) {

        auto body = crow::json::load(req.body);

        if (!body || body.t() != crow::json::type::Object ||
            !body.has("processes")) {
            return crow::response(400, "Invalid JSON");
        }

        vector<Process> p;
        int id = 1;

        try {
            auto& input = body["processes"];

            if (input.t() != crow::json::type::List ||
                input.size() == 0 || input.size() > 20)
                return crow::response(400, "Invalid processes");

            for (const auto& x : input) {
                auto at = x["arrival"].i();
                auto bt = x["burst"].i();

                if (at < 0 || at > 1000 ||
                    bt <= 0 || bt > 100)
                    return crow::response(400, "Invalid time");

                p.push_back({
                    id++,
                    static_cast<int>(at),
                    static_cast<int>(bt)
                });
            }
        } catch (const std::exception&) {
            return crow::response(400, "Invalid input");
        }

        stable_sort(p.begin(), p.end(),
            [](Process a, Process b) {
                return a.at < b.at;
            });

        int time = 0;
        double totalWT = 0, totalTAT = 0;

        crow::json::wvalue result;
        crow::json::wvalue::list rows;

        for (auto x : p) {
            int start = max(time, x.at);
            int ct = start + x.bt;
            int tat = ct - x.at;
            int wt = tat - x.bt;

            crow::json::wvalue row;

            row["id"] = x.id;
            row["arrival"] = x.at;
            row["burst"] = x.bt;
            row["start"] = start;
            row["completion"] = ct;
            row["turnaround"] = tat;
            row["waiting"] = wt;

            rows.push_back(std::move(row));

            totalWT += wt;
            totalTAT += tat;
            time = ct;
        }

        result["processes"] = std::move(rows);
        result["averageWaiting"] = totalWT / p.size();
        result["averageTurnaround"] = totalTAT / p.size();

        return crow::response(result);
    });

    app.bindaddr("127.0.0.1")
       .port(18080)
       .run();
}