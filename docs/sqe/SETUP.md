# SQE Setup, Startup, Shutdown & Safe Reset Guide (Windows & Linux)

**Working Directory for All Commands:** Repository root (e.g., `E:\S5\SQE\Project\glpi` on Windows or `/path/to/glpi` on Linux/CI)  
**Shells:** Windows PowerShell `5.1+` or Linux `bash` (the Docker Compose stack and PHP/Python/Node commands run identically on both Windows Docker Desktop and Ubuntu Linux Engine)  
**Local Application URL:** `http://127.0.0.1:8080`

> **Docker PATH note:** On this machine, Docker CLI is located at `E:\Docker\Docker\resources\bin\docker.exe` and is not on the default PowerShell `PATH`. Prepend it in your PowerShell session before running `docker` commands:
> ```powershell
> $env:PATH = "E:\Docker\Docker\resources\bin;" + $env:PATH
> ```

---

## 1. Prerequisites

- **Windows:** Windows 11 Pro (64-bit) with PowerShell 5.1+, Docker Desktop for Windows, Git `2.54+`, Google Chrome / Edge.
- **Linux / CI:** Ubuntu 22.04/24.04 (or GitHub `ubuntu-latest`) with Docker Engine (`docker compose v2`), `bash`, Git `2.40+`, PHP `8.3+`, Python `3.11+`, and Node `20+`.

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
1. Run the team reset and seed scripts (`scripts/team/reset/reset_sqe.ps1` / `reset_sqe.php` and `scripts/team/seed/seed_sqe.ps1` / `seed_sqe.php`), which remove only synthetic `[SQE-TEST]` / `sqe_*` records in `glpi_sqe` and re-seed deterministic accounts (`uid=7` Self-Service, `uid=8` Technician, `uid=9` Supervisor):
   ```powershell
   powershell -ExecutionPolicy Bypass -File scripts\team\reset\reset_sqe.ps1
   powershell -ExecutionPolicy Bypass -File scripts\team\seed\seed_sqe.ps1
   ```
2. Clear GLPI cache:
   ```powershell
   docker exec glpi-sqe-app php bin/console cache:clear
   ```

---

## 5. Troubleshooting

- **`docker` or `docker-credential-desktop` not found:** Prepend `E:\Docker\Docker\resources\bin;` to `$env:PATH`.
- **Line-ending errors in Linux container (`$'\r': command not found`):** Git for Windows `core.autocrlf=true` checks out `.sh` and `bin/console` with CRLF. Convert affected scripts to LF using `docker exec glpi-sqe-app sed -i 's/\r$//' <path>`.
- **Composer extraction timeout over Windows bind mount:** Always pass `-e COMPOSER_PROCESS_TIMEOUT=0` when running Composer inside `glpi-sqe-app`.
