param(
  [string]$TaskName = "PharmacyManagement-DatabaseBackup",
  [string]$StartTime = "02:00",
  [string]$BackendPath = ""
)

if ([string]::IsNullOrWhiteSpace($BackendPath)) {
  $BackendPath = Split-Path -Parent $PSScriptRoot
}

$action = New-ScheduledTaskAction -Execute "npm.cmd" -Argument "run db:backup" -WorkingDirectory $BackendPath
$trigger = New-ScheduledTaskTrigger -Daily -At ([datetime]::Parse($StartTime))
$principal = New-ScheduledTaskPrincipal -UserId $env:USERNAME -LogonType Interactive -RunLevel Limited
Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger $trigger -Principal $principal -Force | Out-Null
Write-Output "Registered daily database backup task '$TaskName' at $StartTime for $BackendPath"
