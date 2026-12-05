# Desinstalador de Portadas Zentivy.
# Se copia a la carpeta temporal y se relanza desde ahi, para poder borrar
# la carpeta de instalacion sin estar ejecutandose dentro de ella.

Add-Type -AssemblyName System.Windows.Forms

$destino = Join-Path $env:LOCALAPPDATA "Programs\Portadas Zentivy"

if ($PSScriptRoot -ne $env:TEMP) {
    $copia = Join-Path $env:TEMP "zentivy-desinstalar.ps1"
    Copy-Item $PSCommandPath $copia -Force
    Start-Process "powershell" -ArgumentList (
        "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File ""$copia""") | Out-Null
    exit 0
}

$r = [System.Windows.Forms.MessageBox]::Show(
    "Quieres desinstalar Portadas Zentivy?", "Portadas Zentivy", "YesNo", "Question")
if ($r -ne "Yes") { exit 0 }

Set-Location $env:TEMP

Get-Process -Name "Portadas Zentivy" -ErrorAction SilentlyContinue |
    Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Milliseconds 600

foreach ($carpeta in @([Environment]::GetFolderPath("Desktop"),
                       (Join-Path $env:APPDATA "Microsoft\Windows\Start Menu\Programs"))) {
    $lnk = Join-Path $carpeta "Portadas Zentivy.lnk"
    if (Test-Path $lnk) { Remove-Item $lnk -Force -ErrorAction SilentlyContinue }
}

$clave = "HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\PortadasZentivy"
if (Test-Path $clave) { Remove-Item $clave -Recurse -Force -ErrorAction SilentlyContinue }

# los ajustes guardados del usuario
$conf = Join-Path $env:APPDATA "ZentivyPortadas"

for ($i = 0; $i -lt 5; $i++) {
    if (-not (Test-Path $destino)) { break }
    Remove-Item $destino -Recurse -Force -ErrorAction SilentlyContinue
    Start-Sleep -Milliseconds 500
}

if (Test-Path $destino) {
    [System.Windows.Forms.MessageBox]::Show(
        "No se pudo borrar la carpeta:`r`n$destino`r`n`\nCierra la aplicacion y vuelve a intentarlo.",
        "Portadas Zentivy", "OK", "Warning") | Out-Null
    exit 1
}

$r2 = [System.Windows.Forms.MessageBox]::Show(
    "Portadas Zentivy se desinstalo.`r`n`r`nQuieres borrar tambien tus ajustes guardados?",
    "Portadas Zentivy", "YesNo", "Question")
if ($r2 -eq "Yes" -and (Test-Path $conf)) {
    Remove-Item $conf -Recurse -Force -ErrorAction SilentlyContinue
}
exit 0
