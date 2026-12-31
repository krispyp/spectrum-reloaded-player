# Emulator source and licences

Spectrum Reloaded uses JSSpeccy 3.2 by Matt Westcott. Its [README](vendor/jsspeccy/README.md#licence) identifies GNU GPL version 3. See [COPYING](vendor/jsspeccy/COPYING) for the terms, including the absence of warranty. The upstream npm metadata retains its original ISC field. Follow the author's GPLv3 statement for JSSpeccy and our modifications to it.

## Rebuild from source

Use Windows with Node.js 24, npm and tar.exe. The reference build used Node 24.11.1. Run these commands from the player folder. Supply the original [v3.2 release archive](https://github.com/gasman/jsspeccy3/releases/tag/v3.2) as a separate local input.

```powershell
npm ci
npm run emulator:source -- "C:\Downloads\jsspeccy-3.2.zip"
npm run test:unit
npm run build
npm run preview
```

If the normal PowerShell setup downloaded the ZIP to the Windows temporary folder, omit the archive argument. Both setup methods replace the generated files in `public/jsspeccy/`. Keep edits in the source files. Repeat the emulator step after editing upstream code or the fallback installer. Run the player build again after changing the enhanced runtime.

The [source builder](scripts/build-emulator.mjs) verifies SHA-256 `5434b5565da96a05089491f722c8fbcd8b3b70ab0277746309d2ee1db1fdbcb9`. It reads only three ROMs and three SZX tape loaders from the ZIP. These are separate firmware inputs. It compiles the JavaScript, worker and WebAssembly from [the included sources](vendor/jsspeccy/) using the upstream lockfile in a disposable directory. npm needs registry access or an already populated cache. Install scripts for the upstream dependencies are disabled. Only webpack uses Node's legacy OpenSSL provider for its old build hashes.

The [upstream revision](https://github.com/gasman/jsspeccy3/tree/1f761ca2c17b6a6fdf1b7616e091a2b49b45a49f) is v3.2. The 34 unmodified files comprise generator, runtime and SVGs, compiler and webpack configurations, npm manifests, README, changelog and COPYING. The original demo, test data, firmware and release binaries are omitted. Use the commands above for this selection. The full upstream distribution scripts expect the omitted static tree.

## Spectrum Reloaded changes

| Date | Implementation |
| --- | --- |
| 16–26 December 2026 | [Enhanced runtime](scripts/emulator/enhancement-runtime.mjs) adds frame, memory and audio observation, keyboard and gamepad mixing, [practice controls](scripts/emulator/practice.mjs) and [checkpoint support](scripts/emulator/checkpoint.mjs), including a modified WebAssembly core. |
| 24 December 2026 | The enhanced snapshot reader optionally corrects the HALT flag position for 48K compatibility. |
| 26 December 2026 | [Installer](scripts/emulator/install.mjs) restricts the fallback interface and worker to the 48K and 128K models and removes the core debug map reference. Both variants use that base. |
| 31 December 2026 | Added the independent source build and [verification](scripts/emulator/distribution.mjs) of all six firmware inputs. |

The installer and runtime generator match exact compiled fragments. If an upstream edit changes one, review the affected transformation before updating its match. The [Vite plugin](runtime.ts) generates the enhanced files during the build. The installed fallback alone does not contain them.

## Attribution and scope

Keep [third-party notices](public/notices.txt), the upstream licence and the generated JSZip and pako notice with the build. The player serves them at `/notices.txt`, `/jsspeccy/COPYING` and `/jsspeccy/jsspeccy.js.LICENSE.txt`.

The Sinclair firmware and firmware content in the tape loaders retain their own copyright. Thanks to Amstrad. See the [historical distribution correspondence](https://github.com/rpmfusion/fuse-emulator-roms/blob/master/rom-distribution.txt). Users supply their own games. The JSSpeccy licence alone grants no rights to other games, imagery or recordings.
