# Prepare an inherited-ACL-free directory for private exports on this Windows account.
$ErrorActionPreference = 'Stop'
$taskRoot = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$taskPrivate = Join-Path $taskRoot '.local/private'
New-Item -ItemType Directory -Path $taskPrivate -Force | Out-Null
$taskAcl = Get-Acl -LiteralPath $taskPrivate
$taskAcl.SetAccessRuleProtection($true, $false)
$taskUserSid = [System.Security.Principal.WindowsIdentity]::GetCurrent().User
$taskSystemSid = [System.Security.Principal.SecurityIdentifier]::new('S-1-5-18')
foreach ($taskSid in @($taskUserSid, $taskSystemSid)) {
    $taskRule = [System.Security.AccessControl.FileSystemAccessRule]::new(
        $taskSid, 'FullControl', 'ContainerInherit,ObjectInherit', 'None', 'Allow')
    $taskAcl.SetAccessRule($taskRule)
}
Set-Acl -LiteralPath $taskPrivate -AclObject $taskAcl
Write-Output "Private export directory prepared: $taskPrivate"
