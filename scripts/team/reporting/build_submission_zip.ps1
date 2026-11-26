param(
    [string]$Section = "SectionTBD"
)

$ErrorActionPreference = "Stop"
$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..\..")).Path
$ParentDir = Split-Path $RepoRoot -Parent
$ZipName = "Project_24I-3131_24I-3022_24I-3126_${Section}.zip"
$ZipPath = Join-Path $ParentDir $ZipName
$StageDir = Join-Path $ParentDir "_sqe_zip_stage"

if (Test-Path $StageDir) { Remove-Item -Recurse -Force $StageDir }
if (Test-Path $ZipPath) { Remove-Item -Force $ZipPath }

New-Item -ItemType Directory -Path $StageDir | Out-Null
$StageRepo = Join-Path $StageDir "glpi"

# Copy repo excluding heavy runtime/vendor/node_modules and local secrets/tools
$excludeDirs = @(
    (Join-Path $RepoRoot "vendor"),
    (Join-Path $RepoRoot "node_modules"),
    (Join-Path $RepoRoot ".sqe-tools"),
    (Join-Path $RepoRoot ".sqe-data"),
    (Join-Path $RepoRoot "tests\team\.auth"),
    (Join-Path $RepoRoot "tests\team\results\coverage-xml"),
    (Join-Path $RepoRoot "tests\team\results\playwright-report"),
    (Join-Path $RepoRoot "test-results"),
    (Join-Path $RepoRoot "files\_cache"),
    (Join-Path $RepoRoot "files\_sessions"),
    (Join-Path $RepoRoot "files\_log"),
    (Join-Path $RepoRoot "files\_tmp")
)
$excludeFiles = @(
    ".env.sqe",
    "infection-report.json",
    "GLPI_SQE_EXECUTION_PLAN.md",
    "prompts.txt",
    "SQE_Final_Project Fall 2026.md"
)

& robocopy $RepoRoot $StageRepo /E /XD $excludeDirs /XF $excludeFiles /NFL /NDL /NJH /NJS /nc /ns /np | Out-Null
if ($LASTEXITCODE -ge 8) { throw "robocopy failed with exit code $LASTEXITCODE" }

$PdfPath = Join-Path $ParentDir "Project_24I-3131_24I-3022_24I-3126_${Section}.pdf"
if (Test-Path $PdfPath) {
    Copy-Item $PdfPath -Destination $StageDir -Force
}

Compress-Archive -Path (Join-Path $StageDir "*") -DestinationPath $ZipPath -CompressionLevel Optimal
Remove-Item -Recurse -Force $StageDir

$item = Get-Item $ZipPath
Write-Output ("ZIP created: {0} ({1:N2} MB)" -f $item.FullName, ($item.Length / 1MB))
