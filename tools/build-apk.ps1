# 掌间造物 PocketForge · 正式渠道 APK 打包（Windows / PowerShell，无 Gradle）
# 用法：设置 POCKETFORGE_SIGN_CONFIG 指向含 plus.distribute.google 的 manifest.json，再运行
#   pwsh tools/build-apk.ps1
# 也可直接传 -SignConfig <manifest.json>；SDK 默认取 ANDROID_HOME。
param(
    [string]$SignConfig = $env:POCKETFORGE_SIGN_CONFIG,
    [string]$Sdk = $(if ($env:ANDROID_HOME) { $env:ANDROID_HOME } else { "D:\Program Files\Android" })
)
$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path $PSScriptRoot -Parent
$AndroidDir  = Join-Path $ProjectRoot "android-shell"
$BuildDir    = Join-Path $ProjectRoot "build"
$OutDir      = Join-Path $ProjectRoot "dist\release"
$HtmlSource  = Join-Path $ProjectRoot "dist\generator.html"
$ExpectedCertSha256 = "2F46BE86C7FC30EFAFD7F4ECAFF1F8DC2F0146BD0C1DABC8A608E0A3670BB25D"
$ReleaseManifest = Join-Path $AndroidDir "AndroidManifest.release.xml"
$ExpectedPackage = "com.annluo.pocketforge"
$ExpectedPerms = @("android.permission.INTERNET", "android.permission.RECORD_AUDIO")

# ---------- 工具链 ----------
$btDir = Get-ChildItem (Join-Path $Sdk "build-tools") -Directory | Sort-Object { [version]$_.Name } -Descending | Select-Object -First 1
if (-not $btDir) { throw "build-tools not found under $Sdk" }
$bt = $btDir.FullName
$platformDir = Get-ChildItem (Join-Path $Sdk "platforms") -Directory | Where-Object { $_.Name -match '^android-\d+$' } | Sort-Object { [int]($_.Name -replace '^android-','') } -Descending | Select-Object -First 1
if (-not $platformDir) { throw "Android platform not found under $Sdk\platforms" }
$AndroidJar = Join-Path $platformDir.FullName "android.jar"
$jdk = Get-ChildItem (Join-Path $Sdk "jdk") -Directory -ErrorAction SilentlyContinue | Where-Object { Test-Path (Join-Path $_.FullName "bin\javac.exe") } | Sort-Object Name -Descending | Select-Object -First 1
if (-not $jdk) { throw "JDK with javac.exe not found under $Sdk\jdk" }
$jdkHome = $jdk.FullName
$env:JAVA_HOME = $jdkHome
$env:Path = "$jdkHome\bin;$bt;$env:Path"

# ---------- 先重建编辑器 / 单 HTML，保证 APK 与源码一致 ----------
& node (Join-Path $ProjectRoot "tools\build.mjs")
if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $HtmlSource)) { throw "tools/build.mjs failed" }
$truthHash = (Get-FileHash -LiteralPath $HtmlSource -Algorithm SHA256).Hash

# ---------- 版本 / 包名 ----------
$manifestText = Get-Content -LiteralPath $ReleaseManifest -Raw -Encoding UTF8
function Get-ManifestAttr([string]$Text, [string]$Name) {
    $m = [regex]::Match($Text, ('android:' + $Name + '\s*=\s*"([^"]+)"'))
    if (-not $m.Success) { throw "Manifest missing android:$Name" }
    return $m.Groups[1].Value
}
$packageName = [regex]::Match($manifestText, '<manifest[^>]*\bpackage\s*=\s*"([^"]+)"').Groups[1].Value
$versionCode = [int](Get-ManifestAttr $manifestText "versionCode")
$versionName = Get-ManifestAttr $manifestText "versionName"
$minSdk = [int](Get-ManifestAttr $manifestText "minSdkVersion")
$targetSdk = [int](Get-ManifestAttr $manifestText "targetSdkVersion")
if (-not $packageName -or $versionCode -lt 1 -or -not $versionName) { throw "Manifest version info incomplete" }
if ($packageName -ne $ExpectedPackage) { throw "Release manifest package mismatch: $packageName" }
$packageJson = Get-Content -LiteralPath (Join-Path $ProjectRoot "package.json") -Raw -Encoding UTF8 | ConvertFrom-Json
if ([string]$packageJson.version -ne $versionName) { throw "package.json version $($packageJson.version) != release manifest $versionName" }

# ---------- 签名证书配置（只读，不打印密码） ----------
if (-not $SignConfig -or -not (Test-Path -LiteralPath $SignConfig)) { throw "Set POCKETFORGE_SIGN_CONFIG or -SignConfig to a manifest.json with plus.distribute.google" }
$cfg = Get-Content -LiteralPath $SignConfig -Raw -Encoding UTF8 | ConvertFrom-Json
$g = $cfg.plus.distribute.google
if (-not $g) { throw "Sign config has no plus.distribute.google" }
$ksRel = [string]$g.keystore; $ksPass = [string]$g.password; $keyPass = [string]$g.keypwd; $ksAlias = [string]$g.aliasname
if (-not $keyPass) { $keyPass = $ksPass }
if (-not $ksRel -or -not $ksPass -or -not $ksAlias) { throw "Sign config missing keystore/alias/password" }
$keystore = if ([System.IO.Path]::IsPathRooted($ksRel)) { $ksRel } else { Join-Path (Split-Path $SignConfig) $ksRel }
if (-not (Test-Path -LiteralPath $keystore)) { throw "Keystore not found" }

Write-Host "SDK: $Sdk | build-tools: $($btDir.Name) | platform: $($platformDir.Name) | JDK: $($jdk.Name)"
Write-Host "Version: $versionName ($versionCode) | package: $packageName | minSdk $minSdk / targetSdk $targetSdk"

# ---------- 清理并准备中间目录 ----------
if (Test-Path -LiteralPath $BuildDir) { Remove-Item -LiteralPath $BuildDir -Recurse -Force }
$genDir = Join-Path $BuildDir "gen"; $classesDir = Join-Path $BuildDir "classes"; $dexDir = Join-Path $BuildDir "dex"; $resFlatDir = Join-Path $BuildDir "res-flat"; $wwwDir = Join-Path $BuildDir "assets\www"
New-Item -ItemType Directory -Force -Path $genDir, $classesDir, $dexDir, $resFlatDir, $wwwDir, $OutDir | Out-Null
Copy-Item -LiteralPath $HtmlSource -Destination (Join-Path $wwwDir "index.html") -Force

# ---------- 资源 + Java + dex ----------
$aapt2 = Join-Path $bt "aapt2.exe"
$resZip = Join-Path $BuildDir "res.zip"
& $aapt2 compile --dir (Join-Path $AndroidDir "res") -o $resZip
if ($LASTEXITCODE -ne 0) { throw "aapt2 compile failed" }
Expand-Archive -LiteralPath $resZip -DestinationPath $resFlatDir -Force
$flats = @(Get-ChildItem -LiteralPath $resFlatDir -Recurse -File | ForEach-Object { $_.FullName })
if ($flats.Count -eq 0) { throw "no resources compiled" }
$unsigned = Join-Path $BuildDir "unsigned.apk"
& $aapt2 link -o $unsigned -I $AndroidJar --manifest $ReleaseManifest --java $genDir --min-sdk-version $minSdk --target-sdk-version $targetSdk --version-code $versionCode --version-name $versionName @flats
if ($LASTEXITCODE -ne 0) { throw "aapt2 link failed" }
$javaSources = @(Get-ChildItem -LiteralPath (Join-Path $AndroidDir "src") -Recurse -File -Filter *.java | ForEach-Object { $_.FullName })
$javaSources += @(Get-ChildItem -LiteralPath $genDir -Recurse -File -Filter *.java | ForEach-Object { $_.FullName })
$javac = Join-Path $jdkHome "bin\javac.exe"
& $javac --release 8 -encoding UTF-8 -nowarn -classpath $AndroidJar -d $classesDir @javaSources
if ($LASTEXITCODE -ne 0) { throw "javac failed" }
$classFiles = @(Get-ChildItem -LiteralPath $classesDir -Recurse -File -Filter *.class | ForEach-Object { $_.FullName })
if ($classFiles.Count -eq 0) { throw "javac produced no classes" }
& (Join-Path $bt "d8.bat") --release --lib $AndroidJar --min-api $minSdk --output $dexDir @classFiles
if ($LASTEXITCODE -ne 0) { throw "d8 failed" }
$dexFile = Join-Path $dexDir "classes.dex"
if (-not (Test-Path -LiteralPath $dexFile)) { throw "no classes.dex" }

# ---------- 手动写正斜杠 entry：assets/www/index.html + classes.dex ----------
Add-Type -AssemblyName System.IO.Compression.FileSystem
$withDex = Join-Path $BuildDir "with-dex.apk"
Copy-Item -LiteralPath $unsigned -Destination $withDex -Force
$zip = [System.IO.Compression.ZipFile]::Open($withDex, 'Update')
try {
    [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, (Join-Path $wwwDir "index.html"), "assets/www/index.html", [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
    $e = $zip.GetEntry("classes.dex"); if ($e) { $e.Delete() }
    [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $dexFile, "classes.dex", [System.IO.Compression.CompressionLevel]::NoCompression) | Out-Null
} finally { $zip.Dispose() }

# ---------- 对齐 / 正式签名 ----------
$zipalign = Join-Path $bt "zipalign.exe"
$aligned = Join-Path $BuildDir "aligned.apk"
& $zipalign -f -p 4 $withDex $aligned
if ($LASTEXITCODE -ne 0) { throw "zipalign failed" }
& $zipalign -c -p 4 $aligned
if ($LASTEXITCODE -ne 0) { throw "zipalign check failed" }
$outApk = Join-Path $OutDir "pocket-forge-v$versionName-release.apk"
if (Test-Path -LiteralPath $outApk) { Remove-Item -LiteralPath $outApk -Force }
$env:KS_PASS = $ksPass; $env:KEY_PASS = $keyPass
$apksigner = Join-Path $bt "apksigner.bat"
& $apksigner sign --ks $keystore --ks-key-alias $ksAlias --ks-pass env:KS_PASS --key-pass env:KEY_PASS --v4-signing-enabled false --out $outApk $aligned
$signCode = $LASTEXITCODE
Remove-Item Env:KS_PASS -ErrorAction SilentlyContinue; Remove-Item Env:KEY_PASS -ErrorAction SilentlyContinue
if ($signCode -ne 0) { throw "apksigner sign failed" }

# ---------- 核对签名 / 对齐 / badging / 权限 / zip entry ----------
$verifyOut = & $apksigner verify --verbose --print-certs $outApk 2>&1
if ($LASTEXITCODE -ne 0) { $verifyOut | Write-Host; throw "apksigner verify failed" }
$verifyText = ($verifyOut | Out-String)
$dm = [regex]::Match($verifyText, 'Signer #1 certificate SHA-256 digest:\s*([0-9a-fA-F:]+)')
if (-not $dm.Success) { throw "cannot read signer certificate digest" }
$signerSha256 = $dm.Groups[1].Value.Replace(':', '').ToUpperInvariant()
if ($signerSha256 -ne $ExpectedCertSha256) { throw "unexpected signer certificate: $signerSha256" }
if ($verifyText -notmatch 'Verified using v2 scheme \(APK Signature Scheme v2\): true') { throw "v2 signature check failed" }
if ($verifyText -notmatch 'Verified using v3 scheme \(APK Signature Scheme v3\): true') { throw "v3 signature check failed" }
& $zipalign -c -p 4 $outApk
if ($LASTEXITCODE -ne 0) { throw "final zipalign check failed" }
$aapt = Join-Path $bt "aapt.exe"
$badging = @(& $aapt dump badging $outApk)
if ($LASTEXITCODE -ne 0) { throw "aapt dump badging failed" }
$pkgLine = ($badging | Where-Object { $_ -like 'package:*' } | Select-Object -First 1)
if ($pkgLine -notmatch ("name='" + [regex]::Escape($packageName) + "'")) { throw "package mismatch: $pkgLine" }
if ($pkgLine -notmatch ("versionCode='" + $versionCode + "'")) { throw "versionCode mismatch" }
if ($pkgLine -notmatch ("versionName='" + [regex]::Escape($versionName) + "'")) { throw "versionName mismatch" }
if (-not ($badging | Where-Object { $_ -eq "sdkVersion:'$minSdk'" })) { throw "minSdk mismatch" }
if (-not ($badging | Where-Object { $_ -eq "targetSdkVersion:'$targetSdk'" })) { throw "targetSdk mismatch" }
$permNames = @($badging | Where-Object { $_ -like "uses-permission:*" } | ForEach-Object { if ($_ -match "name='([^']+)'") { $Matches[1] } } | Sort-Object -Unique)
if (($permNames -join ',') -ne ($ExpectedPerms -join ',')) { throw "unexpected permissions: $($permNames -join ', ')" }

$finalZip = [System.IO.Compression.ZipFile]::OpenRead($outApk)
try {
    $allNames = @($finalZip.Entries | ForEach-Object { $_.FullName })
    $badNames = @($allNames | Where-Object { $_.Contains('\') }); if ($badNames.Count -gt 0) { throw "backslash entry found" }
    $dups = @($allNames | Group-Object | Where-Object { $_.Count -gt 1 }); if ($dups.Count -gt 0) { throw "duplicate zip entries found" }
    $webNames = @($allNames | Where-Object { $_ -like 'assets/www/*' })
    if (($webNames -join '|') -ne 'assets/www/index.html') { throw "APK www entries unexpected: $($webNames -join ', ')" }
    $entry = $finalZip.GetEntry('assets/www/index.html')
    $stream = $entry.Open(); $sha = [System.Security.Cryptography.SHA256]::Create()
    try { $apkHash = [System.Convert]::ToHexString($sha.ComputeHash($stream)) } finally { $stream.Dispose(); $sha.Dispose() }
    if ($apkHash -ne $truthHash) { throw "APK html differs from dist/generator.html" }
    $badEntries = @($allNames | Where-Object { $_ -match '(?i)\.(keystore|jks)$|(^|/)manifest\.json$' }); if ($badEntries.Count -gt 0) { throw "secret/config file leaked into APK" }
} finally { $finalZip.Dispose() }
$checkDir = Join-Path $BuildDir "apk-check"
[System.IO.Compression.ZipFile]::ExtractToDirectory($outApk, $checkDir)
$dexDump = @(& (Join-Path $bt "dexdump.exe") (Join-Path $checkDir "classes.dex"))
if ($LASTEXITCODE -ne 0) { throw "dexdump failed" }
$dexText = ($dexDump | Out-String)
foreach ($needle in @('Lcom/annluo/pentgenerator/test/MainActivity;','Lcom/annluo/pentgenerator/test/CameraFileProvider;','Lcom/annluo/pentgenerator/test/MainActivity$NativeBridge;')) { if ($dexText -notmatch [regex]::Escape($needle)) { throw "dex missing $needle" } }
$apkSha256 = (Get-FileHash -LiteralPath $outApk -Algorithm SHA256).Hash.ToLowerInvariant()
$apkSize = (Get-Item -LiteralPath $outApk).Length
$sumName = "pocket-forge-v$versionName-release.apk.sha256"
$sumFile = Join-Path $OutDir $sumName
Set-Content -LiteralPath $sumFile -Value "$apkSha256  pocket-forge-v$versionName-release.apk" -Encoding ascii
Write-Host ""
Write-Host "OK -> $outApk"
Write-Host "Size: $apkSize bytes  SHA-256: $apkSha256"
Write-Host "Package: $packageName  versionCode $versionCode / versionName $versionName  minSdk $minSdk / targetSdk $targetSdk"
Write-Host "Permissions: $($permNames -join ', ')"
Write-Host "Signer SHA-256: $signerSha256"
Write-Host "assets/www/index.html matches dist/generator.html (byte-identical)"
Write-Host "SHA-256 sidecar -> $sumFile"
