import { createRoot } from "react-dom/client"
import { Player } from "../../src/controls/Player"
import type { GameGuide } from "../../src/guides/guides"
import { identifyTape } from "../../src/tapes/identifyTape"
import { makeTape } from "./program"
import { signalPeak } from "./index"
import "../../src/styles/player-base.css"
import "../../src/styles/console.css"
import "../../player.css"

const root = createRoot(document.getElementById("root")!)

async function play() {
  const tape = makeTape()
  const { fingerprint } = await identifyTape(tape)
  const guide: GameGuide = {
    title: "Signal Peak",
    fingerprints: fingerprint ? [fingerprint] : [],
    machine: 128,
    description: "Send a signal across the valley. Watch the lamp at the top of the mast.",
    controls: [["Space", "Hold to light the beacon"]],
    gamepad: { b0: "Space" },
    tip: "Turn Graphics off to see the BASIC program. The star changes from red to yellow. Turn Graphics back on to see the same signal in the mountains."
  }
  // This page supplies its own known program. It never accepts a stranger's tape.
  root.render(<Player tape={tape} identity={fingerprint} guide={guide}
    profile={{ machine: guide.machine, extended: false, guide }} presentation={signalPeak}
    close={menu} />)
}

function menu() {
  root.render(<main className="loader"><section>
    <h1>Signal <span>Peak</span></h1>
    <p>Try a live enhancement with a tiny Spectrum BASIC program.</p>
    <button onClick={play}>Start example</button>
    <p className="hint">Hold Space to light the beacon. No tape required.</p>
    <a href="/" style={{color:"#bfe8ff"}}>Open the tape player</a>
  </section></main>)
}

menu()
