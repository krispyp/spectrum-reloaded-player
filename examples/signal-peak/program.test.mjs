import { test } from "node:test"
import assert from "node:assert/strict"
import { makeTape } from "./program.ts"
import { identifyTape } from "../../src/tapes/identifyTape.ts"

test("Signal Peak has two valid TAP blocks and starts at BASIC line 10", async () => {
  const tape = makeTape()
  const bytes = new Uint8Array(await tape.arrayBuffer())
  const word = i => bytes[i] + 256 * bytes[i+1]
  const header = word(0)
  assert.equal(header, 19)
  assert.equal(bytes[2], 0)
  assert.equal(bytes[3], 0)
  assert.equal(word(16), 10)
  const data = header + 2
  assert.equal(bytes[data+2], 255)
  assert.equal(word(14), word(data)-2)
  assert.equal(data + 2 + word(data), bytes.length)
  for (const start of [0, data]) {
    const block = bytes.slice(start+2, start+2+word(start))
    assert.equal(block.reduce((xor, byte) => xor ^ byte, 0), 0)
  }
  const {fingerprint} = await identifyTape(tape)
  assert.match(fingerprint, /^[a-f0-9]{64}$/)
  assert.equal((await identifyTape(makeTape())).fingerprint, fingerprint)
})
