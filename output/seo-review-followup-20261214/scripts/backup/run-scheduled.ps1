$ErrorActionPreference='Stop'
$backupRoot=Join-Path $env:LOCALAPPDATA 'ZenPlayBackup'
$config=Get-Content -LiteralPath (Join-Path $backupRoot 'settings.json') -Raw | ConvertFrom-Json
if($config.project -ne 'lwdgvjyodnzmfcdrpsbl'){throw 'Unexpected backup project'}
& $config.node (Join-Path $config.repo 'scripts/backup/free-backup.mjs')
exit $LASTEXITCODE
