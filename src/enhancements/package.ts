import type { GameGuide } from "../guides/guides"

// Preserve renderer indices for existing artwork and private replay tools.
export const graphicsOrder=["Original","Smooth","Retro","Modern"] as const
export const playerLabels=["Original","Polished","Enhanced"] as const
export const playerLabel = (mode:string) => mode==="Polished" ? "Original+" : mode
export type View = Exclude<typeof graphicsOrder[number],"Original">

export interface Enhancement<State> extends GameGuide {
  guideSections?: [string,string][]
  snapshotVersion?: number
  addresses: readonly number[]
  // Return undefined while the program is loading or the scene is unsupported.
  decode(bytes: readonly number[]): State | undefined
  describe?(state: State): string
  views: readonly ({label:"Smooth"} | {
    label: Exclude<View,"Smooth">
    width: number
    height: number
    pixelated?: boolean
    // Stateless layers may skip hidden frames and repaint on selection.
    drawOnDemand?: boolean
    create(ctx: CanvasRenderingContext2D): (state: State) => void
  })[]
  // Optional per-session processor. Modify stereo samples in place.
  createAudio?(): {
    process(state: State, view: View, left: Float32Array, right: Float32Array): void
    dispose?(): void
  }
}

export function validatePackage<State>(game: Enhancement<State>) {
  if (!game.views.length || new Set(game.views.map(v => v.label)).size !== game.views.length)
    throw Error('Expected distinct enhancement views for ' + game.title)
  if (game.addresses.some(a => !Number.isInteger(a) || a < 0 || a > 0xffff))
    throw Error('Invalid Spectrum address for ' + game.title)
}
