# Preparador grafico de Portadas Zentivy.
# Compila la app y el instalador mostrando una ventana con progreso,
# sin ninguna consola a la vista. Al terminar abre el instalador.

Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[System.Windows.Forms.Application]::EnableVisualStyles()

# El script sirve para las dos estructuras del proyecto:
#   distribucion:   <raiz>\_archivos\preparar.ps1   (codigo en _archivos)
#   repositorio:    <raiz>\installer\preparar.ps1   (codigo en la raiz)
$archivos = $PSScriptRoot
if (-not (Test-Path (Join-Path $archivos "app.py"))) {
    $arriba = Split-Path -Parent $PSScriptRoot
    if (Test-Path (Join-Path $arriba "app.py")) { $archivos = $arriba }
}
$raiz = $archivos
if ((Split-Path -Leaf $archivos) -ieq "_archivos") { $raiz = Split-Path -Parent $archivos }
$relCodigo = ""
if ($archivos -ne $raiz) { $relCodigo = Split-Path -Leaf $archivos }

# donde queda "Instalar Portadas Zentivy.exe": junto al .bat en la copia de
# distribucion, y en dist\ cuando se trabaja sobre el repositorio.
$salida = $raiz
if (-not $relCodigo) {
    $salida = Join-Path $raiz "dist"
    New-Item -ItemType Directory -Path $salida -Force | Out-Null
}
$assets   = Join-Path $archivos "assets"
$work     = Join-Path $env:TEMP "zentivy-portadas-build"
$log      = Join-Path $env:TEMP "zentivy-portadas.log"
$logErr   = Join-Path $env:TEMP "zentivy-portadas-error.log"
"" | Set-Content -Path $log -Encoding UTF8

# ------------------------------------------------------------ ventana
$MORADO  = [System.Drawing.ColorTranslator]::FromHtml("#8A1AD8")
$FONDO   = [System.Drawing.ColorTranslator]::FromHtml("#17111F")
$TARJETA = [System.Drawing.ColorTranslator]::FromHtml("#211830")
$TEXTO   = [System.Drawing.ColorTranslator]::FromHtml("#EDE6F5")
$SUAVE   = [System.Drawing.ColorTranslator]::FromHtml("#9C8AB4")

$f = New-Object System.Windows.Forms.Form
$f.Text = "Portadas Zentivy"
$f.Size = New-Object System.Drawing.Size(560, 290)
$f.StartPosition = "CenterScreen"
$f.FormBorderStyle = "FixedDialog"
$f.MaximizeBox = $false
$f.MinimizeBox = $false
$f.BackColor = $FONDO
$f.ForeColor = $TEXTO
$ico = Join-Path $assets "icono.ico"
if (Test-Path $ico) { $f.Icon = New-Object System.Drawing.Icon($ico) }

$img = New-Object System.Windows.Forms.PictureBox
$img.Size = New-Object System.Drawing.Size(58, 58)
$img.Location = New-Object System.Drawing.Point(34, 34)
$img.SizeMode = "Zoom"
$pngIco = Join-Path $assets "icono.png"
if (Test-Path $pngIco) { $img.Image = [System.Drawing.Image]::FromFile($pngIco) }
$f.Controls.Add($img)

$titulo = New-Object System.Windows.Forms.Label
$titulo.Text = "Preparando Portadas Zentivy"
$titulo.Font = New-Object System.Drawing.Font("Segoe UI", 15, [System.Drawing.FontStyle]::Bold)
$titulo.ForeColor = [System.Drawing.Color]::White
$titulo.Location = New-Object System.Drawing.Point(110, 38)
$titulo.Size = New-Object System.Drawing.Size(410, 30)
$f.Controls.Add($titulo)

$sub = New-Object System.Windows.Forms.Label
$sub.Text = "Esto tarda entre 1 y 3 minutos. Solo se hace una vez."
$sub.Font = New-Object System.Drawing.Font("Segoe UI", 9)
$sub.ForeColor = $SUAVE
$sub.Location = New-Object System.Drawing.Point(112, 68)
$sub.Size = New-Object System.Drawing.Size(410, 22)
$f.Controls.Add($sub)

$estado = New-Object System.Windows.Forms.Label
$estado.Text = "Iniciando..."
$estado.Font = New-Object System.Drawing.Font("Segoe UI", 10)
$estado.ForeColor = $TEXTO
$estado.Location = New-Object System.Drawing.Point(36, 132)
$estado.Size = New-Object System.Drawing.Size(480, 24)
$f.Controls.Add($estado)

# barra de progreso con el morado de la marca
$pista = New-Object System.Windows.Forms.Panel
$pista.BackColor = $TARJETA
$pista.Location = New-Object System.Drawing.Point(36, 162)
$pista.Size = New-Object System.Drawing.Size(482, 10)
$f.Controls.Add($pista)

$relleno = New-Object System.Windows.Forms.Panel
$relleno.BackColor = $MORADO
$relleno.Location = New-Object System.Drawing.Point(0, 0)
$relleno.Size = New-Object System.Drawing.Size(0, 10)
$pista.Controls.Add($relleno)

$pie = New-Object System.Windows.Forms.Label
$pie.Text = "Puedes seguir usando el equipo mientras termina."
$pie.Font = New-Object System.Drawing.Font("Segoe UI", 8.5)
$pie.ForeColor = $SUAVE
$pie.Location = New-Object System.Drawing.Point(36, 196)
$pie.Size = New-Object System.Drawing.Size(480, 40)
$f.Controls.Add($pie)

$f.Show()
$f.Refresh()

function Refrescar { [System.Windows.Forms.Application]::DoEvents() }

function Estado($texto) {
    $estado.Text = $texto
    Refrescar
}

function Barra($pct) {
    $p = [Math]::Max(0, [Math]::Min(100, $pct))
    $relleno.Width = [int]($pista.Width * $p / 100)
    Refrescar
}

function Terminar($titulo2, $mensaje, $icono, $codigo = 1) {
    $f.Hide()
    [System.Windows.Forms.MessageBox]::Show($mensaje, $titulo2, "OK", $icono) | Out-Null
    $f.Close()
    exit $codigo
}

function Fallo($mensaje) {
    $detalle = ""
    if (Test-Path $log) {
        $lineas = Get-Content $log -ErrorAction SilentlyContinue |
                  Where-Object { $_ -notmatch "Ignoring invalid distribution" -and $_.Trim() } |
                  Select-Object -Last 12
        if ($lineas) { $detalle = ($lineas -join "`r`n") }
    }
    $texto = "$mensaje`r`n`r`nDetalle:`r`n$detalle`r`n`r`nEl registro completo esta en:`r`n$log"
    Terminar "Portadas Zentivy" $texto "Error"
}

# ------------------------------------------------------------ utilidades
function Correr($exe, $argumentos, $carpeta, $desde, $hasta, $segundos) {
    # Se usa System.Diagnostics.Process en vez de Start-Process -PassThru
    # porque este ultimo no siempre entrega ExitCode si no se usa -Wait,
    # y -Wait congelaria la ventana. Las salidas se leen en modo asincrono
    # para que los buffers no se llenen y el proceso no se quede colgado.
    $psi = New-Object System.Diagnostics.ProcessStartInfo
    $psi.FileName = $exe
    $psi.Arguments = $argumentos
    $psi.WorkingDirectory = $carpeta
    $psi.UseShellExecute = $false
    $psi.CreateNoWindow = $true
    $psi.RedirectStandardOutput = $true
    $psi.RedirectStandardError = $true

    try {
        $p = [System.Diagnostics.Process]::Start($psi)
    } catch {
        Add-Content -Path $log -Value ("No se pudo ejecutar: $exe $argumentos`r`n" + $_.Exception.Message)
        return 1001
    }

    $stdout = $p.StandardOutput.ReadToEndAsync()
    $stderr = $p.StandardError.ReadToEndAsync()
    $t0 = Get-Date
    while (-not $p.HasExited) {
        $avance = [Math]::Min(0.97, ((Get-Date) - $t0).TotalSeconds / $segundos)
        Barra ($desde + ($hasta - $desde) * $avance)
        Refrescar
        Start-Sleep -Milliseconds 120
    }
    $p.WaitForExit()
    Barra $hasta

    Add-Content -Path $log -Value ("`r`n===== $exe $argumentos =====")
    if ($stdout.Result) { Add-Content -Path $log -Value $stdout.Result }
    if ($stderr.Result) { Add-Content -Path $log -Value $stderr.Result }
    $codigo = $p.ExitCode
    if ($null -eq $codigo) { $codigo = 0 }
    return $codigo
}

function PythonSirve($ruta) {
    if (-not $ruta) { return $false }
    # Windows trae un "python.exe" falso en WindowsApps que solo abre la
    # Microsoft Store; hay que descartarlo aunque Get-Command lo encuentre.
    if ($ruta -like "*\WindowsApps\*") { return $false }
    try {
        $psi = New-Object System.Diagnostics.ProcessStartInfo
        $psi.FileName = $ruta
        $psi.Arguments = "--version"
        $psi.UseShellExecute = $false
        $psi.CreateNoWindow = $true
        $psi.RedirectStandardOutput = $true
        $psi.RedirectStandardError = $true
        $p = [System.Diagnostics.Process]::Start($psi)
        $texto = $p.StandardOutput.ReadToEnd() + $p.StandardError.ReadToEnd()
        $p.WaitForExit()
        return (($p.ExitCode -eq 0) -and ($texto -match "Python 3"))
    } catch {
        return $false
    }
}

function Descargar($url, $destino) {
    try {
        $wc = New-Object System.Net.WebClient
        $wc.Headers.Add("User-Agent", "Mozilla/5.0")
        $tarea = $wc.DownloadFileTaskAsync($url, $destino)
        while (-not $tarea.IsCompleted) { Refrescar; Start-Sleep -Milliseconds 150 }
        if ($tarea.IsFaulted) { return $false }
        return (Test-Path $destino)
    } catch {
        Add-Content -Path $log -Value ("No se pudo descargar $url`r`n" + $_.Exception.Message)
        return $false
    }
}


function BuscarPython {
    $candidatos = @()
    foreach ($c in @("py", "python")) {
        $cmd = Get-Command $c -ErrorAction SilentlyContinue
        if ($cmd) { $candidatos += $cmd.Source }
    }
    $patrones = @("$env:LOCALAPPDATA\Programs\Python\Python3*\python.exe",
                  "$env:ProgramFiles\Python3*\python.exe",
                  "C:\Python3*\python.exe")
    if (${env:ProgramFiles(x86)}) {
        $patrones += (Join-Path ${env:ProgramFiles(x86)} "Python3*\python.exe")
    }
    foreach ($pat in $patrones) {
        Get-ChildItem $pat -ErrorAction SilentlyContinue |
            Sort-Object FullName -Descending |
            ForEach-Object { $candidatos += $_.FullName }
    }
    foreach ($c in $candidatos) {
        if (PythonSirve $c) { return $c }
    }
    return $null
}

function BuscarIscc {
    $bases = @(${env:ProgramFiles(x86)}, $env:ProgramFiles,
               (Join-Path $env:LOCALAPPDATA "Programs")) | Where-Object { $_ }
    foreach ($b in $bases) {
        $r = Join-Path $b "Inno Setup 6\ISCC.exe"
        if (Test-Path $r) { return $r }
    }
    return $null
}

# ------------------------------------------------------------ 1. Python
Estado "Buscando Python..."
Barra 4
$py = BuscarPython

if (-not $py) {
    $r = [System.Windows.Forms.MessageBox]::Show(
        "Para armar la aplicacion falta instalar Python en este equipo." +
        "`r`n`r`nLo descargo e instalo por ti? Son unos 30 MB y tarda un par" +
        " de minutos; puede que Windows te pida permiso, acepta." +
        "`r`n`r`n(Si lo que quieres es solo instalar Portadas Zentivy aqui, es" +
        " mas facil usar el archivo ""Instalar Portadas Zentivy.exe"", que no" +
        " necesita nada de esto.)",
        "Portadas Zentivy", "YesNo", "Question")
    if ($r -ne "Yes") { $f.Close(); exit 0 }

    # 1) winget, que viene en Windows 10 (1809+) y Windows 11
    $winget = Get-Command winget -ErrorAction SilentlyContinue
    if ($winget) {
        Estado "Instalando Python con winget..."
        Correr $winget.Source ("install -e --id Python.Python.3.12 " +
            "--accept-source-agreements --accept-package-agreements") $raiz 4 16 120 | Out-Null
        $py = BuscarPython
    }

    # 2) si no hay winget o no funciono, se baja el instalador de python.org
    if (-not $py) {
        $arquitectura = "amd64"
        if (-not [Environment]::Is64BitOperatingSystem) { $arquitectura = "win32" }
        foreach ($v in @("3.12.10", "3.12.8", "3.12.6", "3.11.9")) {
            $url = "https://www.python.org/ftp/python/$v/python-$v-$arquitectura.exe"
            $exePy = Join-Path $env:TEMP "python-$v-$arquitectura.exe"
            Estado "Descargando Python $v..."
            if (Descargar $url $exePy) {
                Estado "Instalando Python $v..."
                Correr $exePy ("/quiet InstallAllUsers=0 PrependPath=1 " +
                    "Include_launcher=1 Include_test=0 Include_doc=0") $env:TEMP 8 16 150 | Out-Null
                Remove-Item $exePy -Force -ErrorAction SilentlyContinue
                $py = BuscarPython
                if ($py) { break }
            }
        }
    }
}

if (-not $py) {
    Start-Process "https://www.python.org/downloads/windows/"
    Terminar "Portadas Zentivy" ("No se pudo instalar Python automaticamente." +
        "`r`n`r`nSi solo quieres instalar la aplicacion en este equipo, usa el" +
        " archivo ""Instalar Portadas Zentivy.exe"" (pidelo a quien te paso" +
        " esta carpeta): ese no necesita Python." +
        "`r`n`r`nTe abri la pagina de descarga de Python por si prefieres" +
        " instalarlo a mano, marcando la casilla ""Add python.exe to PATH"".") "Warning"
}

$pyArgs = ""
if ([System.IO.Path]::GetFileName($py) -ieq "py.exe") { $pyArgs = "-3 " }

# ------------------------------------------------------------ 2. componentes
Estado "Revisando componentes..."
$req = Join-Path $archivos "requirements.txt"
Correr $py ($pyArgs + "-m pip install -q -r ""$req"" pyinstaller") $archivos 20 38 45 | Out-Null

# pip puede devolver un codigo distinto de cero por avisos que no importan
# (por ejemplo metadatos "~ip" de una instalacion interrumpida), asi que lo
# que se comprueba es que las librerias se puedan importar de verdad.
Estado "Verificando componentes..."
$ok = Correr $py ($pyArgs + "-c ""import PySide6.QtWidgets, PIL, PyInstaller""") $archivos 38 42 10
if ($ok -ne 0) {
    Fallo ("Faltan componentes y no se pudieron instalar." +
           "`r`n`r`nRevisa tu conexion a internet y vuelve a intentarlo.")
}

# ------------------------------------------------------------ 3. copia local
# PyInstaller falla si el proyecto y la carpeta temporal estan en unidades
# distintas, asi que se trabaja siempre sobre una copia local.
Estado "Preparando los archivos..."
if (Test-Path $work) { Remove-Item $work -Recurse -Force -ErrorAction SilentlyContinue }
New-Item -ItemType Directory -Path (Join-Path $work "src") -Force | Out-Null
$code = Correr "robocopy" ("""$raiz"" ""$work\src"" /E /NFL /NDL /NJH /NJS /NP " +
    "/XD __pycache__ dist build .git .venv venv ""$raiz\Portadas Zentivy (app)"" " +
    "/XF *.exe *.dll *.pyd") $raiz 42 48 8
if ($code -ge 8) { Fallo "No se pudieron copiar los archivos a la carpeta temporal." }

# ------------------------------------------------------------ 4. programa
Estado "Creando el programa..."
$src = Join-Path $work "src"
if ($relCodigo) { $src = Join-Path $src $relCodigo }
$argsPy = $pyArgs + "-m PyInstaller --noconfirm --onedir --windowed --noupx " +
    "--name ""Portadas Zentivy"" " +
    "--icon ""$src\assets\icono.ico"" " +
    "--add-data ""$src\fonts;fonts"" " +
    "--add-data ""$src\assets;assets"" " +
    "--exclude-module tkinter --exclude-module unittest --exclude-module pydoc " +
    "--exclude-module PySide6.QtQml --exclude-module PySide6.QtQuick " +
    "--exclude-module PySide6.QtQuickWidgets --exclude-module PySide6.QtMultimedia " +
    "--exclude-module PySide6.QtWebEngineCore --exclude-module PySide6.QtSql " +
    "--exclude-module PySide6.QtTest --exclude-module PySide6.QtDesigner " +
    "--exclude-module PySide6.QtHelp --exclude-module PySide6.QtCharts " +
    "--workpath ""$work\build"" --distpath ""$work\dist"" --specpath ""$src"" " +
    """$src\app.py"""
Correr $py $argsPy $src 48 80 55 | Out-Null
$exeApp = Join-Path $work "dist\Portadas Zentivy\Portadas Zentivy.exe"
if (-not (Test-Path $exeApp)) { Fallo "No se pudo crear el programa." }

# ------------------------------------------------------------ 5. Inno Setup
Estado "Preparando el instalador..."
Barra 82
$iscc = BuscarIscc
if (-not $iscc) {
    $winget = Get-Command winget -ErrorAction SilentlyContinue
    if ($winget) {
        Estado "Instalando Inno Setup (solo la primera vez)..."
        Correr $winget.Source ("install -e --id JRSoftware.InnoSetup " +
            "--accept-source-agreements --accept-package-agreements") $raiz 82 86 90 | Out-Null
        $iscc = BuscarIscc
    }
    if (-not $iscc) {
        # sin winget: se baja el instalador oficial de jrsoftware.org
        $exeIs = Join-Path $env:TEMP "innosetup6.exe"
        Estado "Descargando Inno Setup..."
        if (Descargar "https://jrsoftware.org/download.php/is.exe" $exeIs) {
            Estado "Instalando Inno Setup..."
            Correr $exeIs "/VERYSILENT /SUPPRESSMSGBOXES /NORESTART /SP-" $env:TEMP 84 88 120 | Out-Null
            Remove-Item $exeIs -Force -ErrorAction SilentlyContinue
            $iscc = BuscarIscc
        }
    }
}

if (-not $iscc) {
    # sin Inno Setup: se deja la app en una carpeta y un acceso directo
    Estado "Copiando la aplicacion..."
    $destino = Join-Path $raiz "Portadas Zentivy (app)"
    Correr "robocopy" ("""$work\dist\Portadas Zentivy"" ""$destino"" /E /NFL /NDL /NJH /NJS /NP") $raiz 88 98 12 | Out-Null
    $sh = New-Object -ComObject WScript.Shell
    $lnk = $sh.CreateShortcut((Join-Path ([Environment]::GetFolderPath("Desktop")) "Portadas Zentivy.lnk"))
    $lnk.TargetPath = (Join-Path $destino "Portadas Zentivy.exe")
    $lnk.WorkingDirectory = $destino
    $lnk.Save()
    Barra 100
    Remove-Item $work -Recurse -Force -ErrorAction SilentlyContinue
    Terminar "Portadas Zentivy" ("No se pudo instalar Inno Setup, asi que no hay instalador," +
        " pero la aplicacion quedo lista.`r`n`r`nTienes un acceso directo en el Escritorio.") "Information" 0
}

# ------------------------------------------------------------ 6. instalador
# Se genera el instalador con asistente para poder compartirlo, pero la
# instalacion en este equipo se hace directamente (mas abajo): asi no
# depende de que el antivirus deje al instalador extraerse en %TEMP%,
# que es la causa del clasico "Error 5: Acceso denegado".
Estado "Empaquetando el instalador para compartir..."
$instalador = Join-Path $salida "Instalar Portadas Zentivy.exe"
if ($iscc) {
    $iss = Join-Path $src "instalador\portadas.iss"
    if (-not (Test-Path $iss)) { $iss = Join-Path $src "installer\portadas.iss" }
    $argsIscc = "/Q ""/DEXEDIR=$work\dist\Portadas Zentivy"" ""/DSRCDIR=$src"" ""/DOUTDIR=$salida"" ""$iss"""
    Correr $iscc $argsIscc $src 88 92 25 | Out-Null
}

# ------------------------------------------------------------ 7. instalacion
Estado "Instalando en tu equipo..."
$destino = Join-Path $env:LOCALAPPDATA "Programs\Portadas Zentivy"

# si la app estaba abierta, se cierra para poder reemplazarla
Get-Process -Name "Portadas Zentivy" -ErrorAction SilentlyContinue |
    Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Milliseconds 400

$code = Correr "robocopy" ("""$work\dist\Portadas Zentivy"" ""$destino"" " +
    "/E /PURGE /NFL /NDL /NJH /NJS /NP") $raiz 92 97 15
if ($code -ge 8) { Fallo "No se pudo copiar la aplicacion a $destino." }

$exeFinal = Join-Path $destino "Portadas Zentivy.exe"
if (-not (Test-Path $exeFinal)) { Fallo "La aplicacion no quedo instalada correctamente." }

# guia de uso junto a la app
foreach ($n in @("LEEME.txt", "GUIA.txt")) {
    $guia = Join-Path $raiz $n
    if (Test-Path $guia) {
        Copy-Item $guia (Join-Path $destino "Guia de uso.txt") -Force -ErrorAction SilentlyContinue
        break
    }
}

# desinstalador
$psDesinst = Join-Path $PSScriptRoot "desinstalar.ps1"
if (Test-Path $psDesinst) { Copy-Item $psDesinst $destino -Force -ErrorAction SilentlyContinue }

# accesos directos: Escritorio y menu Inicio
$sh = New-Object -ComObject WScript.Shell
foreach ($carpeta in @([Environment]::GetFolderPath("Desktop"),
                       (Join-Path $env:APPDATA "Microsoft\Windows\Start Menu\Programs"))) {
    try {
        $lnk = $sh.CreateShortcut((Join-Path $carpeta "Portadas Zentivy.lnk"))
        $lnk.TargetPath = $exeFinal
        $lnk.WorkingDirectory = $destino
        $lnk.Description = "Generador de portadas 9:16 de Zentivy"
        $lnk.Save()
    } catch { }
}

# entrada en "Agregar o quitar programas"
try {
    $clave = "HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\PortadasZentivy"
    if (-not (Test-Path $clave)) { New-Item -Path $clave -Force | Out-Null }
    $tam = 0
    Get-ChildItem $destino -Recurse -File -ErrorAction SilentlyContinue |
        ForEach-Object { $tam += $_.Length }
    $desinst = "powershell -NoProfile -ExecutionPolicy Bypass -File """ +
               (Join-Path $destino "desinstalar.ps1") + """"
    New-ItemProperty $clave -Name "DisplayName"     -Value "Portadas Zentivy" -Force | Out-Null
    New-ItemProperty $clave -Name "DisplayVersion"  -Value "1.1" -Force | Out-Null
    New-ItemProperty $clave -Name "Publisher"       -Value "Zentivy" -Force | Out-Null
    New-ItemProperty $clave -Name "DisplayIcon"     -Value $exeFinal -Force | Out-Null
    New-ItemProperty $clave -Name "InstallLocation" -Value $destino -Force | Out-Null
    New-ItemProperty $clave -Name "UninstallString" -Value $desinst -Force | Out-Null
    New-ItemProperty $clave -Name "NoModify"        -Value 1 -PropertyType DWord -Force | Out-Null
    New-ItemProperty $clave -Name "NoRepair"        -Value 1 -PropertyType DWord -Force | Out-Null
    New-ItemProperty $clave -Name "EstimatedSize"   -Value ([int]($tam / 1024)) -PropertyType DWord -Force | Out-Null
} catch { }

Barra 100
Estado "Listo."
Start-Sleep -Milliseconds 500
Remove-Item $work -Recurse -Force -ErrorAction SilentlyContinue

$extra = ""
if (Test-Path $instalador) {
    $extra = "`r`n`r`nTambien quedo el instalador para llevar la app a otro PC:" +
             "`r`n$instalador"
}
$f.Hide()
$r = [System.Windows.Forms.MessageBox]::Show(
    "Portadas Zentivy quedo instalado." +
    "`r`n`r`nTienes el acceso directo en el Escritorio y en el menu Inicio," +
    " y aparece en Agregar o quitar programas." + $extra +
    "`r`n`r`nAbrirlo ahora?",
    "Portadas Zentivy", "YesNo", "Information")
if ($r -eq "Yes") { Start-Process $exeFinal }
$f.Close()
exit 0
