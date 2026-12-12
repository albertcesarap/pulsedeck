Dim fso, baseDir, pyw, appPy, shell
Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")
baseDir = fso.GetParentFolderName(WScript.ScriptFullName)
pyw = baseDir & "\.venv\Scripts\pythonw.exe"
appPy = baseDir & "\app.py"
shell.CurrentDirectory = baseDir
shell.Run """" & pyw & """ """ & appPy & """", 0, False
