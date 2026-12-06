# Regenerates Android launcher icons + splash from assets/images/jw-logo.png.
# The android/ folder was prebuilt by `expo prebuild`, so app.json icon changes
# never reach res/mipmap-*. This script rewrites those resources directly.
#
#   powershell -ExecutionPolicy Bypass -File scripts\make-android-icons.ps1
#
# Run this after `npx expo prebuild` (which restores the template icons) and
# before `scripts\build-apk.ps1`.
Add-Type -AssemblyName System.Drawing

$root = Split-Path $PSScriptRoot -Parent
$res = Join-Path $root 'android\app\src\main\res'
$logoPath = Join-Path $root 'assets\images\jw-logo.png'
$logo = [System.Drawing.Image]::FromFile($logoPath)

$forest = [System.Drawing.ColorTranslator]::FromHtml('#1B4332')
$densities = [ordered]@{ 'mdpi' = 1.0; 'hdpi' = 1.5; 'xhdpi' = 2.0; 'xxhdpi' = 3.0; 'xxxhdpi' = 4.0 }

function New-Graphics([int]$size) {
  $bmp = New-Object System.Drawing.Bitmap($size, $size)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  return @{ Bitmap = $bmp; Graphics = $g }
}

function Save-Png($canvas, [string]$path) {
  $canvas.Graphics.Dispose()
  $canvas.Bitmap.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
  $canvas.Bitmap.Dispose()
  Write-Host "  wrote $path"
}

function Draw-Legacy([int]$size, [string]$path, [bool]$round) {
  $c = New-Graphics $size
  $c.Graphics.Clear([System.Drawing.Color]::Transparent)

  if ($round) {
    $path2 = New-Object System.Drawing.Drawing2D.GraphicsPath
    $path2.AddEllipse(0, 0, $size, $size)
    $c.Graphics.SetClip($path2)
  }

  $c.Graphics.Clear($forest)
  $inner = [int]($size * 0.94)
  $offset = [int](($size - $inner) / 2)
  $c.Graphics.DrawImage($logo, $offset, $offset, $inner, $inner)
  Save-Png $c $path
}

foreach ($density in $densities.Keys) {
  $scale = $densities[$density]
  $dir = Join-Path $res "mipmap-$density"
  if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Path $dir | Out-Null }

  $legacy = [int](48 * $scale)
  Draw-Legacy $legacy (Join-Path $dir 'ic_launcher.png') $false
  Draw-Legacy $legacy (Join-Path $dir 'ic_launcher_round.png') $true

  # Adaptive icon layers (108dp canvas, 66dp safe zone)
  $adaptive = [int](108 * $scale)
  $fg = New-Graphics $adaptive
  $fg.Graphics.Clear([System.Drawing.Color]::Transparent)
  $inner = [int]($adaptive * 0.58)
  $offset = [int](($adaptive - $inner) / 2)
  $fg.Graphics.DrawImage($logo, $offset, $offset, $inner, $inner)
  Save-Png $fg (Join-Path $dir 'ic_launcher_foreground.png')

  $bg = New-Graphics $adaptive
  $bg.Graphics.Clear($forest)
  Save-Png $bg (Join-Path $dir 'ic_launcher_background.png')
}

# The Expo template shipped monochrome/legacy .webp layers — aapt2 would keep
# preferring them over the new PNGs, so drop them.
Get-ChildItem -Path $res -Recurse -Include 'ic_launcher*.webp' | ForEach-Object {
  Remove-Item -LiteralPath $_.FullName -Force
  Write-Host "  removed $($_.Name) from $($_.Directory.Name)"
}

# Remove the monochrome reference (no themed silhouette asset anymore)
Get-ChildItem -Path (Join-Path $res 'mipmap-anydpi-v26') -Filter '*.xml' | ForEach-Object {
  $xml = Get-Content -LiteralPath $_.FullName -Raw
  $xml = $xml -replace '\s*<monochrome[^>]*/>', ''
  $xml = $xml -replace '^\uFEFF', ''
  [System.IO.File]::WriteAllText($_.FullName, $xml, (New-Object System.Text.UTF8Encoding($false)))
  Write-Host "  cleaned $($_.Name)"
}

# Splash screen logo — keep the density-specific pixel sizes the plugin chose.
Get-ChildItem -Path $res -Directory -Filter 'drawable-*' | ForEach-Object {
  $splash = Join-Path $_.FullName 'splashscreen_logo.png'
  if (Test-Path $splash) {
    $old = [System.Drawing.Image]::FromFile($splash)
    $size = [Math]::Max($old.Width, $old.Height)
    $old.Dispose()

    $s = New-Graphics $size
    $s.Graphics.Clear([System.Drawing.Color]::Transparent)
    $s.Graphics.DrawImage($logo, 0, 0, $size, $size)
    Save-Png $s $splash
  }
}

$logo.Dispose()
Write-Host 'Android icons + splash regenerated.'
