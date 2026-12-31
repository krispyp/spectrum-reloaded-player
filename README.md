# <img src="public/spectrum.svg" width="36" height="36" alt="" align="absmiddle"> Spectrum Reloaded Player

Play ZX Spectrum tapes in a browser and switch between the original display and new artwork while the same program keeps running. The player uses JSSpeccy 3.2 for 48K and 128K emulation. Your tape stays on your device.

[Setup and troubleshooting](docs/setup.md) · [Build an enhancement](docs/enhancements.md) · [Contributing](CONTRIBUTING.md) · [Emulator source](EMULATOR.md)

![Signal Peak running in the player with a lit mountain beacon and the controls alongside](docs/signal-peak.png)

## Start playing

On Windows, install Node.js 24 with npm and make sure `tar.exe` is available. Open PowerShell in the repository root and run

```powershell
npm ci
.\scripts\setup-emulator.ps1
npm run dev
```

Open [localhost:5174](http://localhost:5174/) and select **Load tape**. Choose a TAP, TZX or ZIP from your collection. If a ZIP contains several tapes, choose one from the list.

**No game handy?** Open [Signal Peak](http://localhost:5174/examples/signal-peak/) on the development server. Press **Start example**, then hold Space to light a mountain beacon. Turn **Graphics** off to see the BASIC program underneath. The [walkthrough](docs/enhancements.md) shows how it works.

## What changes during play?

- **Original** shows the Spectrum picture. **Original+** smooths its edges. Choose between them in **Settings → Graphics**.
- **Enhanced** adds a presentation designed for a specific release. Use the **Graphics** switch below the screen to return to your chosen base view. Sound and music have independent switches where available.
- **Tools** lets you save and restore progress. Settings and saves are local to the browser profile and origin. Clearing site data can remove them.

### Supported enhancements

| Game | Try this | Source |
| --- | --- | --- |
| Scuba Dive | Dive below the surface and watch the reef change with depth. | [Diving and marine life](src/enhancements/scuba-dive/) |
| Manic Miner | Switch views in a cavern and compare the moving guardians. | [Cavern renderer](src/enhancements/manic-miner/) |
| Buck Rogers: Planet of Zoom | Fly through a gate and listen to the changing soundtrack. | [Flight and sound](src/enhancements/buck-rogers/) |
| Sherlock | Move between rooms and follow the Casebook alongside the game. | [Illustrations and Casebook](src/enhancements/sherlock/) |

Recognition uses the exact TAP contents. A different release or a TZX can still play through the standard emulator. Renaming a file cannot enable an enhancement. No commercial game files are included.

## Development

Run `npm run test:unit` and `npm run build` after setup. Use `npm run preview` to try the production build on [localhost:4174](http://localhost:4174/). The tutorial is available only on the development server.

Start with the [example presentation](examples/signal-peak/index.ts), then see [how to register a release](docs/enhancements.md#connect-a-real-tape) and [how to test a contribution](CONTRIBUTING.md).

See [artwork and audio credits](ASSETS.md) for the source sheets and optional tools to regenerate the Sherlock illustrations and Buck Rogers landscape. Normal builds use the finished images.

## Licence and credits

Copyright © 2026 [krispyp](https://github.com/krispyp). You may use, modify and redistribute the Player code under the [GNU General Public License version 3 only](LICENSE.txt) (`GPL-3.0-only`). This includes the enhancement framework, game-specific code, build scripts and Signal Peak example code. The software comes without warranty.

JSSpeccy 3.2 is by Matt Westcott and is licensed under [GPLv3](vendor/jsspeccy/COPYING). See [emulator changes and rebuild instructions](EMULATOR.md) and [third-party notices](public/notices.txt).

[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) applies only to original contributions by krispyp explicitly listed under that licence in [ASSETS.md](ASSETS.md). See that file for attribution and exclusions. No rights to underlying games, characters, firmware or third-party material are granted by this media licence.
