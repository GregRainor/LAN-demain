# Portable Java for the Firebase emulators only. No system installation or PATH change.
$ErrorActionPreference = 'Stop'
$taskRoot = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$taskToolRoot = Join-Path $taskRoot '.local/tools'
$taskArchive = Join-Path $taskToolRoot 'OpenJDK21U-jre_x64_windows_hotspot_21.0.12.1_1.zip'
$taskJavaRoot = Join-Path $taskToolRoot 'java'
$taskUrl = 'https://github.com/adoptium/temurin21-binaries/releases/download/jdk-21.0.12.1%2B1/OpenJDK21U-jre_x64_windows_hotspot_21.0.12.1_1.zip'
$taskSha256 = 'd35f31e712f0fcf6ac5a093edc90204fbff22f720ba3950bd09d331d5e621636'
New-Item -ItemType Directory -Path $taskToolRoot -Force | Out-Null
if (-not (Test-Path -LiteralPath $taskArchive)) {
    Invoke-WebRequest -Uri $taskUrl -OutFile $taskArchive
}
if ((Get-FileHash -LiteralPath $taskArchive -Algorithm SHA256).Hash.ToLowerInvariant() -ne $taskSha256) {
    throw 'Java archive checksum mismatch. No archive content was executed.'
}
if (-not (Test-Path -LiteralPath $taskJavaRoot)) {
    Expand-Archive -LiteralPath $taskArchive -DestinationPath $taskJavaRoot
}
$taskJava = Get-ChildItem -LiteralPath $taskJavaRoot -Filter java.exe -File -Recurse |
    Select-Object -First 1
if (-not $taskJava) { throw 'Portable java.exe not found after extraction.' }
& $taskJava.FullName -version
if ($LASTEXITCODE -ne 0) { throw 'Portable Java could not start.' }
Write-Output "Java for local tests: $($taskJava.FullName)"
