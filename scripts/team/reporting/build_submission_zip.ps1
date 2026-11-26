param(
    [string]$Section = "A"
)

$ErrorActionPreference = "Stop"
$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..\..")).Path
$ParentDir = Split-Path $RepoRoot -Parent
$ZipName = "Project_24I-3131_24I-3022_24I-3126_${Section}.zip"
$ZipPath = Join-Path $ParentDir $ZipName
$PdfPath = Join-Path $ParentDir "Project_24I-3131_24I-3022_24I-3126_${Section}.pdf"
$GitStageRoot = Join-Path $ParentDir "_sqe_git_stage"

if (Test-Path $ZipPath) { Remove-Item -Force $ZipPath }
if (Test-Path $GitStageRoot) { Remove-Item -Recurse -Force $GitStageRoot }

# Build a functional shallow .git staging repo (preserves sqe-baseline, sqe-work, tags 12.0.2 & sqe-baseline-2026-11-26,
# and all SQE commits without GLPI's 1.39 GB 20-year upstream history pack).
git init -b init-tmp $GitStageRoot | Out-Null
Push-Location $GitStageRoot
try {
    $prevEap = $ErrorActionPreference
    $ErrorActionPreference = "Continue"
    git fetch --quiet --depth=28 --no-tags "file:///$($RepoRoot -replace '\\','/')" `
        "refs/heads/sqe-work:refs/heads/sqe-work" `
        "refs/heads/sqe-baseline:refs/heads/sqe-baseline" `
        "refs/tags/sqe-baseline-2026-11-26:refs/tags/sqe-baseline-2026-11-26" `
        "refs/tags/12.0.2:refs/tags/12.0.2"
    if ($LASTEXITCODE -ne 0) { throw "git fetch into staging failed ($LASTEXITCODE)" }
    git checkout --quiet -f sqe-work
    if ($LASTEXITCODE -ne 0) { throw "git checkout sqe-work failed ($LASTEXITCODE)" }
    $ErrorActionPreference = $prevEap
    git remote add origin "https://github.com/stackmussa/glpi"
    git remote add upstream "https://github.com/glpi-project/glpi"
} finally {
    Pop-Location
}

$pyScript = @'
import os, sys, zipfile

repo_root, staged_git_dir, pdf_path, zip_path = sys.argv[1:5]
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
    # Include working tree (excluding live 1.4GB .git, vendor, node_modules, secrets, planning prompts)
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
    # Include genuine functional shallow .git directory at glpi/.git/
    for dirpath, _, filenames in os.walk(staged_git_dir):
        rel_dir = os.path.relpath(dirpath, staged_git_dir).replace("\\", "/")
        for fname in filenames:
            rel_file = fname if rel_dir == "." else f"{rel_dir}/{fname}"
            comp = zipfile.ZIP_STORED if fname.endswith((".pack", ".idx", ".rev")) else zipfile.ZIP_DEFLATED
            zf.write(os.path.join(dirpath, fname), f"glpi/.git/{rel_file}", compress_type=comp)
'@

$tmpPy = Join-Path $ParentDir "_sqe_build_zip.py"
$pyScript | Set-Content -Path $tmpPy -Encoding UTF8
try {
    python $tmpPy $RepoRoot (Join-Path $GitStageRoot ".git") $PdfPath $ZipPath
    if ($LASTEXITCODE -ne 0) { throw "Python zip builder failed" }
} finally {
    Remove-Item -Force $tmpPy -ErrorAction SilentlyContinue
    Remove-Item -Recurse -Force $GitStageRoot -ErrorAction SilentlyContinue
}

$item = Get-Item $ZipPath
Write-Output ("ZIP created: {0} ({1:N2} MB)" -f $item.FullName, ($item.Length / 1MB))
