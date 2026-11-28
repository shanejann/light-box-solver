$ErrorActionPreference = 'Stop'

# Resolve paths relative to this script so it works from any checkout location.
$AppDir = Join-Path $PSScriptRoot 'dist\win-unpacked'
$Exe = Join-Path $AppDir 'light-box-solver.exe'

if (-not (Test-Path $Exe)) {
  Write-Error "Build not found at $Exe. Run 'npm run build:unpack' first."
}

$WshShell = New-Object -ComObject WScript.Shell
$Shortcut = $WshShell.CreateShortcut("$env:USERPROFILE\Desktop\Light Box Solver.lnk")
$Shortcut.TargetPath = $Exe
$Shortcut.WorkingDirectory = $AppDir
$Shortcut.IconLocation = "$Exe,0"
$Shortcut.Description = 'Light Box Solver'
$Shortcut.Save()
Write-Host 'Shortcut created on Desktop.'
