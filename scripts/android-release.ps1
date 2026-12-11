$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
function Run($exe, [string[]]$arguments) {
    & $exe @arguments
    if ($LASTEXITCODE -ne 0) { throw "Command failed: $exe ($LASTEXITCODE)" }
}
function Read-Secret($prompt) {
    $secret = Read-Host $prompt -AsSecureString
    $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secret)
    try { [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) }
    finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr); $secret.Dispose() }
}
$p = Get-Content package.json -Raw | ConvertFrom-Json
$c = Get-Content release.local.json -Raw | ConvertFrom-Json
if ($p.version -notmatch '^\d+\.\d+\.\d+$' -or $p.androidVersionCode -lt 1) { throw 'Invalid version' }
$jdk = [Environment]::ExpandEnvironmentVariables($c.jdkPath)
$key = [Environment]::ExpandEnvironmentVariables($c.keystorePath)
if (!(Test-Path "$jdk\bin\java.exe") -or !(Test-Path $key -PathType Leaf)) { throw 'JDK or keystore not found' }
$sdk = $env:ANDROID_HOME
if (!$sdk) { throw 'ANDROID_HOME is not set' }
$bt = Get-ChildItem "$sdk\build-tools" -Directory | Where-Object { $_.Name -match '^\d+\.\d+\.\d+$' -and (Test-Path "$($_.FullName)\apksigner.bat") -and (Test-Path "$($_.FullName)\aapt.exe") } | Sort-Object { [version]$_.Name } -Descending | Select-Object -First 1
if (!$bt) { throw 'Stable Android SDK Build Tools not found' }
$signer = Join-Path $bt.FullName 'apksigner.bat'
$aapt = Join-Path $bt.FullName 'aapt.exe'
$dest = Join-Path (Get-Location).Path "releases\health-log-v$($p.version).apk"
if (Test-Path $dest) { throw "APK already exists: $dest. Move it aside or increment the version." }
$oldJava = $env:JAVA_HOME; $oldPath = $env:Path
$temp = Join-Path ([IO.Path]::GetTempPath()) ([guid]::NewGuid().ToString())
try {
    $env:JAVA_HOME = $jdk; $env:Path = "$jdk\bin;$oldPath"
    Run npm.cmd @('run','lint')
    Run npx.cmd @('vitest','run')
    Run npm.cmd @('run','android:sync')
    $unsigned = Join-Path (Get-Location).Path 'android\app\build\outputs\apk\release\app-release-unsigned.apk'
    if (Test-Path $unsigned) { Remove-Item $unsigned -Force }
    Push-Location android
    try { Run .\gradlew.bat @(':app:assembleRelease','--no-daemon',"-Dorg.gradle.java.home=$jdk") } finally { Pop-Location }
    if (!(Test-Path $unsigned)) { throw 'Unsigned release APK not found' }
    New-Item -ItemType Directory -Path $temp | Out-Null
    $signed = Join-Path $temp 'signed.apk'
    $env:HEALTH_RELEASE_STORE_PASS = Read-Secret 'Key store password'
    $env:HEALTH_RELEASE_KEY_PASS = Read-Secret 'Key password'
    try { Run $signer @('sign','--ks',$key,'--ks-key-alias',$c.keyAlias,'--ks-pass','env:HEALTH_RELEASE_STORE_PASS','--key-pass','env:HEALTH_RELEASE_KEY_PASS','--out',$signed,$unsigned) }
    finally { Remove-Item Env:HEALTH_RELEASE_STORE_PASS,Env:HEALTH_RELEASE_KEY_PASS -ErrorAction SilentlyContinue }
    $cert = & $signer verify --verbose --print-certs $signed
    if ($LASTEXITCODE -ne 0) { throw 'Signature verification failed' }
    $cert | Write-Host
    if (($cert -join "`n") -notmatch ('(?im)certificate SHA-256 digest:\s*' + [regex]::Escape($c.certificateSha256) + '\s*$')) { throw 'Signing certificate mismatch' }
    $badging = & $aapt dump badging $signed
    if ($LASTEXITCODE -ne 0) { throw 'APK metadata verification failed' }
    $expected = "package: name='jp.kmikawa.healthlog' versionCode='$($p.androidVersionCode)' versionName='$($p.version)'"
    if (!(($badging -join "`n").Contains($expected))) { throw 'APK version or application ID mismatch' }
    New-Item -ItemType Directory -Path releases -Force | Out-Null
    Copy-Item $signed $dest
    Write-Host "Release APK: $dest"
    Get-FileHash $dest
} finally {
    Remove-Item Env:HEALTH_RELEASE_STORE_PASS,Env:HEALTH_RELEASE_KEY_PASS -ErrorAction SilentlyContinue
    $env:JAVA_HOME = $oldJava; $env:Path = $oldPath
    if (Test-Path $temp) { Remove-Item $temp -Recurse -Force }
}
