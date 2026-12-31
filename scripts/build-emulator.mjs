// Run through npm with the pinned v3.2 ZIP. Only its firmware and tape loaders
// enter this build. JavaScript and WASM come from the editable upstream tree.
import { execFileSync } from "node:child_process"
import { createHash } from "node:crypto"
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { baseFiles } from "./emulator/distribution.mjs"

const root = fileURLToPath(new URL("../", import.meta.url))
const source = join(root, "vendor/jsspeccy")
const archive = resolve(process.argv[2] ?? join(tmpdir(), "jsspeccy-3.2.zip"))
const digest = createHash("sha256").update(readFileSync(archive)).digest("hex")
if (digest !== "5434b5565da96a05089491f722c8fbcd8b3b70ab0277746309d2ee1db1fdbcb9")
  throw Error("Expected the original JSSpeccy 3.2 ZIP")

const cwd = mkdtempSync(join(tmpdir(), "jsspeccy-source-"))
const run = (command, ...args) => execFileSync(command, args, { cwd, stdio: "inherit" })
const node = (...args) => run(process.execPath, ...args)
try {
  for (const file of ["generator","runtime","package.json","package-lock.json","webpack.config.js","asconfig.json","tsconfig.json"])
    cpSync(join(source, file), join(cwd, file), { recursive: true })
  mkdirSync(join(cwd, "build"))
  mkdirSync(join(cwd, "dist/jsspeccy"), { recursive: true })
  node(process.env.npm_execpath, "ci", "--include=dev", "--ignore-scripts", "--no-audit", "--no-fund")
  node("generator/gencore.js", "generator/core.ts.in", "build/core.ts")
  node("node_modules/assemblyscript/bin/asc", "build/core.ts", "--target", "release")
  // The pinned webpack uses legacy build hashes. Limit the flag to this child.
  node("--openssl-legacy-provider", "--input-type=module", "-e", `
    import webpack from "webpack"
    import config from "./webpack.config.js"
    webpack(config, (error, stats) => {
      if (error) throw error
      if (stats.hasErrors()) throw Error(stats.toString())
    })
  `)
  cpSync(join(source, "COPYING"), join(cwd, "dist/COPYING"))
  const inputs = baseFiles.filter(name => /^(roms|tapeloaders)\//.test(name))
  run("tar.exe", "-xf", archive, "-C", "dist", ...inputs.map(name => "jsspeccy/" + name))
  run("tar.exe", "-cf", "inputs.tar", "-C", "dist", "COPYING", "jsspeccy")
  node(join(root, "scripts/emulator/install.mjs"), "inputs.tar")
} finally {
  rmSync(cwd, { recursive: true, force: true })
}
