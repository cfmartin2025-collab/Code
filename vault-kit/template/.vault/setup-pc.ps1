<#
.SYNOPSIS
  One-time setup of the synced vault on a Windows PC (home or work).

.DESCRIPTION
  Run from inside the cloned vault:
      powershell -ExecutionPolicy Bypass -File .\.vault\setup-pc.ps1

  What it does (all per-user, no admin needed):
    1. Installs Obsidian via winget if missing.
    2. Sets vault-local git config (rebase pulls, LF endings, identity if unset).
    3. Registers a hidden scheduled task "VaultSync" that commits/pulls/pushes
       every N minutes and at logon, so edits from Obsidian, Explorer or
       Claude Code in other folders all sync even when Claude isn't running.
    4. Adds the vault to Claude Code's permissions.additionalDirectories so any
       local Claude Code session can read/write it, not just ones started here.
    5. Runs one sync.

  Re-running is safe: every step is idempotent.

  Assumed: Windows 10 1809+ / Windows 11, Windows PowerShell 5.1 or PowerShell 7,
  Git for Windows installed (Claude Code on Windows needs it anyway).
#>
[CmdletBinding()]
param(
  [int]$IntervalMinutes = 10,
  [string]$TaskName = 'VaultSync'
)
$ErrorActionPreference = 'Stop'

$VaultPath = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
Write-Host "Vault: $VaultPath" -ForegroundColor Cyan
if (-not (Test-Path (Join-Path $VaultPath '.git'))) { throw "No .git folder in $VaultPath. Clone the vault repo first." }

# ---- 1. Git + Git Bash -------------------------------------------------------
$git = Get-Command git -ErrorAction SilentlyContinue
if (-not $git) {
  throw "Git not found. Install it first:  winget install --id Git.Git -e  (or https://git-scm.com), then reopen PowerShell."
}
# git.exe lives in <Git>\cmd\ ; bash.exe in <Git>\bin\
$gitRoot = Split-Path (Split-Path $git.Source -Parent) -Parent
$bash = Join-Path $gitRoot 'bin\bash.exe'
if (-not (Test-Path $bash)) { throw "Git Bash not found at $bash. Reinstall Git for Windows with default options." }
Write-Host "Git Bash: $bash"

# ---- 2. Obsidian ------------------------------------------------------------
$obsidianExe = Join-Path $env:LOCALAPPDATA 'Programs\Obsidian\Obsidian.exe'
if (-not (Test-Path $obsidianExe)) {
  if (Get-Command winget -ErrorAction SilentlyContinue) {
    Write-Host "Installing Obsidian (per-user)..."
    winget install --id Obsidian.Obsidian -e --scope user --accept-package-agreements --accept-source-agreements | Out-Host
  } else {
    Write-Warning "winget unavailable (common on locked-down work PCs). Install Obsidian manually from obsidian.md."
  }
}

# ---- 3. Vault-local git config ------------------------------------------------
Push-Location $VaultPath
try {
  git config pull.rebase true
  git config rebase.autoStash true
  git config core.autocrlf false        # .gitattributes handles line endings
  git config core.quotepath false
  if (-not (git config user.name))  { git config user.name  (Read-Host 'Git commit name') }
  if (-not (git config user.email)) { git config user.email (Read-Host 'Git commit email (GitHub noreply address is fine)') }
  $branch = git rev-parse --abbrev-ref HEAD
  if ($branch -ne 'main') { Write-Warning "Vault is on '$branch'. Sync only runs on main:  git switch main" }
} finally { Pop-Location }

# ---- 4. Scheduled task ----------------------------------------------------------
# conhost --headless keeps a console window from flashing up every interval.
$syncSh  = (Join-Path $VaultPath '.vault/sync.sh') -replace '\\','/'
$action  = New-ScheduledTaskAction -Execute 'conhost.exe' `
            -Argument "--headless `"$bash`" `"$syncSh`" sync"
$triggers = @(
  (New-ScheduledTaskTrigger -AtLogOn -User "$env:USERDOMAIN\$env:USERNAME"),
  (New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) `
      -RepetitionInterval (New-TimeSpan -Minutes $IntervalMinutes))
)
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries `
            -DontStopIfGoingOnBatteries -MultipleInstances IgnoreNew `
            -ExecutionTimeLimit (New-TimeSpan -Minutes 5)
$principal = New-ScheduledTaskPrincipal -UserId "$env:USERDOMAIN\$env:USERNAME" -LogonType Interactive -RunLevel Limited

Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger $triggers `
  -Settings $settings -Principal $principal -Force | Out-Null
Write-Host "Scheduled task '$TaskName' registered (every $IntervalMinutes min + at logon)." -ForegroundColor Green

# ---- 5. Claude Code: allow the vault from any project -------------------------------
$claudeDir = Join-Path $HOME '.claude'
$cfgPath   = Join-Path $claudeDir 'settings.json'
New-Item -ItemType Directory -Force -Path $claudeDir | Out-Null
$cfg = if (Test-Path $cfgPath) { Get-Content $cfgPath -Raw | ConvertFrom-Json } else { [pscustomobject]@{} }
if (-not $cfg.PSObject.Properties['permissions']) { $cfg | Add-Member permissions ([pscustomobject]@{}) }
$dirs = @()
if ($cfg.permissions.PSObject.Properties['additionalDirectories']) { $dirs = @($cfg.permissions.additionalDirectories) }
if ($dirs -notcontains $VaultPath) {
  $dirs += $VaultPath
  $cfg.permissions | Add-Member additionalDirectories $dirs -Force
  if (Test-Path $cfgPath) { Copy-Item $cfgPath "$cfgPath.bak" -Force }
  $cfg | ConvertTo-Json -Depth 20 | Set-Content $cfgPath -Encoding UTF8
  Write-Host "Added vault to $cfgPath (backup: settings.json.bak)." -ForegroundColor Green
} else {
  Write-Host "Vault already in Claude Code additionalDirectories."
}

# ---- 6. First sync ---------------------------------------------------------------------
& $bash $syncSh sync
Write-Host ""
Write-Host "Done. Open Obsidian -> 'Open folder as vault' -> $VaultPath" -ForegroundColor Cyan
Write-Host "Sync log: $VaultPath\.vault\sync.log"
