$WshShell = New-Object -ComObject WScript.Shell
$Shortcut = $WshShell.CreateShortcut("$env:USERPROFILE\Desktop\Light Box Solver.lnk")
$Shortcut.TargetPath = "C:\Users\Theja\Development\Projects\light-box-solver\dist\win-unpacked\light-box-solver.exe"
$Shortcut.WorkingDirectory = "C:\Users\Theja\Development\Projects\light-box-solver\dist\win-unpacked"
$Shortcut.Description = "Light Box Solver"
$Shortcut.Save()
Write-Host "Shortcut created on Desktop."
