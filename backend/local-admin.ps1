# Windows-only helper for the synthetic rk_local operator. The password stays out
# of command arguments, source files, stdout, npm logs, and the database seed.
[CmdletBinding(DefaultParameterSetName='create')]
param(
  [Parameter(ParameterSetName='create')][switch]$Initialize,
  [Parameter(ParameterSetName='temporary')][switch]$Temporary,
  [Parameter(ParameterSetName='restore')][switch]$Restore
)
$ErrorActionPreference = 'Stop'
if ($env:OS -ne 'Windows_NT') { throw 'This helper requires Windows DPAPI.' }
if ($PSVersionTable.PSEdition -eq 'Desktop') {
  $env:PSModulePath = "$PSHOME\Modules;" + $env:PSModulePath
}
$directory = Join-Path $env:LOCALAPPDATA 'RavanKook'
$path = Join-Path $directory 'rk_local-admin.dpapi'
if (!$Initialize) {
  $secret = Get-Content -LiteralPath $path -Raw | ForEach-Object { ConvertTo-SecureString $_.Trim() }
  try {
    if ($Temporary -or $Restore) {
      Push-Location $PSScriptRoot
      try {
        $mode = if ($Restore) { 'restore' } else { 'temporary' }
        [System.Net.NetworkCredential]::new('', $secret).Password | node ./local-admin-password.mjs $mode
        if ($LASTEXITCODE -ne 0) { throw 'Local password change failed.' }
      } finally { Pop-Location }
      return
    }
    Set-Clipboard -Value ([System.Net.NetworkCredential]::new('', $secret).Password)
    Write-Output 'Local test administrator password copied. Clear your clipboard after use.'
  } finally { $secret.Dispose() }
  return
}

Push-Location $PSScriptRoot
try {
  if (Test-Path -LiteralPath $path) { throw 'A local admin key already exists. It will not be overwritten.' }
  $target = node --env-file=.env -e "const u=new URL(process.env.DATABASE_URL); if(process.env.NODE_ENV!=='development'||u.hostname!=='127.0.0.1'||u.pathname!=='/rk_local'||process.env.OTP_PROVIDER!=='terminal'||process.env.PAYMENT_PROVIDER!=='sandbox') process.exit(1); console.log(u.host+u.pathname)"
  if ($LASTEXITCODE -ne 0) { throw 'Expected the local test database.' }
  if (!(Test-Path 'dist/bootstrap-admin.js')) { throw 'Run npm run build first.' }
  $bytes = New-Object byte[] 24
  $random = [System.Security.Cryptography.RandomNumberGenerator]::Create()
  try { $random.GetBytes($bytes) } finally { $random.Dispose() }
  $password = [Convert]::ToBase64String($bytes)
  $secret = ConvertTo-SecureString $password -AsPlainText -Force
  New-Item -ItemType Directory -Force -Path $directory | Out-Null
  $secret | ConvertFrom-SecureString | Out-File -LiteralPath $path -NoClobber -Encoding ascii
  try {
    @{ phone='9003300001'; password=$password } | ConvertTo-Json -Compress |
      node dist/bootstrap-admin.js $target development
    if ($LASTEXITCODE -ne 0) { throw 'Setup failed. The new DPAPI file is not proof of a created account.' }
  } finally {
    $secret.Dispose()
    Remove-Variable password,bytes,secret
  }
} finally { Pop-Location }
