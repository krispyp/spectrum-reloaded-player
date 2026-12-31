# Set up the player

These steps were tested in Windows PowerShell with Node.js 24.11.1. Run everything from the folder containing `package.json`. The first install needs access to npm and the original JSSpeccy release unless you have both cached.

## First run

```powershell
node --version
npm --version
Get-Command tar.exe
npm ci
.\scripts\setup-emulator.ps1
npm run dev
```

The installer checks the original archive's SHA-256 and prepares the local 48K and 128K runtime. It keeps generated files under `public/jsspeccy/`. Do not edit or commit that folder. To reuse a downloaded upstream archive, replace the setup command with

```powershell
.\scripts\setup-emulator.ps1 -archive "C:\Downloads\jsspeccy-3.2.zip"
```

To compile the emulator from the included editable sources instead, follow [EMULATOR.md](../EMULATOR.md). Both routes need the same firmware and loader inputs.

Open [the player](http://localhost:5174/) or [Signal Peak](http://localhost:5174/examples/signal-peak/). Leave the terminal running. Stop the server with Ctrl+C. On later visits run `npm run dev`. Repeat `npm ci` when the lockfile changes.

## Verify a change

| Command | What to expect |
| --- | --- |
| `npm run test:unit` | Node tests for the controls, graphics and emulator files. Run setup first. |
| `npx tsc -p examples/signal-peak` | Type checks the tutorial against the player. No output on success. |
| `npm run build` | Checks TypeScript and writes the production player to `dist/`. |
| `npm run preview` | Serves the latest build on port 4174. Rebuild after edits. |

Run the preview through its server. Opening the HTML directly from disk does not provide the worker and asset URLs the emulator expects.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Port 5174 is busy | Stop the previous dev server, or use `npm run dev -- --port 5190` and substitute that port in the links. |
| Missing or unexpected emulator files | Check the archive version and rerun setup. Investigate any extra files in `public/jsspeccy/` before removing anything. |
| A game opens without enhancements | Use localhost or HTTPS for browser hashing. Check the TAP edition and the model in Settings. A TZX or altered TAP has a different identity. |
| A ZIP fails | Try extracting the tape first. The player accepts archives up to 10 MB and individual tapes up to 2 MB. Encrypted entries are unsupported. |
| A save seems missing | Return to the same browser profile, hostname and port. Development and preview have separate storage. |
| The example opens the ordinary player | Use the development server and include the trailing slash in `/examples/signal-peak/`. The example is excluded from production. |

If you report a problem, follow the [privacy checklist](../CONTRIBUTING.md#report-a-problem).
