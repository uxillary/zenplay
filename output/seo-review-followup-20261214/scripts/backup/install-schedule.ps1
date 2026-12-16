# Native application-maintenance job; no recurring AI task or paid service.
# Runs only as the already signed-in owner, with no saved Windows password.
$ErrorActionPreference='Stop'
$backupRoot=Join-Path $env:LOCALAPPDATA 'ZenPlayBackup'
$config=Get-Content -LiteralPath (Join-Path $backupRoot 'settings.json') -Raw | ConvertFrom-Json
if($config.project -ne 'lwdgvjyodnzmfcdrpsbl'){throw 'Unexpected backup project'}
$backupScript=Join-Path $config.repo 'scripts/backup/run-scheduled.ps1'
if(-not(Test-Path -LiteralPath $backupScript)){throw 'Backup script missing'}
$taskName='ZenPlay encrypted local backup'
$powershellExe=Join-Path $env:WINDIR 'System32/WindowsPowerShell/v1.0/powershell.exe'
$arguments='-NoProfile -NonInteractive -WindowStyle Hidden -File "'+$backupScript+'"'
$userSid=[Security.Principal.WindowsIdentity]::GetCurrent().User.Value
$existing=Get-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue
if($existing -and ($existing.Actions.Execute -ne $powershellExe -or $existing.Actions.Arguments -ne $arguments)){throw 'Existing task differs; no task overwritten'}
$action=New-ScheduledTaskAction -Execute $powershellExe -Argument $arguments -WorkingDirectory $config.repo
$trigger=New-ScheduledTaskTrigger -Daily -At '03:45'
$principal=New-ScheduledTaskPrincipal -UserId $userSid -LogonType Interactive -RunLevel Limited
$settings=New-ScheduledTaskSettingsSet -StartWhenAvailable -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Minutes 15) -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
Register-ScheduledTask -TaskName $taskName -Action $action -Trigger $trigger -Principal $principal -Settings $settings -Description 'Free encrypted ZenPlay PostgreSQL export; owner-only PC copy plus verified E: HDD copy. Live checkout stays disabled. Requires signed-in owner and Supabase CLI access.' -Force | Out-Null
$saved=Get-ScheduledTask -TaskName $taskName
if($saved.State -eq 'Disabled' -or $saved.Principal.LogonType -ne 'Interactive'){throw 'Unexpected saved task state'}
[pscustomobject]@{TaskName=$taskName;State=$saved.State;DailyLocalTime='03:45';TimeZone=(Get-TimeZone).Id;StartWhenAvailable=$saved.Settings.StartWhenAvailable;WindowsPasswordStored=$false;PaidService=$false}
