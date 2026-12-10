# Installs Chris's Claude Code kit (skills, agents, CLAUDE.md) into %USERPROFILE%\.claude
# so it loads in every folder, not just this repo. Safe to re-run: existing files are backed up.
# Usage (from repo root):  powershell -ExecutionPolicy Bypass -File kit\install.ps1
$ErrorActionPreference = 'Stop'
$repo   = Split-Path -Parent $PSScriptRoot
$target = Join-Path $env:USERPROFILE '.claude'
$stamp  = Get-Date -Format 'yyyyMMdd-HHmmss'
$backup = Join-Path $target "backup-$stamp"

foreach ($sub in 'skills','agents') {
    $src = Join-Path $repo ".claude\$sub"
    $dst = Join-Path $target $sub
    New-Item -ItemType Directory -Force -Path $dst | Out-Null
    Get-ChildItem $src | ForEach-Object {
        $existing = Join-Path $dst $_.Name
        if (Test-Path $existing) {
            New-Item -ItemType Directory -Force -Path (Join-Path $backup $sub) | Out-Null
            Move-Item $existing (Join-Path $backup $sub)
        }
        Copy-Item $_.FullName $dst -Recurse
        Write-Host "  + $sub\$($_.Name)"
    }
}

$claudeMd = Join-Path $target 'CLAUDE.md'
if (Test-Path $claudeMd) {
    New-Item -ItemType Directory -Force -Path $backup | Out-Null
    Copy-Item $claudeMd $backup
}
Copy-Item (Join-Path $repo 'CLAUDE.md') $claudeMd -Force
Write-Host "  + CLAUDE.md"
if (Test-Path $backup) { Write-Host "Previous files backed up to $backup" }
Write-Host "Done. Restart Claude Code to load the kit."
