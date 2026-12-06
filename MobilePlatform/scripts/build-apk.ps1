# Builds the JhariaWatch release APK.
#
# Works from any checkout location. Toolchain paths are picked up from the
# environment first (JAVA_HOME / ANDROID_HOME / GRADLE_USER_HOME) and fall back
# to the portable tools kept in <repo>\.tools, then to the default SDK location.
#
#   powershell -ExecutionPolicy Bypass -File scripts\build-apk.ps1
#
# Output: <repo>\JhariaWatch-release.apk  (also android\app\build\outputs\apk\release\app-release.apk)
$ErrorActionPreference = 'Stop'

$repo    = Split-Path $PSScriptRoot -Parent          # ...\MobilePlatform
$root    = Split-Path $repo -Parent                  # repository root
$android = Join-Path $repo 'android'
$log     = Join-Path $repo '.build.log'

$portableJdk = Join-Path $root '.tools\jdk17\jdk-17.0.21.1+2'
$jdk = if ($env:JAVA_HOME) { $env:JAVA_HOME }
       elseif (Test-Path $portableJdk) { $portableJdk }
       else { '' }
$sdk = if ($env:ANDROID_HOME) { $env:ANDROID_HOME }
       elseif ($env:ANDROID_SDK_ROOT) { $env:ANDROID_SDK_ROOT }
       else { Join-Path $env:LOCALAPPDATA 'Android\Sdk' }
$gradleHome = if ($env:GRADLE_USER_HOME) { $env:GRADLE_USER_HOME }
              else { Join-Path $root '.tools\gradle-home' }

if ($jdk) {
  $env:JAVA_HOME = $jdk
  $env:PATH      = "$jdk\bin;$env:PATH"
}
$env:ANDROID_HOME     = $sdk
$env:ANDROID_SDK_ROOT = $sdk
$env:GRADLE_USER_HOME = $gradleHome
$env:GRADLE_OPTS      = '-Djava.net.preferIPv4Stack=true'
$env:NODE_ENV         = 'production'
$env:EXPO_NO_TELEMETRY = '1'

if (-not (Test-Path (Join-Path $android 'gradlew.bat'))) {
  throw "android/ is missing. Run 'npx expo prebuild --platform android --clean' and then 'scripts\make-android-icons.ps1'."
}

Push-Location $android
$code = 1
try {
  if (Test-Path $log) { Remove-Item -LiteralPath $log -Force }
  $started = Get-Date
  "BUILD STARTED $($started.ToString('s'))" | Out-File -FilePath $log -Encoding utf8

  & .\gradlew.bat ':app:assembleRelease' `
      '-PreactNativeArchitectures=arm64-v8a,armeabi-v7a' *>&1 |
      Tee-Object -FilePath $log -Append | Out-Null

  $code = $LASTEXITCODE
  $elapsed = [int]((Get-Date) - $started).TotalMinutes
  "BUILD FINISHED exit=$code elapsed=${elapsed}min" | Out-File -FilePath $log -Append -Encoding utf8

  $apk = Join-Path $android 'app\build\outputs\apk\release\app-release.apk'
  if ($code -eq 0 -and (Test-Path $apk)) {
    $out = Join-Path $root 'JhariaWatch-release.apk'
    Copy-Item -LiteralPath $apk -Destination $out -Force
    $mb = [math]::Round((Get-Item $out).Length / 1MB, 1)
    Write-Host "APK written: $out ($mb MB)"
  } else {
    Write-Host "Build failed (exit=$code). See $log"
  }
} finally {
  Pop-Location
}
exit $code
