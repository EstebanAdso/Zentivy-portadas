; Instalador de Portadas Zentivy - Inno Setup 6
; Se compila desde el script de build, que define EXEDIR, SRCDIR y OUTDIR.

#define AppName        "Portadas Zentivy"
#define AppVersion     "1.1"
#define AppPublisher   "Zentivy"
#define AppURL         "https://zentivy.com/"
#define AppExe         "Portadas Zentivy.exe"

[Setup]
AppId={{9F3C1A64-7B52-4D18-A0E7-2C6B8F4D5E31}
AppName={#AppName}
AppVersion={#AppVersion}
AppVerName={#AppName} {#AppVersion}
AppPublisher={#AppPublisher}
AppPublisherURL={#AppURL}
AppSupportURL={#AppURL}
AppUpdatesURL={#AppURL}
AppCopyright=Zentivy

DefaultDirName={autopf}\{#AppName}
DefaultGroupName={#AppName}
DisableProgramGroupPage=yes
DisableWelcomePage=no
AllowNoIcons=yes
PrivilegesRequired=lowest
CloseApplications=yes

OutputDir={#OUTDIR}
OutputBaseFilename=Instalar Portadas Zentivy
SetupIconFile={#SRCDIR}\assets\icono.ico
UninstallDisplayIcon={app}\{#AppExe}
UninstallDisplayName={#AppName}

; lzma2/fast comprime en una fraccion del tiempo de lzma2/max
Compression=lzma2/fast
SolidCompression=yes

WizardStyle=modern
WizardSizePercent=110
WizardImageAlphaFormat=none
WizardImageFile={#SRCDIR}\installer\wizard-164.bmp,{#SRCDIR}\installer\wizard-205.bmp,{#SRCDIR}\installer\wizard-246.bmp,{#SRCDIR}\installer\wizard-328.bmp
WizardSmallImageFile={#SRCDIR}\installer\wizard-small-55.bmp,{#SRCDIR}\installer\wizard-small-69.bmp,{#SRCDIR}\installer\wizard-small-83.bmp,{#SRCDIR}\installer\wizard-small-110.bmp

[Languages]
Name: "es"; MessagesFile: "compiler:Languages\Spanish.isl"

[CustomMessages]
es.WelcomeLabel2=Se instalara [name/ver] en tu equipo.%n%nCon esta aplicacion escribes una frase y obtienes la portada vertical 9:16 lista para Reels, TikTok o historias, con el logo de Zentivy y la palabra clave resaltada.%n%nHaz clic en Siguiente para continuar.
es.FinishedLabel=Portadas Zentivy quedo instalado en tu equipo.%n%nBusca el acceso directo en el Escritorio o en el menu Inicio.

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"

[Files]
; carpeta completa que genera PyInstaller en modo --onedir (arranca al instante)
Source: "{#EXEDIR}\*";   DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "{#SRCDIR}\GUIA.txt";     DestDir: "{app}"; Flags: ignoreversion

[Icons]
Name: "{group}\{#AppName}";        Filename: "{app}\{#AppExe}"
Name: "{group}\Guia de uso";       Filename: "{app}\GUIA.txt"
Name: "{autodesktop}\{#AppName}";  Filename: "{app}\{#AppExe}"; Tasks: desktopicon

[Run]
Filename: "{app}\{#AppExe}"; Description: "{cm:LaunchProgram,{#AppName}}"; Flags: nowait postinstall skipifsilent
