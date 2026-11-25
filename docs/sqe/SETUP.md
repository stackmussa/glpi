# SQE Setup, Startup, Shutdown & Safe Reset Guide (Windows-First)

**Working Directory for All Commands:** `E:\S5\SQE\Project\glpi`  
**Shell:** Windows PowerShell  
**Local Application URL:** `http://127.0.0.1:8080`

> **Docker PATH note:** On this machine, Docker CLI is located at `E:\Docker\Docker\resources\bin\docker.exe` and is not on the default PowerShell `PATH`. Prepend it in your PowerShell session before running `docker` commands:
> ```powershell
> $env:PATH = "E:\Docker\Docker\resources\bin;" + $env:PATH
> ```

---

## 1. Prerequisites

- Windows 11 Pro (64-bit) with Windows PowerShell 5.1+
- Docker Desktop for Windows (running; uses its internal `docker-desktop` WSL2 backend — no Ubuntu terminal or Ubuntu installation required)
- Git for Windows (`2.54.0.windows.1+`)
- Google Chrome or Microsoft Edge

---

## 2. Initial Environment Setup (Already Completed for Baseline)

1. Ensure `.env.sqe` exists locally (copied from `.env.sqe.example` with local-only credentials; **never commit `.env.sqe`**):
   ```powershell
   Set-Location "E:\S5\SQE\Project\glpi"
   Copy-Item .env.sqe.example .env.sqe
   ```
2. Build and start the SQE containers:
   ```powershell
   $env:PATH = "E:\Docker\Docker\resources\bin;" + $env:PATH
   docker compose --env-file .env.sqe -f docker-compose.sqe.yml up -d --build
   ```
3. Install GLPI Composer/npm dependencies and compile assets/locales inside `glpi-sqe-app`:
   ```powershell
   docker exec -e COMPOSER_PROCESS_TIMEOUT=0 glpi-sqe-app php bin/console dependencies install
   ```
4. Initialize the GLPI database schema and default records:
   ```powershell
   $envMap = @{}
   Get-Content ".env.sqe" | ForEach-Object { if ($_ -match "^([^#=]+)=(.*)$") { $envMap[$matches[1].Trim()] = $matches[2].Trim() } }
   docker exec glpi-sqe-app php bin/console db:install --db-host=db --db-name=$($envMap["MARIADB_DATABASE"]) --db-user=$($envMap["MARIADB_USER"]) --db-password=$($envMap["MARIADB_PASSWORD"]) --no-interaction
   ```

---

## 3. Daily Operations (Start, Stop, Restart, Status, Logs)

All commands run from `E:\S5\SQE\Project\glpi` in Windows PowerShell (with `E:\Docker\Docker\resources\bin` in `$env:PATH`):

- **Start GLPI & MariaDB:**
  ```powershell
  docker compose --env-file .env.sqe -f docker-compose.sqe.yml up -d
  ```
- **Stop GLPI & MariaDB (preserves database volume `glpi_sqe_db`):**
  ```powershell
  docker compose --env-file .env.sqe -f docker-compose.sqe.yml stop
  ```
- **Stop and remove containers (preserves database volume `glpi_sqe_db`):**
  ```powershell
  docker compose --env-file .env.sqe -f docker-compose.sqe.yml down
  ```
- **Restart GLPI & MariaDB:**
  ```powershell
  docker compose --env-file .env.sqe -f docker-compose.sqe.yml restart
  ```
- **Check container status & health:**
  ```powershell
  docker compose --env-file .env.sqe -f docker-compose.sqe.yml ps
  docker exec glpi-sqe-app php bin/console system:status
  ```
- **Inspect logs:**
  ```powershell
  docker logs glpi-sqe-app --tail 50
  docker logs glpi-sqe-db --tail 50
  ```
- **Verify HTTP availability:**
  ```powershell
  Invoke-WebRequest -Uri "http://127.0.0.1:8080" -UseBasicParsing | Select-Object StatusCode
  ```

---

## 4. Safe Synthetic-Data Reset Procedure

> **Safety rule:** Never run `docker system prune`, `docker volume prune`, or `docker compose down -v` unless you intentionally want to destroy the entire database volume.

To reset **only** the SQE synthetic test data cleanly between test runs without deleting Docker volumes or images:
1. Run the team reset script (to be implemented in **P03** under `scripts/team/reset/`), which targets only the `glpi_sqe` test records or re-runs `db:install --force` on the dedicated `glpi_sqe` database and re-seeds synthetic accounts/tickets.
2. Clear GLPI cache:
   ```powershell
   docker exec glpi-sqe-app php bin/console cache:clear
   ```

---

## 5. Troubleshooting

- **`docker` or `docker-credential-desktop` not found:** Prepend `E:\Docker\Docker\resources\bin;` to `$env:PATH`.
- **Line-ending errors in Linux container (`$'\r': command not found`):** Git for Windows `core.autocrlf=true` checks out `.sh` and `bin/console` with CRLF. Convert affected scripts to LF using `docker exec glpi-sqe-app sed -i 's/\r$//' <path>`.
- **Composer extraction timeout over Windows bind mount:** Always pass `-e COMPOSER_PROCESS_TIMEOUT=0` when running Composer inside `glpi-sqe-app`.
