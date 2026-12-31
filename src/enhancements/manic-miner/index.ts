import { playerLabels } from "../package"
import type { Presentation } from "../presentation"
import { prepareTitle } from "./miner-title"
import { minerMusic, musicAddresses } from "./music/player.mjs"

export const minerPresentation: Presentation = {
  audio:"sound",
  labels: playerLabels,
  addresses: musicAddresses,
  canvasLabel: "Manic Miner preview",
  description: "Enhanced adds animated caverns, a tracker piano on the title screen and an orchestral and electronic score during play.",
  async prepare(tape) {
    const bytes = new Uint8Array(await tape.arrayBuffer())
    const [{ attachCavern }] = await Promise.all([import("./manic-miner"), prepareTitle()])
    return (source, layer) => {
      const frames = attachCavern(source, layer)
      const music = minerMusic(bytes)
      return {
        ...frames,
        mixAudio: music.mixAudio,
        sound: music.select,
        reset() {
          frames.reset()
          music.reset()
        }
      }
    }
  }
}
