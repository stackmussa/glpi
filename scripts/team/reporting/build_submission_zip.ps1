param(
    [string]$Section = "SectionTBD"
)

$ErrorActionPreference = "Stop"
$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..\..")).Path
$ParentDir = Split-Path $RepoRoot -Parent
$ZipName = "Project_24I-3131_24I-3022_24I-3126_${Section}.zip"
$ZipPath = Join-Path $ParentDir $ZipName
$PdfPath = Join-Path $ParentDir "Project_24I-3131_24I-3022_24I-3126_${Section}.pdf"

if (Test-Path $ZipPath) { Remove-Item -Force $ZipPath }

$pyScript = @'
import os, sys, zipfile

repo_root, pdf_path, zip_path = sys.argv[1], sys.argv[2], sys.argv[3]
exclude_dirs = {
    "vendor", "node_modules", ".sqe-tools", ".sqe-data",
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
    for dirpath, dirnames, filenames in os.walk(repo_root):
        rel_dir = os.path.relpath(dirpath, repo_root).replace("\\", "/")
        if rel_dir == ".":
            rel_dir = ""
        # Prune excluded directories in-place
        kept = []
        for d in dirnames:
            rel_sub = f"{rel_dir}/{d}" if rel_dir else d
            if rel_sub not in exclude_dirs:
                kept.append(d)
        dirnames[:] = kept
        for fname in filenames:
            if fname in exclude_files:
                continue
            rel_file = f"{rel_dir}/{fname}" if rel_dir else fname
            if rel_file == ".env.sqe":
                continue
            full_path = os.path.join(dirpath, fname)
            zf.write(full_path, f"glpi/{rel_file}")
'@

$tmpPy = Join-Path $ParentDir "_sqe_build_zip.py"
$pyScript | Set-Content -Path $tmpPy -Encoding UTF8
python $tmpPy $RepoRoot $PdfPath $ZipPath
if ($LASTEXITCODE -ne 0) { Remove-Item -Force $tmpPy -ErrorAction SilentlyContinue; throw "Python zip builder failed" }
Remove-Item -Force $tmpPy

$item = Get-Item $ZipPath
Write-Output ("ZIP created: {0} ({1:N2} MB)" -f $item.FullName, ($item.Length / 1MB))
