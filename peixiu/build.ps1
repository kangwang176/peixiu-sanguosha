$ErrorActionPreference = 'Stop'
$builder = Join-Path $PSScriptRoot 'src\build.cjs'
& node $builder @args
if ($LASTEXITCODE -ne 0) { throw "Build failed ($LASTEXITCODE)" }
