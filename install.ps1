$ErrorActionPreference = 'Stop'
$BaseDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $BaseDir

Write-Host ""
Write-Host "=============================================" -ForegroundColor DarkYellow
Write-Host "          PULSEDECK - INSTALADOR             " -ForegroundColor Yellow
Write-Host "   Painel de Controle + Monitor via USB      " -ForegroundColor Gray
Write-Host "=============================================" -ForegroundColor DarkYellow
Write-Host ""

# 1. Localizar Python 3.10+
$PyCmd = $null
foreach ($cand in @('py', 'python', 'python3')) {
    try {
        if ($cand -eq 'py') {
            $ver = & py -3 --version 2>$null
            if ($LASTEXITCODE -eq 0 -and $ver -match 'Python 3\.(\d+)') {
                if ([int]$Matches[1] -ge 10) { $PyCmd = @('py', '-3'); break }
            }
        } else {
            $ver = & $cand --version 2>$null
            if ($LASTEXITCODE -eq 0 -and $ver -match 'Python 3\.(\d+)') {
                if ([int]$Matches[1] -ge 10) { $PyCmd = @($cand); break }
            }
        }
    } catch {}
}

if (-not $PyCmd) {
    Write-Host "[ERRO] Python 3.10 ou superior nao encontrado." -ForegroundColor Red
    Write-Host "Instale o Python em https://www.python.org/downloads/ (marque 'Add Python to PATH') ou rode:" -ForegroundColor Yellow
    Write-Host "  winget install Python.Python.3.12" -ForegroundColor Cyan
    exit 1
}
Write-Host "[1/5] Python encontrado: $($PyCmd -join ' ')" -ForegroundColor Green

# 2. Criar ambiente virtual e instalar dependencias
$VenvDir = Join-Path $BaseDir '.venv'
$VenvPy  = Join-Path $VenvDir 'Scripts\python.exe'
$VenvPip = Join-Path $VenvDir 'Scripts\pip.exe'

if (-not (Test-Path $VenvPy)) {
    Write-Host "[2/5] Criando ambiente virtual isolado (.venv)..." -ForegroundColor Cyan
    if ($PyCmd.Count -eq 2) { & $PyCmd[0] $PyCmd[1] -m venv $VenvDir }
    else { & $PyCmd[0] -m venv $VenvDir }
} else {
    Write-Host "[2/5] Ambiente virtual (.venv) ja existe." -ForegroundColor Green
}

Write-Host "      Instalando dependencias (psutil, pystray, pillow, winrt)..." -ForegroundColor Gray
& $VenvPip install --quiet --upgrade pip
& $VenvPip install --quiet -r (Join-Path $BaseDir 'requirements.txt')
Write-Host "      Dependencias instaladas!" -ForegroundColor Green

# 3. Baixar Google Android Platform Tools (ADB oficial) se ainda nao existir
$AdbDir = Join-Path $BaseDir 'platform-tools'
$AdbExe = Join-Path $AdbDir 'adb.exe'
if (-not (Test-Path $AdbExe)) {
    Write-Host "[3/5] Baixando ADB oficial do Google (Android Platform Tools)..." -ForegroundColor Cyan
    $ZipPath = Join-Path $env:TEMP 'pulsedeck-platform-tools.zip'
    $TmpDir  = Join-Path $env:TEMP 'pulsedeck-platform-tools-ext'
    if (Test-Path $TmpDir) { Remove-Item -Recurse -Force $TmpDir }
    Invoke-WebRequest -Uri 'https://dl.google.com/android/repository/platform-tools-latest-windows.zip' -OutFile $ZipPath -UseBasicParsing
    Expand-Archive -Path $ZipPath -DestinationPath $TmpDir -Force
    New-Item -ItemType Directory -Force -Path $AdbDir | Out-Null
    foreach ($f in @('adb.exe', 'AdbWinApi.dll', 'AdbWinUsbApi.dll')) {
        $src = Join-Path $TmpDir "platform-tools\$f"
        if (Test-Path $src) { Copy-Item $src (Join-Path $AdbDir $f) -Force }
    }
    Remove-Item -Force $ZipPath -ErrorAction SilentlyContinue
    Remove-Item -Recurse -Force $TmpDir -ErrorAction SilentlyContinue
    Write-Host "      ADB oficial instalado em platform-tools\!" -ForegroundColor Green
} else {
    Write-Host "[3/5] ADB ja instalado." -ForegroundColor Green
}

# 4. Gerar icone local (.ico) e criar atalhos na Area de Trabalho e Menu Iniciar
Write-Host "[4/5] Criando icone e atalhos do PulseDeck Studio..." -ForegroundColor Cyan
$IcoPath = Join-Path $BaseDir 'pulsedeck.ico'
$GenIcoCode = @"
from PIL import Image, ImageDraw
img = Image.new('RGBA', (256, 256), (11, 14, 21, 255))
d = ImageDraw.Draw(img)
d.rounded_rectangle([12, 12, 244, 244], radius=54, fill=(18, 21, 31, 255), outline=(255, 122, 26, 255), width=10)
d.rounded_rectangle([46, 46, 120, 120], radius=18, fill=(255, 122, 26, 255))
d.rounded_rectangle([136, 46, 210, 98], radius=14, fill=(10, 132, 255, 255))
d.rounded_rectangle([136, 114, 210, 210], radius=18, fill=(48, 209, 88, 255))
d.rounded_rectangle([46, 136, 120, 210], radius=18, fill=(155, 109, 255, 255))
img.save(r'$IcoPath', format='ICO', sizes=[(256,256),(64,64),(48,48),(32,32),(16,16)])
"@
& $VenvPy -c $GenIcoCode

$WshShell = New-Object -ComObject WScript.Shell
$DesktopDir = [Environment]::GetFolderPath('Desktop')
$StartMenuDir = Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs'

foreach ($dest in @($DesktopDir, $StartMenuDir)) {
    if (Test-Path $dest) {
        $lnk = $WshShell.CreateShortcut((Join-Path $dest 'PulseDeck Studio.lnk'))
        $lnk.TargetPath = 'wscript.exe'
        $lnk.Arguments = "`"$(Join-Path $BaseDir 'studio.vbs')`""
        $lnk.WorkingDirectory = $BaseDir
        $lnk.IconLocation = $IcoPath
        $lnk.Description = 'PulseDeck Studio - Editor visual do seu painel no celular'
        $lnk.Save()
    }
}
Write-Host "      Atalho 'PulseDeck Studio' criado na Area de Trabalho e Menu Iniciar!" -ForegroundColor Green

# 5. Perguntar se deseja iniciar com o Windows
Write-Host ""
$ans = Read-Host "[5/5] Deseja iniciar o PulseDeck automaticamente com o Windows? (S/N) [S]"
if ([string]::IsNullOrWhiteSpace($ans) -or $ans -match '^[sSyY]') {
    $RunKey = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run'
    $Val = "wscript.exe `"$(Join-Path $BaseDir 'start.vbs')`""
    Set-ItemProperty -Path $RunKey -Name 'PulseDeck' -Value $Val
    Write-Host "      Inicializacao automatica ativada!" -ForegroundColor Green
} else {
    Write-Host "      Inicializacao automatica pulada (voce pode abrir quando quiser pelo atalho)." -ForegroundColor Gray
}

Write-Host ""
Write-Host "=============================================" -ForegroundColor Green
Write-Host "   INSTALACAO CONCLUIDA! ABRINDO O STUDIO... " -ForegroundColor Green
Write-Host "=============================================" -ForegroundColor Green
Write-Host "Dica: Na primeira abertura, um tour visual guiara voce passo a passo!" -ForegroundColor Cyan
Write-Host ""

Start-Process -FilePath 'wscript.exe' -ArgumentList "`"$(Join-Path $BaseDir 'studio.vbs')`"" -WorkingDirectory $BaseDir
