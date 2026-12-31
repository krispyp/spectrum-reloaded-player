import { useEffect, useRef, useState } from "react"
import { createRoot } from "react-dom/client"
import { PlayTape, gameTitles } from "./src/enhancements/registry"
import { identifyTape, type TapeProps } from "./src/tapes/identifyTape"
import "./src/styles/player-base.css"
import "./src/styles/console.css"
import "./player.css"

function PlayerApp() {
  const [playing,setPlaying] = useState<Omit<TapeProps,"close">>()
  const [choices,setChoices] = useState<File[]>([])
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState("")
  const picker = useRef<HTMLInputElement>(null)
  const load = useRef<HTMLButtonElement>(null)
  const title = playing && ((playing.identity && gameTitles.get(playing.identity)) || playing.tape.name)

  useEffect(() => {
    document.title = title ? title + " · Spectrum Reloaded Player" : "Spectrum Reloaded Player"
    if (!playing) load.current?.focus({preventScroll:true})
  }, [playing,title])

  async function open(file:File) {
    setError("")
    setBusy(true)
    try {
      if (!window.JSSpeccy) throw Error("The emulator didn’t load. Refresh the page and try again.")
      const files = /\.zip$/i.test(file.name) ? await (await import("./src/tapes/archive")).readArchive(file) : [file]
      if (files.length > 1) {
        setChoices(files)
        return
      }
      const tape = files[0]
      const {fingerprint,realTime} = await identifyTape(tape)
      setChoices([])
      setPlaying({tape,identity:fingerprint,realTime,
        error:fingerprint ? undefined : "Tape recognition is unavailable. Use localhost or HTTPS for enhancements."})
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not open this file.")
    } finally {
      setBusy(false)
    }
  }

  if (playing) return <PlayTape {...playing} close={()=>setPlaying(undefined)}/>

  return <main className="loader">
    <section>
      <img className="player-logo" src="/spectrum.svg" alt="" width="104" height="104"/>
      <h1>Spectrum Reloaded <span>Player</span></h1>
      <p>Choose a ZX Spectrum tape from your device. Matching games start with enhancements automatically.</p>
      <input hidden ref={picker} type="file" accept=".tap,.tzx,.zip" onChange={event=>{
        const file=event.target.files?.[0]
        event.target.value=""
        if (file) void open(file)
      }}/>
      {choices.length ? <div className="choices">
        <h2>Choose a tape</h2>
        {choices.map((file,index)=><button className="secondary" key={index} disabled={busy}
          onClick={()=>open(file)}>{file.name}</button>)}
        <button disabled={busy} onClick={()=>{setChoices([]);setError("")}}>Cancel</button>
      </div> : <>
        <button ref={load} disabled={busy} onClick={()=>picker.current?.click()}>{busy?"Opening…":"Load tape"}</button>
        <p className="hint">TAP, TZX or ZIP · Your files stay on this device.</p>
      </>}
      {error && <p role="alert">{error}</p>}
    </section>
    <footer>
      © 2026 krispyp · JSSpeccy 3 by Matt Westcott<br/>
      You may redistribute and modify the Player under <a href="/jsspeccy/COPYING">GPLv3 only</a>.
      {" "}No warranty. <a href="/notices.txt">Third-party notices</a>
    </footer>
  </main>
}

createRoot(document.getElementById("root")!).render(<PlayerApp/>)
