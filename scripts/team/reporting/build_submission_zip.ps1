param(
    [string]$Section = "A"
)

$ErrorActionPreference = "Stop"
$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..\..")).Path
$ParentDir = Split-Path $RepoRoot -Parent
$FinalDir = Join-Path $ParentDir ("FINAL_SUBMISSION_{0}" -f $Section)
New-Item -ItemType Directory -Force -Path $FinalDir | Out-Null

$ZipName = "Project_24I-3131_24I-3022_24I-3126_${Section}.zip"
$ZipPath = Join-Path $FinalDir $ZipName
$PdfPath = Join-Path $FinalDir "Project_24I-3131_24I-3022_24I-3126_${Section}.pdf"

if (Test-Path $ZipPath) {
    $ts = Get-Date -Format "yyyyMMdd_HHmmss"
    $bakZip = "$ZipPath.bak_$ts"
    Move-Item -Force $ZipPath $bakZip
    Write-Output "Backed up existing ZIP -> $bakZip"
}

$pyScript = @'
import os, sys, zipfile

repo_root, git_dir, pdf_path, zip_path = sys.argv[1:5]
exclude_dirs = {
    ".git", "vendor", "node_modules", ".sqe-tools", ".sqe-data",
    "tests/team/.auth", "tests/team/results/coverage-xml",
    "tests/team/results/playwright-report", "tests/team/results/playwright-artifacts",
    "tests/team/results/raw_pw", "tests/team/results/raw_browser", "tests/team/results/raw_cli",
    "docs/sqe/evidence/playwright_clean", "docs/sqe/evidence/browser_captures",
    "test-results", "files/_cache", "files/_sessions", "files/_log", "files/_tmp",
    "scripts/team/reporting/__pycache__", "tests/team/api/__pycache__",
    "tests/team/recovery/__pycache__", "scripts/team/generate_api_data/__pycache__",
}
exclude_files = {
    ".env.sqe", "infection-report.json", "playwright_e2e_run.txt",
    "SQE_Final_Report.html",
    "GLPI_SQE_EXECUTION_PLAN.md", "SQE_Final_Project Fall 2026.md",
    "build_word_and_pdf.py",
}
exclude_rel_files = {
    ".env.sqe",
    "config/config_db.php",
    "config/glpicrypt.key",
    "config/oauth.pem",
    "config/oauth.pub",
    "config/reference.php",
    "docs/sqe/evidence/SQE_Final_Report.html",
    "scripts/team/reporting/build_word_and_pdf.py",
    "tests/team/results/infection-report.json",
    "tests/team/results/playwright_e2e_run.txt",
    "tests/team/results/SQE_Final_Report.html",
}

file_count = 0
with zipfile.ZipFile(zip_path, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6, allowZip64=True) as zf:
    if os.path.isfile(pdf_path):
        zf.write(pdf_path, os.path.basename(pdf_path))
        file_count += 1

    for dirpath, dirnames, filenames in os.walk(repo_root):
        rel_dir = os.path.relpath(dirpath, repo_root).replace("\\", "/")
        if rel_dir == ".":
            rel_dir = ""
        dirnames[:] = [
            d for d in dirnames
            if (f"{rel_dir}/{d}" if rel_dir else d) not in exclude_dirs
            and not d == "__pycache__"
        ]
        for fname in filenames:
            if fname in exclude_files or fname.endswith((".sqe_bak", ".pyc")):
                continue
            rel_file = f"{rel_dir}/{fname}" if rel_dir else fname
            if rel_file in exclude_rel_files:
                continue
            zf.write(os.path.join(dirpath, fname), f"glpi/{rel_file}")
            file_count += 1

    # Include complete full .git directory (zero shallow truncation) for commit history & authorship verification
    for dirpath, _, filenames in os.walk(git_dir):
        rel_dir = os.path.relpath(dirpath, git_dir).replace("\\", "/")
        for fname in filenames:
            if fname.endswith(".lock") or fname.startswith("tmp_obj_"):
                continue
            rel_file = fname if rel_dir == "." else f"{rel_dir}/{fname}"
            comp = zipfile.ZIP_STORED if fname.endswith((".pack", ".idx", ".rev")) else zipfile.ZIP_DEFLATED
            zf.write(os.path.join(dirpath, fname), f"glpi/.git/{rel_file}", compress_type=comp)
            file_count += 1

print(f"ZIP_FILES_WRITTEN={file_count}")
'@

$tmpPy = Join-Path $FinalDir "_sqe_build_zip.py"
$pyScript | Set-Content -Path $tmpPy -Encoding UTF8
try {
    python $tmpPy $RepoRoot (Join-Path $RepoRoot ".git") $PdfPath $ZipPath
    if ($LASTEXITCODE -ne 0) { throw "Python zip builder failed" }
} finally {
    Remove-Item -Force $tmpPy -ErrorAction SilentlyContinue
}

$item = Get-Item $ZipPath
Write-Output ("ZIP created: {0} ({1:N2} MB)" -f $item.FullName, ($item.Length / 1MB))
