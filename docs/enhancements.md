# Build your first enhancement

In [Signal Peak](../examples/signal-peak/), a BASIC program prints a red star. Hold Space and the star turns yellow. A second canvas shows that same change as a mountain beacon. The emulator handles the keyboard and runs the program in every view.

## See both sides

1. Complete [setup](setup.md), run `npm run dev` and open [Signal Peak](http://localhost:5174/examples/signal-peak/).
2. Choose **Start example**. Once the cabin appears, hold Space. The lamp lights and the roof catches the glow. Release Space to switch it off.
3. Turn **Graphics** off below the screen. In **Settings**, select **Original** for graphics. Click **Done** and hold Space again. Look for the yellow star.
4. Try **Original+**. Then turn **Graphics** back on. The program keeps running through every switch. If Space activates a toolbar control, click the picture to return focus to the Spectrum.

## Follow one frame

**1. The program supplies a signal.** [program.ts](../examples/signal-peak/program.ts) builds a small auto-starting TAP in memory. The comments translate its tokenised BASIC. Line 40 reads the keyboard, line 50 prints the star and line 60 stores the state at address 32768. The example uses the 128K loader. No download or game archive is needed.

| Byte at 32768 | Meaning | Enhanced display |
| --- | --- | --- |
| 160 | Space released | Red lamp |
| 161 | Space held | Yellow lamp and lit roof |
| Anything else | State unknown, including startup | Original screen |

**2. The player pairs the picture and memory.** [index.ts](../examples/signal-peak/index.ts) requests one address. The first entry of `bytes` in `draw` corresponds to that address. [observeFrames](../src/enhancements/presentation.ts) associates the submitted picture with its matching sample. Use that pair immediately. The image buffer is borrowed and can be reused.

**3. The renderer chooses a view.** Index 0 shows Original, 1 uses the shared smoothing filter for Original+, and 2 shows Enhanced. Returning the layer from `observeFrames` gives the player a way to select, reset and dispose of it. Invalid state hides the overlay so loading screens and unexpected pictures remain visible.

**4. Artwork stays aligned.** The 256 × 192 picture begins at (32, 24) inside a 320 × 240 frame. Each BASIC character occupies 8 × 8 pixels. Column 15, row 10 places the star centre at (124, 84) in the picture and (156, 108) in the full frame. [valley.ts](../examples/signal-peak/valley.ts) draws both lamp states once. The renderer copies the current border and text rows from the submitted frame on every draw.

## Make a visible change

Find the lamp colour in `valley.ts`. Change the lit colour from `#fffdb2` to `#62ffdd`, save and start the example again. Holding Space should now produce a turquoise lamp while the Original star stays yellow. That separation is the central idea behind a presentation.

Check the example from the repository root with

```powershell
npx tsc -p examples/signal-peak
node --test examples/signal-peak/program.test.mjs
```

The test checks the two TAP blocks, lengths, checksums, auto-start line and fingerprint stability. Repeat the keyboard and view checks in the browser to verify rendering.

## Connect a real tape

Signal Peak mounts [Player](../src/controls/Player.tsx) directly because its [entry point](../examples/signal-peak/main.tsx) creates a known tape. The ordinary file picker needs a verified release match before it can enable game-specific code.

1. Keep a lawfully usable TAP outside the repository. If it is zipped, extract it locally first. In PowerShell, compute the lowercase SHA-256 of the TAP itself.

   ```powershell
   (Get-FileHash -Algorithm SHA256 -LiteralPath "C:\Games\YourGame.tap").Hash.ToLowerInvariant()
   ```

2. Check normal playback and controls on the intended model first. Record the edition, model and a repeatable route to a scene. Confirm which pixels or sampled bytes track the scene. Check a different scene and a restart so the renderer can reject unrelated states. Addresses and values from Signal Peak apply only to Signal Peak.
3. Create `src/enhancements/your-game/index.ts`. Export a [Presentation](../src/enhancements/presentation.ts) with the shared `playerLabels` and either `attach` or asynchronous `prepare`. Keep its artwork and helpers together. When moving code from the example, change the three shared imports to `../presentation`, `../package` and `../edge-scale`.
4. Add a [GameGuide](../src/guides/guides.ts) with the verified fingerprint, title, machine, controls and gamepad mapping. Set `gamepad: false` for keyboard-only play. A minimal guide looks like this after you substitute your own release details.

   ```ts
   export const yourGuide: GameGuide = {
     title: "Your Game",
     machine: 48,
     fingerprints: ["replace-with-the-verified-lowercase-tap-hash"],
     description: "Explain the first objective.",
     controls: [["Space", "Start"]],
     gamepad: { b0: "Space" }
   }
   ```

5. Inside [registry.tsx](../src/enhancements/registry.tsx), import the guide and presentation and call the existing local helper once.

   ```ts
   import { yourGuide } from "../guides/guides"
   import { yourPresentation } from "./your-game"

   present(yourGuide, yourPresentation)
   ```

6. Open the exact TAP through **Load tape**. Confirm recognition, switch views, restart and eject. Check an unrelated release still gets ordinary playback. A renamed copy has the same fingerprint. TZX identities are separate. The registry rejects duplicate hashes and malformed entries.

For a larger example, compare [Manic Miner](../src/enhancements/manic-miner/index.ts) for deferred artwork, [Scuba Dive](../src/enhancements/scuba-dive/index.ts) for frame and audio handling, and [Sherlock](../src/enhancements/sherlock/index.ts) for a keyboard-driven companion. See the [contribution checklist](../CONTRIBUTING.md) before sharing.
