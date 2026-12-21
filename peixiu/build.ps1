$ErrorActionPreference = 'Stop'
# The beta uses the same verified asset list for PowerShell and Node builds.
$builder = Join-Path $PSScriptRoot 'src\build.cjs'
& node $builder
if ($LASTEXITCODE -ne 0) { throw "Beta build failed ($LASTEXITCODE)" }
