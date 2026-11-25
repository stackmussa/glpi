# SQE Environment Specification

**Recorded Date:** `2026-11-26 (+05:00)`  
**Project Directory:** `E:\S5\SQE\Project\glpi`

---

## 1. Host & Tool Versions (Observed)

| Component | Version / Details | Location / Notes |
| :--- | :--- | :--- |
| **Operating System** | Microsoft Windows 11 Pro (`10.0.26200`, 64-bit) | Host OS |
| **Shell** | Windows PowerShell `5.1.26100.8655` | Primary CLI |
| **Git** | `2.54.0.windows.1` | `C:\Program Files\Git\cmd\git.exe` (GCM enabled) |
| **VS Code** | Installed | `C:\Users\fireh\AppData\Local\Programs\Microsoft VS Code\bin\code.cmd` |
| **Node.js (Host)** | `v24.14.1` | `C:\Program Files\nodejs\node.exe` |
| **Docker Desktop** | Engine `29.9.3`, Compose `v5.7.1` | `E:\Docker\Docker\resources\bin\docker.exe` |
| **Docker Backend** | `wsl2` (`docker-desktop` distro running) | Internal Docker engine only; **no Ubuntu dependency** |
| **Browser** | Chrome / Microsoft Edge | Local testing at `http://127.0.0.1:8080` |

---

## 2. Container Runtime & Database Stack (Observed)

| Service / Container | Base Image / Runtime | Version | Port / Network |
| :--- | :--- | :--- | :--- |
| **`glpi-sqe-app`** | `ghcr.io/glpi-project/glpi-development-env:8.4` (built via `.docker/app/Dockerfile`) | Apache `2.4.71` (Debian), PHP `8.4.28` (OPcache `8.4.28`, Xdebug `3.5.3`) | `127.0.0.1:8080 -> 80/tcp` on `glpi_sqe_net` |
| **`glpi-sqe-db`** | `mariadb:11.8` | `11.8.9-MariaDB-ubu2404` | Internal `3306/tcp` only on `glpi_sqe_net` (not exposed to host) |

---

## 3. Storage & Disk Space (Observed)

- **Host Disks:**
  - `C:` **1.88 GB free** / 118.09 GB used
  - `E:` **18.48 GB free** / 98.90 GB used
- **Repository & Artifacts:** Stored on `E:\S5\SQE\Project\glpi`
- **Docker Virtual Disks (`.vhdx`):** Stored on **E:**
  - `E:\Docker\data\disk\docker_data.vhdx` (holds `glpi_sqe_db` volume, `glpi_sqe_custom_php_ini` volume, and container images)
  - `E:\Docker\data\main\ext4.vhdx`
  - `E:\Docker\Docker\resources\wsl\ext4.vhdx`
- **Unavoidable C: Usage:** Docker Desktop stores small configuration/metadata files under `C:\Users\fireh\AppData\Roaming\Docker\settings-store.json`, so `C:` usage is not zero, but all heavy project files, images, and database volumes reside on `E:`.

---

## 4. WSL2 Clarification

Docker Desktop uses its internal `docker-desktop` WSL2 distribution (`EngineTypeWindows: "wsl2"`) to run Linux containers on Windows. All project workflows, scripts, and daily operations run from **Windows PowerShell** without opening or depending on any Ubuntu distribution.
