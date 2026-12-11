# PBC Gelnhausen: OBS für die Livestreams der Tische einrichten (Windows)
#
# Legt in OBS je Tisch ein Profil „Tisch N“ (YouTube, Auflösung, Encoder) und eine
# Szenensammlung „Tisch N“ (Kamera + Spielstand-Einblendung der PBC-App) an und fragt
# die YouTube-Streamschlüssel ab. Die Schlüssel bleiben nur auf diesem Rechner.
#
# Aufruf (Rechtsklick → „Mit PowerShell ausführen“ oder in PowerShell):
#   powershell -ExecutionPolicy Bypass -File einrichten.ps1
#   powershell -ExecutionPolicy Bypass -File einrichten.ps1 -Tische 2 -Aufloesung 1080 -Encoder x264
#
# Nochmal ausführen ist ungefährlich: die gewählte Kamera bleibt, ein leer gelassener
# Schlüssel bleibt der alte. -SzenenNeu legt die Szenen neu an (Kamera dann neu wählen).

param(
  [ValidateRange(1, 6)][int]$Tische = 3,
  [ValidateSet('720', '1080')][string]$Aufloesung = '720',
  [ValidateSet('auto', 'x264', 'qsv', 'nvenc', 'amd')][string]$Encoder = 'auto',
  [string]$Adresse = 'https://pbc.thor27.de',
  [switch]$SzenenNeu,
  [string]$ObsOrdner = ''   # nur zum Testen: anderer Ort für die OBS-Einstellungen
)
$ErrorActionPreference = 'Stop'
$utf8 = New-Object System.Text.UTF8Encoding($false)   # OBS mag keine BOM
function Schreibe([string]$pfad, [string]$text) {
  New-Item -ItemType Directory -Force -Path (Split-Path $pfad) | Out-Null
  [IO.File]::WriteAllText($pfad, $text, $utf8)
}

Write-Host ''
Write-Host 'PBC Gelnhausen · OBS für die Livestreams einrichten' -ForegroundColor Cyan
Write-Host ''

# --- OBS gefunden? ---
if (-not $ObsOrdner) {
  $exe = Join-Path $env:ProgramFiles 'obs-studio\bin\64bit\obs64.exe'
  if (-not (Test-Path $exe)) {
    Write-Host 'OBS Studio ist nicht installiert. Bitte zuerst von https://obsproject.com installieren,' -ForegroundColor Yellow
    Write-Host 'einmal starten, den Assistenten mit „Nein“ schließen und OBS wieder beenden.' -ForegroundColor Yellow
    Read-Host 'Enter zum Schließen'; exit 1
  }
  if (Get-Process obs64 -ErrorAction SilentlyContinue) {
    Write-Host 'OBS läuft gerade. Bitte alle OBS-Fenster schließen und das Skript neu starten.' -ForegroundColor Yellow
    Read-Host 'Enter zum Schließen'; exit 1
  }
  $ObsOrdner = Join-Path $env:APPDATA 'obs-studio'
}
$basic = Join-Path $ObsOrdner 'basic'

# --- Encoder: Grafikchip des Rechners nutzen, das entlastet den Prozessor ---
if ($Encoder -eq 'auto') {
  $gpu = ''
  try { $gpu = ((Get-CimInstance Win32_VideoController).Name) -join ' ' } catch { }
  if ($gpu -match 'NVIDIA') { $Encoder = 'nvenc' }
  elseif ($gpu -match 'Intel') { $Encoder = 'qsv' }
  elseif ($gpu -match 'AMD|Radeon') { $Encoder = 'amd' }
  else { $Encoder = 'x264' }
  Write-Host "Grafik: $gpu"
}
$encName = @{ x264 = 'Prozessor (x264)'; qsv = 'Intel-Grafik (QuickSync)'; nvenc = 'Nvidia-Grafik (NVENC)'; amd = 'AMD-Grafik' }[$Encoder]
Write-Host "Encoder: $encName · Auflösung: ${Aufloesung}p · Tische: $Tische"
Write-Host ''

if ($Aufloesung -eq '1080') { $w = 1920; $h = 1080; $rate = 5000 } else { $w = 1280; $h = 720; $rate = 3000 }

for ($n = 1; $n -le $Tische; $n++) {
  $name = "Tisch $n"

  # --- Profil: Ausgabe, Video, YouTube ---
  $prof = Join-Path $basic "profiles\Tisch$n"
  $ini = @"
[General]
Name=$name

[Video]
BaseCX=1920
BaseCY=1080
OutputCX=$w
OutputCY=$h
FPSType=0
FPSCommon=30
ScaleType=bicubic

[Output]
Mode=Simple
Reconnect=true
RetryDelay=5
MaxRetries=100

[SimpleOutput]
StreamEncoder=$Encoder
VBitrate=$rate
ABitrate=128
Preset=veryfast
FilePath=$([Environment]::GetFolderPath('MyVideos'))
RecFormat2=mkv
RecQuality=Stream
RecEncoder=$Encoder

[Audio]
SampleRate=48000
ChannelSetup=Stereo
"@
  Schreibe (Join-Path $prof 'basic.ini') $ini

  # --- Streamschlüssel (nur hier auf dem Rechner) ---
  $svcPfad = Join-Path $prof 'service.json'
  $alt = ''
  if (Test-Path $svcPfad) { try { $alt = (Get-Content $svcPfad -Raw | ConvertFrom-Json).settings.key } catch { } }
  $frage = "YouTube-Streamschlüssel für $name"
  if ($alt) { $frage += ' (leer lassen = bisherigen behalten)' }
  if ($env:PBC_TEST) { $key = (@($env:PBC_TEST_KEYS -split ',') + @('', '', '', '', '', ''))[$n - 1] }   # nur zum Testen
  else {
    $sec = Read-Host $frage -AsSecureString
    $key = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec))
  }
  if (-not $key) { $key = $alt }
  $key = $key.Trim()
  $svc = [ordered]@{
    settings = [ordered]@{ service = 'YouTube - RTMPS'; server = 'rtmps://a.rtmps.youtube.com:443/live2'; key = $key; bwtest = $false; use_auth = $false }
    type     = 'rtmp_common'
  }
  Schreibe $svcPfad ($svc | ConvertTo-Json -Depth 5)
  if (-not $key) { Write-Host "  Hinweis: Für $name ist noch kein Schlüssel eingetragen." -ForegroundColor Yellow }

  # --- Szenensammlung: Kamera füllt das Bild, darüber der Spielstand aus der App ---
  $szPfad = Join-Path $basic "scenes\Tisch$n.json"
  if ((Test-Path $szPfad) -and -not $SzenenNeu) { Write-Host "  $name`: Szene besteht schon (Kamera bleibt)."; continue }
  $uScene = [guid]::NewGuid().ToString(); $uCam = [guid]::NewGuid().ToString(); $uOv = [guid]::NewGuid().ToString()
  $item = {
    param($nm, $uuid, $id)
    [ordered]@{
      name = $nm; source_uuid = $uuid; id = $id; visible = $true; locked = ($id -eq 2); rot = 0.0
      pos = [ordered]@{ x = 0.0; y = 0.0 }; scale = [ordered]@{ x = 1.0; y = 1.0 }; align = 5
      bounds_type = 2; bounds_align = 0; bounds = [ordered]@{ x = 1920.0; y = 1080.0 }
      crop_left = 0; crop_top = 0; crop_right = 0; crop_bottom = 0
      scale_filter = 'disable'; blend_method = 'default'; blend_type = 'normal'; private_settings = @{}
    }
  }
  $cam = "Kamera $name"; $ov = "Spielstand $name"
  $coll = [ordered]@{
    name                  = $name
    current_scene         = $name
    current_program_scene = $name
    scene_order           = @(@{ name = $name })
    current_transition    = 'Fade'
    transition_duration   = 300
    transitions           = @()
    quick_transitions     = @()
    groups                = @()
    saved_projectors      = @()
    preview_locked        = $false
    scaling_enabled       = $false
    modules               = @{}
    sources               = @(
      [ordered]@{
        id = 'scene'; versioned_id = 'scene'; name = $name; uuid = $uScene; enabled = $true; muted = $false; volume = 1.0
        settings = [ordered]@{ id_counter = 2; custom_size = $false; items = @((& $item $cam $uCam 1), (& $item $ov $uOv 2)) }
        mixers = 0; flags = 0; sync = 0; balance = 0.5; filters = @(); hotkeys = @{}; private_settings = @{}
      },
      [ordered]@{
        id = 'dshow_input'; versioned_id = 'dshow_input'; name = $cam; uuid = $uCam; enabled = $true; muted = $true; volume = 1.0
        settings = [ordered]@{ video_device_id = ''; res_type = 1; resolution = "${w}x$h"; frame_interval = 333333; video_format = 400; active = $true; deactivate_when_not_showing = $false }
        mixers = 255; flags = 0; sync = 0; balance = 0.5; filters = @(); hotkeys = @{}; private_settings = @{}
      },
      [ordered]@{
        id = 'browser_source'; versioned_id = 'browser_source'; name = $ov; uuid = $uOv; enabled = $true; muted = $true; volume = 1.0
        settings = [ordered]@{ url = "$Adresse/overlay?tisch=$n"; width = 1920; height = 1080; fps = 30; shutdown = $false; restart_when_active = $false; reroute_audio = $false
          css = 'body { background-color: rgba(0, 0, 0, 0); margin: 0px auto; overflow: hidden; }' }
        mixers = 255; flags = 0; sync = 0; balance = 0.5; filters = @(); hotkeys = @{}; private_settings = @{}
      }
    )
  }
  Schreibe $szPfad ($coll | ConvertTo-Json -Depth 12)
  Write-Host "  $name`: Profil und Szene angelegt."
}

Write-Host ''
Write-Host 'Fertig. Jetzt einmal je Tisch die Kamera zuordnen (siehe LIESMICH), danach' -ForegroundColor Green
Write-Host 'startet „Streams-starten.bat“ alle Tische auf einmal.' -ForegroundColor Green
if ($Host.Name -eq 'ConsoleHost' -and -not $env:PBC_TEST) { Read-Host 'Enter zum Schließen' | Out-Null }
