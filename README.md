# Spectrum Reloaded Player

Play ZX Spectrum tapes in a browser. Choose a local TAP, TZX or ZIP file. Recognised editions of Scuba Dive, Manic Miner, Sherlock and Buck Rogers can switch between original and enhanced views while the game runs. Games are not included.

## Run locally

Use Windows PowerShell with Node.js 24, npm and tar.exe. In the repository root, run

~~~powershell
npm ci
.\scripts\setup-emulator.ps1
npm run dev
~~~

Open [localhost:5174](http://localhost:5174/) and select **Load tape**. Settings and saved progress belong to this browser and origin.

## Build and test

Run `npm run test:unit`, then `npm run build`. Preview the production output with `npm run preview` at [localhost:4174](http://localhost:4174/).

See [Emulator source and licences](EMULATOR.md) to compile JSSpeccy from the included sources. See [third-party notices](public/notices.txt) for credits.

## Development status

This is a local development candidate. Distribution terms for the complete player and enhanced assets remain under review.
