import { observeFrames, type Presentation } from "../../src/enhancements/presentation"
import { playerLabels } from "../../src/enhancements/package"
import { smoothFrame } from "../../src/enhancements/edge-scale"
import { paintValley } from "./valley"

const addresses = [32768]

export const signalPeak: Presentation = {
  addresses,
  labels: playerLabels,
  canvasLabel: "Signal Peak beacon",
  attach(source, layer) {
    const out = layer.getContext("2d")!
    const smooth = smoothFrame(out)
    const valley = paintValley()
    let view = 0

    return observeFrames(source, layer, addresses, {
      select(index) {
        view = index
        layer.width = index === 1 ? 640 : 320
        layer.height = index === 1 ? 480 : 240
        layer.style.imageRendering = index === 1 ? "auto" : "pixelated"
      },
      draw({ image, bytes }) {
        if (view === 1) {
          smooth(image)
        } else {
          const signal = bytes[0]
          if (signal !== 160 && signal !== 161) {
            layer.hidden = true
            return
          }
          // Keep the original border and both live text rows.
          out.putImageData(image, 0, 0)
          out.drawImage(valley[signal - 160], 32, 24)
          for (const y of [48, 168]) out.putImageData(image, 0, 0, 32, y, 256, 8)
        }
        layer.hidden = false
      }
    })
  }
}
