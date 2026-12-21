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
    scene = 'skin-data/scene.webp'
    portraits = 'skin-data/portraits.webp'
    atlasink = 'skin-data/atlasink.webp'
    zhouArt = 'zhou-map.webp'
    pawn = 'peixiu-pawn.png'
    peixiuXingyu = 'skin-data/peixiuXingyu.webp'
    olPortraitOnly = 'ol-portrait-only.png'
    olLeftCol = 'ol-left-col.png'
    olRightCap = 'ol-right-cap.png'
    olWeiFlag = 'ol-wei-flag.png'
    olJinFlag = 'ol-jin-flag.png'
    olQunBadge = 'ol-qun-badge.png'
    ink0 = 'skin-data/ink0.webp'
    ink1 = 'skin-data/ink1.webp'
    ink2 = 'skin-data/ink2.webp'
    ink3 = 'skin-data/ink3.webp'
    'basic-sheet' = 'skin-data/basic-sheet.webp'
}
$texParts = foreach ($k in $textures.Keys) { "--$k`:url($(To-DataUri $textures[$k]))" }
$cssFiles = @('theme.css','table.css','catalog.css','card-art.css','cards.css','planner.css','polish.css','court.css','seals.css','journey-fx.css','vip.css','zhou-map.css')
$css = ':root{' + ($texParts -join ';') + "}`n" + (($cssFiles | ForEach-Object { Read-Utf8 $_ }) -join "`n")

$jsFiles = @('terrain.js','compact.js','reference.js','junzheng.js','duel.js','custom-art.js','card-zip.js','card-art.js','catalog.js','session.js','ui.js','screen.js','planner.js','resonance.js','seals.js','zhou-map.js','journey-fx.js','controls.js','live-skin.js','court.js')
$rigMetaPath = Join-Path $srcDir 'wide-rig\layers_meta.json'
$wideRigJson = 'null'
if (Test-Path $rigMetaPath) {
    $metaObj = Get-Content $rigMetaPath -Raw -Encoding UTF8 | ConvertFrom-Json
    $assetsMap = [ordered]@{ bg = (To-DataUri 'skin-data/xy-bg.webp') }
    foreach ($prop in $metaObj.PSObject.Properties) {
        $k = $prop.Name
        $rel = "skin-data/xy-$k.webp"
        $assetsMap[$k] = To-DataUri $rel
    }
    $wideRigJson = ([ordered]@{ meta = $metaObj; assets = $assetsMap } | ConvertTo-Json -Depth 6 -Compress)
}
$src = ($jsFiles | ForEach-Object {
    $c = Read-Utf8 $_
    if ($_ -eq 'live-skin.js') {
        $c = $c.Replace('/*WIDE_RIG_START*/null/*WIDE_RIG_END*/', $wideRigJson)
    }
    $c
}) -join "`n"
if ($src -match '</script[\s>]') { throw 'Unexpected script close tag in JS' }

$icon = To-DataUri 'peixiu-icon.png'
$frame = Read-Utf8 'frame.html'
$page = $frame.Replace('/*ICON*/', $icon).Replace('/*STYLE*/', $css).Replace('/*CORE*/', $src)
[System.IO.File]::WriteAllText($outFile, $page.Replace("`r`n", "`n"), $utf8NoBom)
Write-Output ("BUILT: $outFile (" + (Get-Item $outFile).Length + " bytes)")
