Dim fso, baseDir, pyw, studioPy, shell
Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")
baseDir = fso.GetParentFolderName(WScript.ScriptFullName)
pyw = baseDir & "\.venv\Scripts\pythonw.exe"
studioPy = baseDir & "\studio.py"
shell.CurrentDirectory = baseDir
shell.Run """" & pyw & """ """ & studioPy & """", 0, False
