#include "crow_all.h"
#include "scheduling/scheduler.hpp"
#include <cmath>
#include <stdexcept>

using namespace std;

// Read and validate a JSON integer.
int readInt(const crow::json::rvalue& value,
            int minimum, int maximum) {

    if (value.t() != crow::json::type::Number)
        throw invalid_argument("Expected a number");

    double n = value.d();

    if (!isfinite(n) || floor(n) != n ||
        n < minimum || n > maximum)
        throw invalid_argument("Invalid time value");

    return static_cast<int>(n);
}

// Convert our C++ result into JSON.
crow::json::wvalue toJson(const oslab::ScheduleResult& result) {

    crow::json::wvalue output;
    crow::json::wvalue::list rows;
    crow::json::wvalue::list timeline;

    for (const auto& p : result.processes) {

        crow::json::wvalue row;

        row["id"] = p.id;
        row["arrival"] = p.arrival;
        row["burst"] = p.burst;
        row["start"] = p.start;
        row["completion"] = p.completion;
        row["turnaround"] = p.turnaround;
        row["waiting"] = p.waiting;
        row["response"] = p.response;

        rows.push_back(move(row));
    }

    for (const auto& s : result.timeline) {

        crow::json::wvalue slice;

        slice["id"] = s.id;
        slice["start"] = s.start;
        slice["end"] = s.end;

        timeline.push_back(move(slice));
    }

    output["processes"] = move(rows);
    output["timeline"] = move(timeline);

    output["averageWaiting"] = result.averageWaiting;
    output["averageTurnaround"] = result.averageTurnaround;
    output["averageResponse"] = result.averageResponse;
    output["cpuUtilization"] = result.cpuUtilization;
    output["totalTime"] = result.totalTime;

    return output;
}

int main() {

    crow::SimpleApp app;

    CROW_ROUTE(app, "/")([]() {
        return "OSLab Backend is Running";
    });

    CROW_ROUTE(app, "/api/fcfs")
    .methods(crow::HTTPMethod::Post)
    ([](const crow::request& req) {

        try {
            auto body = crow::json::load(req.body);

            if (!body ||
                body.t() != crow::json::type::Object ||
                !body.has("processes"))
                return crow::response(400, "Invalid JSON");

            const auto& input = body["processes"];

            if (input.t() != crow::json::type::List ||
                input.size() == 0 || input.size() > 20)
                return crow::response(400, "Invalid processes");

            vector<oslab::Process> processes;
            int id = 1;

            for (const auto& p : input) {

                if (p.t() != crow::json::type::Object ||
                    !p.has("arrival") || !p.has("burst"))
                    return crow::response(400, "Invalid process");

                processes.push_back({
                    id++,
                    readInt(p["arrival"], 0, 1000),
                    readInt(p["burst"], 1, 100)
                });
            }

            // Call our independent scheduling engine.
            auto result = oslab::fcfs(processes);

            return crow::response(toJson(result));

        } catch (const exception& e) {

            return crow::response(400, e.what());
        }
    });

    app.bindaddr("127.0.0.1")
       .port(18080)
       .run();
}