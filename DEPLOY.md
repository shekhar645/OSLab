# Deploying OSLab

This patch is for the completed OSLab project (Upgrade 03 / Professional UI).
It adds a Docker build and Nginx reverse proxy without replacing scheduling algorithms.
It preserves the local Windows run process.

## GitHub

1. Extract this archive into the project root, next to `backend` and `frontend`.
2. Check the existing .gitignore; do not commit .env files, passwords, node_modules, build, dist, or compiled executables.
3. In VS Code PowerShell, from the root, run:

    git status
    git add .
    git commit -m "Prepare OSLab for public deployment"

4. Create an empty GitHub public repository (no generated README/license/gitignore), or use your existing appropriate repository. Check your existing remote:

    git remote -v

If no remote is configured, replace YOUR_USERNAME with your actual GitHub username:

    git branch -M main
    git remote add origin https://github.com/YOUR_USERNAME/OSLab.git
    git push -u origin main

If a remote is already set, verify the destination before pushing; don't add another origin or force push. If your existing repository is not empty, resolve differences first. Complete any GitHub sign-in prompt locally.

## Render

- Open https://dashboard.render.com/ and choose New > Web Service.
- Link your GitHub repository; set Language to Docker, branch to main (or the actual Git branch), and use the repository root.
- Dockerfile path: ./Dockerfile. Docker build context: repository root. Leave the Docker command as the image default.
- Choose Free instance if offered; review plan terms before deploying. Set HTTP health check path to /api/health.
- Click Create Web Service and wait for a successful deploy. The dashboard supplies the real HTTPS URL.
- Visit the URL and check Engine online, CPU FCFS and Round Robin, virtual memory, disk scheduling, allocation, banker, synchronization, and virtual file system.
- Confirm /api/health returns JSON and public /api/system returns HTTP 403. The public System monitor screen deliberately explains that native monitoring is a local-only feature.
- The Free web service can sleep when idle; first access after inactivity can be slow. Add a small note next to the demo link in README.

## Why Docker?

GitHub Pages hosts only static frontend assets. OSLab needs an HTTP server that actually executes its C++ code.
Docker compiles React using Node and the C++ engine using GCC and Asio, then serves both under a single public origin using Nginx.
The C++ API remains bound to loopback inside the container on port 18080. Nginx listens on the platform's PORT.
Only simulator API endpoints are exposed. The native process monitor is blocked both at the gateway and in the public build.

The Docker build has not been executed in the authoring environment (Docker and the user's complete scheduling source are unavailable).
If the first build fails, inspect the actual Render log before changing any source files. The existing local run remains usable.

