@echo off
"C:\Windows\System32\OpenSSH\ssh.exe" -o StrictHostKeyChecking=no -o UserKnownHostsFile=NUL -o LogLevel=ERROR %*
