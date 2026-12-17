$ErrorActionPreference = 'Stop'
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$srcDir = Join-Path $scriptDir 'src'
$outFile = Join-Path $scriptDir 'peixiu-offline.html'
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)

function Read-Utf8([string]$rel) {
    return [System.IO.File]::ReadAllText((Join-Path $srcDir $rel), [System.Text.Encoding]::UTF8)
}
function To-DataUri([string]$rel) {
    $full = Join-Path $srcDir $rel
    $ext = [System.IO.Path]::GetExtension($rel).ToLowerInvariant()
    $mime = if ($ext -eq '.webp') { 'webp' } elseif ($ext -eq '.png') { 'png' } else { 'jpeg' }
    $b64 = [Convert]::ToBase64String([System.IO.File]::ReadAllBytes($full))
    return "data:image/$mime;base64,$b64"
}

$textures = [ordered]@{
    scene = 'desk2.jpg'
    portraits = 'pairArt.jpg'
    atlasink = 'landArt.jpg'
    pawn = 'peixiu-pawn.png'
    peixiuXingyu = 'peixiu-skin-xingyu.jpg'
    peixiuChisu = 'peixiu-skin-chisu.jpg'
    olPortraitOnly = 'ol-portrait-only.png'
    olLeftCol = 'ol-left-col.png'
    olRightCap = 'ol-right-cap.png'
    olWeiFlag = 'ol-wei-flag.png'
    olJinFlag = 'ol-jin-flag.png'
    olQunBadge = 'ol-qun-badge.png'
    ink0 = 'ink/classic0.png'
    ink1 = 'ink/classic1.png'
    ink2 = 'ink/classic2.png'
    ink3 = 'ink/classic3.png'
    'basic-sheet' = 'ink/sheet0.png'
}
$texParts = foreach ($k in $textures.Keys) { "--$k`:url($(To-DataUri $textures[$k]))" }
$cssFiles = @('theme.css','table.css','catalog.css','card-art.css','cards.css','planner.css','polish.css','court.css','seals.css','journey-fx.css','vip.css')
$css = ':root{' + ($texParts -join ';') + "}`n" + (($cssFiles | ForEach-Object { Read-Utf8 $_ }) -join "`n")

$jsFiles = @('terrain.js','compact.js','reference.js','junzheng.js','duel.js','custom-art.js','card-zip.js','card-art.js','catalog.js','session.js','ui.js','screen.js','planner.js','resonance.js','seals.js','journey-fx.js','controls.js','live-skin.js','court.js')
$rigMetaPath = Join-Path $srcDir 'wide-rig\layers_meta.json'
$wideRigJson = 'null'
if (Test-Path $rigMetaPath) {
    $metaObj = Get-Content $rigMetaPath -Raw -Encoding UTF8 | ConvertFrom-Json
    $assetsMap = [ordered]@{ bg = (To-DataUri 'wide-rig/peixiu-wide-bg.jpg') }
    foreach ($prop in $metaObj.PSObject.Properties) {
        $k = $prop.Name
        $webpPath = Join-Path $srcDir ("wide-rig\$k.webp")
        $rel = if (Test-Path $webpPath) { "wide-rig/$k.webp" } else { "wide-rig/$k.png" }
        $assetsMap[$k] = To-DataUri $rel
    }
    $wideRigJson = ([ordered]@{ meta = $metaObj; assets = $assetsMap } | ConvertTo-Json -Depth 6 -Compress)
}
$chisuMetaPath = Join-Path $srcDir 'chisu-rig\layers_meta.json'
$chisuRigJson = 'null'
if (Test-Path $chisuMetaPath) {
    $cMetaObj = Get-Content $chisuMetaPath -Raw -Encoding UTF8 | ConvertFrom-Json
    $cAssetsMap = [ordered]@{ bg = (To-DataUri 'chisu-rig/chisu_bg.jpg') }
    foreach ($prop in $cMetaObj.PSObject.Properties) {
        $k = $prop.Name
        $webpPath = Join-Path $srcDir ("chisu-rig\$k.webp")
        $rel = if (Test-Path $webpPath) { "chisu-rig/$k.webp" } else { "chisu-rig/$k.png" }
        $cAssetsMap[$k] = To-DataUri $rel
    }
    $chisuRigJson = ([ordered]@{ meta = $cMetaObj; assets = $cAssetsMap } | ConvertTo-Json -Depth 6 -Compress)
}
$src = ($jsFiles | ForEach-Object {
    $c = Read-Utf8 $_
    if ($_ -eq 'live-skin.js') {
        $c = $c.Replace('/*WIDE_RIG_START*/null/*WIDE_RIG_END*/', $wideRigJson)
        $c = $c.Replace('/*CHISU_RIG_START*/null/*CHISU_RIG_END*/', $chisuRigJson)
    }
    $c
}) -join "`n"
if ($src -match '</script[\s>]') { throw 'Unexpected script close tag in JS' }

$icon = To-DataUri 'peixiu-icon.png'
$frame = Read-Utf8 'frame.html'
$page = $frame.Replace('/*ICON*/', $icon).Replace('/*STYLE*/', $css).Replace('/*CORE*/', $src)
[System.IO.File]::WriteAllText($outFile, $page, $utf8NoBom)
Write-Output ("BUILT: $outFile (" + (Get-Item $outFile).Length + " bytes)")
