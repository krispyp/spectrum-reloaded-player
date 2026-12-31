# Artwork and audio

Spectrum Reloaded enhancements by [krispyp](https://github.com/krispyp). The [GPLv3-only licence](LICENSE.txt) covers the Player code, including the drawing and packaging code. Original games, firmware and third-party material retain their own rights. No separate permission to reuse game art, characters, recordings or other media is asserted here. See [third-party notices](public/notices.txt) and [emulator credits](EMULATOR.md).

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
