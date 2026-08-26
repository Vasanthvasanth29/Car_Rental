Set objShell = CreateObject("Shell.Application")
objShell.ShellExecute "cmd.exe", "/c net start postgresql-x64-18 & timeout /t 3 & echo. & echo PostgreSQL started! & pause", "", "runas", 1
