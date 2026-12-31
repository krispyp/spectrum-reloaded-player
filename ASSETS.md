# Artwork and audio

Spectrum Reloaded enhancements by [krispyp](https://github.com/krispyp). The [GPLv3-only licence](LICENSE.txt) covers the Player code, including drawing, audio and packaging code. See [third-party notices](public/notices.txt) and [emulator credits](EMULATOR.md).

## Reusing artwork and recordings

Copyright © 2026 krispyp. I license my original contributions to the files listed below under [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/) (CC BY 4.0). This grant covers only rights I hold. It grants no rights in underlying games, characters, third-party artwork, compositions or firmware. Other files and branding are outside this grant.

| Folder | Covered files |
| --- | --- |
| [Buck Rogers](src/enhancements/buck-rogers/) | `landscape.png`, `jupiter.mp3`, `launch.mp3`, `mars.mp3`, `uranus.mp3` |
| [Manic Miner](src/enhancements/manic-miner/) | `miner-title.png` |
| [Sherlock Enhanced illustrations](public/art/sherlock/) | `5.png`, `6.png`, `11.png`, `12.png`, `54.png`, `61.png`, `62.png`, `71.png`, `74.png`, `88.png`, `89.png`, `92.png`, `95.png` |
| [Sherlock source sheets](tools/artwork/sherlock/) | `country-retro.png`, `hall-retro.png`, `rooms-retro.png`, `town-retro.png` |

You may share and adapt the licensed contributions, including commercially. Credit krispyp, link to the source and licence, retain applicable notices and indicate any changes. For example, for a cropped landscape you could write

> Landscape from Spectrum Reloaded Player © 2026 [krispyp](https://github.com/krispyp/spectrum-reloaded-player), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Cropped.

## Game credits

| Release | Artwork and sound |
| --- | --- |
| Sherlock, Melbourne House, 1984 | The 13 Enhanced illustrations were generated with ChatGPT using the game's compositions as references. The four [source sheets](tools/artwork/sherlock/) contain one hall and three groups of four scenes. The [sheet layout](tools/artwork/sheets.mjs) maps each tile to a room in reading order. The Player preserves text from the running game. |
| Buck Rogers: Planet of Zoom, U.S. Gold, 1985 | The [landscape](tools/artwork/landscape.mjs) uses a seeded pixel drawing. The running game supplies the actors' positions and silhouettes. The four [MP3s](src/enhancements/buck-rogers/) are synthesised arrangements and a launch transition drawing on Gustav Holst’s *The Planets* (Jupiter, Mars and Uranus). |
| Manic Miner, Matthew Smith, Bug-Byte, 1983 | The [title painting](src/enhancements/manic-miner/miner-title.png) was generated with ChatGPT and also appears in the Final Barrier. The [music code](src/enhancements/manic-miner/music/) follows the supplied tape for the title and includes arrangements drawing on Johann Strauss II’s *The Blue Danube* and Edvard Grieg’s *In the Hall of the Mountain King*. |
| Scuba Dive, Durell, 1983 | [Drawing and audio code](src/enhancements/scuba-dive/) supplies the illustrated title and save screen, underwater scenes and effects. The title arrangement draws on Erik Satie’s *Gymnopédie No. 1*. The running tape supplies swimming poses. |

## Rebuild the artwork

The Player uses the finished files directly. These optional tools require Node.js 24 and Playwright Chromium. From the repository root run the following commands.

```sh
cd tools/artwork
npm ci
npx playwright-core install chromium
npm run check
```

The check draws the Buck Rogers landscape and crops the 13 Sherlock PNGs in memory, then compares them byte for byte with the checked-in files. Use the locked Playwright version and its Chromium build for consistent encoding. After editing the sheets or landscape, run `npm run generate` in the same folder to replace those 14 files. Review the resulting changes before committing. No game file is required. The artwork tools do not generate music.
