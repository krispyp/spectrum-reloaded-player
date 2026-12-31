import { playerLabels } from "../package"
import type { Presentation } from "../presentation"
import { attachDiver, playerAddresses, swimmingTable } from "./scuba-dive"
import { scubaAudio } from "./scuba-audio"

export const scubaPresentation: Presentation = {
  audio:"sound-and-music",
  labels: playerLabels,
  addresses: playerAddresses,
  description: "Dive into Moonlight Bay with a night soundscape and arrangements of Satie and Debussy. Turn Sound and Music off for the original audio.",
  async prepare(tape) {
    const table = swimmingTable(new Uint8Array(await tape.arrayBuffer()))
    return (canvas, layer) => {
      const frames = attachDiver(canvas, layer, table)
      const audio = scubaAudio()
      return {
        ...frames,
        ...audio,
        reset() {
          frames.reset()
          audio.reset()
        }
      }
    }
  }
}
