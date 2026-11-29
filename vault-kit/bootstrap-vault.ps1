<#
.SYNOPSIS
  One-time: push this template into your new, EMPTY, PRIVATE GitHub repo.

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File .\vault-kit\bootstrap-vault.ps1 -RepoUrl https://github.com/<you>/vault.git

  Run once, from any one PC. Then run .vault\setup-pc.ps1 on each PC.
  (Or skip this script and ask Claude Code to populate the repo from a cloud session.)
#>
param(
  [Parameter(Mandatory)][string]$RepoUrl,
  [string]$VaultPath = (Join-Path $HOME 'Vault')
)
$ErrorActionPreference = 'Stop'
$template = Join-Path $PSScriptRoot 'template'

if (Test-Path $VaultPath) { throw "$VaultPath already exists. Pick another -VaultPath or remove it." }
git clone $RepoUrl $VaultPath
Push-Location $VaultPath
try {
  git rev-parse --verify --quiet HEAD | Out-Null
  if ($LASTEXITCODE -eq 0) { throw "Repo is not empty. Bootstrap only targets an empty repo." }
  Copy-Item -Path (Join-Path $template '*') -Destination $VaultPath -Recurse -Force
  Get-ChildItem $template -Force -Filter '.*' | Copy-Item -Destination $VaultPath -Recurse -Force
  git symbolic-ref HEAD refs/heads/main   # works on an unborn branch
  git add -A
  git commit -m "Initial vault structure"
  git push -u origin main
} finally { Pop-Location }
Write-Host "Vault created at $VaultPath. Next: powershell -ExecutionPolicy Bypass -File $VaultPath\.vault\setup-pc.ps1" -ForegroundColor Green
