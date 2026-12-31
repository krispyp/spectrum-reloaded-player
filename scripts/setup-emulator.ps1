param([string]$archive = (Join-Path $env:TEMP "jsspeccy-3.2.zip"))
$ErrorActionPreference = 'Stop'
if (!(Test-Path -LiteralPath $archive)) {
    Invoke-WebRequest -UseBasicParsing 'https://github.com/gasman/jsspeccy3/releases/download/v3.2/jsspeccy-3.2.zip' -OutFile $archive
}
if ((Get-FileHash $archive).Hash -ne '5434B5565DA96A05089491F722C8FBCD8B3B70AB0277746309D2EE1DB1FDBCB9') {
    throw 'Unexpected JSSpeccy archive checksum'
}
node (Join-Path $PSScriptRoot 'emulator/install.mjs') $archive
if ($LASTEXITCODE) { throw 'Could not install the Spectrum 48K/128K runtime' }
