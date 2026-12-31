import { playerLabels } from "../package"
import type { Presentation } from "../presentation"
import { sherlockCompanion } from "./Casebook"
import { prepareSherlock } from "./illustrations"
import { sherlockKeyboard } from "./keyboard"

export const sherlockPresentation: Presentation = {
  keyboard: sherlockKeyboard,
  ...sherlockCompanion,
  labels: playerLabels,
  prepare: prepareSherlock,
  canvasLabel: "Sherlock illustrations"
}
