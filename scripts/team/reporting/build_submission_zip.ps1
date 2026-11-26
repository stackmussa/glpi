param(
    [string]$Section = "SectionTBD"
)

$ErrorActionPreference = "Stop"
$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..\..")).Path
$ParentDir = Split-Path $RepoRoot -Parent
$ZipName = "Project_24I-3131_24I-3022_24I-3126_${Section}.zip"
$ZipPath = Join-Path $ParentDir $ZipName
$PdfPath = Join-Path $ParentDir "Project_24I-3131_24I-3022_24I-3126_${Section}.pdf"
$BundlePath = Join-Path $ParentDir "_sqe_commits.bundle"
$GitEvidencePath = Join-Path $ParentDir "_git_evidence.txt"

if (Test-Path $ZipPath) { Remove-Item -Force $ZipPath }
if (Test-Path $BundlePath) { Remove-Item -Force $BundlePath }
if (Test-Path $GitEvidencePath) { Remove-Item -Force $GitEvidencePath }

Push-Location $RepoRoot
try {
    git bundle create $BundlePath "sqe-baseline~1..sqe-work" sqe-baseline-2026-11-26 | Out-Null
    @(
        "=== git remote -v ==="
        (git remote -v)
        ""
        "=== git show-ref ==="
        (git show-ref | Select-String -Pattern "sqe-|12\.0\.2|HEAD")
        ""
        "=== git log sqe-baseline~1..sqe-work --stat ==="
        (git log "sqe-baseline~1..sqe-work" --stat)
    ) | Set-Content -Path $GitEvidencePath -Encoding UTF8
} finally {
    Pop-Location
}

$pyScript = @'
import os, sys, zipfile

repo_root, pdf_path, bundle_path, git_ev_path, zip_path = sys.argv[1:6]
exclude_dirs = {
    ".git", "vendor", "node_modules", ".sqe-tools", ".sqe-data",
    "tests/team/.auth", "tests/team/results/coverage-xml",
    "tests/team/results/playwright-report", "test-results",
    "files/_cache", "files/_sessions", "files/_log", "files/_tmp",
}
exclude_files = {
    ".env.sqe", "infection-report.json",
    "GLPI_SQE_EXECUTION_PLAN.md", "prompts.txt",
    "SQE_Final_Project Fall 2026.md",
}

with zipfile.ZipFile(zip_path, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
    if os.path.isfile(pdf_path):
        zf.write(pdf_path, os.path.basename(pdf_path))
    if os.path.isfile(bundle_path):
        zf.write(bundle_path, "sqe-commits.bundle")
    if os.path.isfile(git_ev_path):
        zf.write(git_ev_path, "git-evidence.txt")
    for dirpath, dirnames, filenames in os.walk(repo_root):
        rel_dir = os.path.relpath(dirpath, repo_root).replace("\\", "/")
        if rel_dir == ".":
            rel_dir = ""
        dirnames[:] = [
            d for d in dirnames
            if (f"{rel_dir}/{d}" if rel_dir else d) not in exclude_dirs
        ]
        for fname in filenames:
            if fname in exclude_files:
                continue
            rel_file = f"{rel_dir}/{fname}" if rel_dir else fname
            if rel_file == ".env.sqe":
                continue
            zf.write(os.path.join(dirpath, fname), f"glpi/{rel_file}")
'@

$tmpPy = Join-Path $ParentDir "_sqe_build_zip.py"
$pyScript | Set-Content -Path $tmpPy -Encoding UTF8
try {
    python $tmpPy $RepoRoot $PdfPath $BundlePath $GitEvidencePath $ZipPath
    if ($LASTEXITCODE -ne 0) { throw "Python zip builder failed" }
} finally {
    Remove-Item -Force $tmpPy, $BundlePath, $GitEvidencePath -ErrorAction SilentlyContinue
}

$item = Get-Item $ZipPath
Write-Output ("ZIP created: {0} ({1:N2} MB)" -f $item.FullName, ($item.Length / 1MB))
