import {usePractice} from "../controls/Practice"
import {ControlList,controlsHeading,usePad} from "../controls/Controller"
import {PlayerBar, type Controls} from "../controls/PlayerBar"
import {Enhancements,useFeatures} from "../controls/PlayerOptions"
import {defaults} from "../controls/preferences"
import {GuideButton} from "../guides/GuideButton"
import {EnhancementNotes} from "../guides/ManualIntro"
import {PracticeMenu} from "../controls/Practice"
import { useMemo, useEffect, useRef, useState } from "react"
import { playerLabel, playerLabels, validatePackage, type Enhancement } from "./package"
import { attachSmooth } from "./edge-scale"

type Machine = Controls & {
  toggleFullscreen(): void
  exit(): void
  onReady(callback: () => void): void
  loadSnapshotFromStruct(snapshot: object): void
}

declare global {
  interface Window {
    ReplayEnhanced?: (element: HTMLElement, options: {
      autoStart: boolean; machine: number; sandbox: boolean; uiEnabled: boolean
      autoLoadTapes: boolean; openUrl?: string
      addresses: readonly number[]
      onRestore?():void
      onSample(bytes: number[]): void
      onAudio?(bytes: number[], left: Float32Array, right: Float32Array,position?:import('./presentation').AudioPosition): void
    }) => Machine
  }
}

type Source = { snapshot: () => object; tape?: never } | { tape: File; snapshot?: never }

export function EnhancementPlayer<State>({ game, snapshot, tape, close, identity }:
  Source & { game: Enhancement<State>; close: () => void; identity?:string }) {
  const practice=usePractice(game.practice)
  const {border}=useFeatures(snapshot ? "demo-"+game.title : identity)
  const [prefs,setPrefs]=useState(defaults)
  const [run,restart]=useState(0)
  const muted=useRef(false)
  muted.current=prefs.muted
  const pad=usePad(game,tape?identity:game.title)
  const host = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const display=useRef<HTMLDivElement>(null)
  const [controls,setControls]=useState<Controls>()
  const readings = useRef<HTMLOutputElement>(null)
  const selected = useRef(0)
  const paintSelection = useRef<(index:number)=>void>(()=>{})
  const [guide,setGuide]=useState(true)
  const [sound,setSound]=useState(false)
  const soundOn=useRef(false)
  soundOn.current=sound
  const [view, setView] = useState(0)
  const [ready, setReady] = useState(false)
  const [smoothReady,setSmoothReady]=useState(false)
  const [error, setError] = useState("")
  const views=useMemo(()=>[{label:"Smooth"} as const,...game.views.filter(v=>v.label==="Retro")],[game])
  const labels = playerLabels.slice(0,views.length+1)
  const enabled=(index:number)=>index===0 || (index===1?smoothReady:ready)

  function focus() { host.current?.querySelector<HTMLElement>('[tabindex]')?.focus() }
  function switchView(index: number) {
    paintSelection.current(index)
    selected.current = index
    setView(index)
  }

  useEffect(() => {
    setReady(false)
    setControls(undefined)
    setError("")
    const target = host.current!
    const layers = stage.current!.querySelectorAll<HTMLCanvasElement>(":scope > canvas")
    const script = document.createElement("script")
    let machine: Machine | undefined
    let audio: ReturnType<NonNullable<typeof game.createAudio>> | undefined
    let active = true
    let loaded = false
    let available = false
    let failed = false
    let smooth: ReturnType<typeof attachSmooth>
    const url = tape && URL.createObjectURL(tape)

    function showOriginal() {
      if (!available) return
      available = false
      setReady(false)
      if (readings.current) readings.current.value = ""
    }
    function fail() {
      failed = true
      showOriginal()
      setError("Game-specific graphics unavailable.")
    }
    function start() {
      if (!active) return
      validatePackage(game)
      const renderers: ((state: State) => void)[] = []
      try {
        views.forEach((v, i) => renderers.push(v.label==="Smooth" ? ()=>{} : v.create(layers[i].getContext("2d")!)))
        audio = game.createAudio?.()
      } catch { fail() }
      let latest: State | undefined
      paintSelection.current = index => {
        const layer=views[index-1]
        smooth?.select(index)
        if (available && latest!==undefined && layer && layer.label!=="Smooth" && layer.drawOnDemand) {
          try { renderers[index-1](latest) } catch { fail() }
        }
      }
      machine = window.ReplayEnhanced!(target, {
        autoStart: true, machine: game.machine, sandbox: true, uiEnabled: false,
        autoLoadTapes: !!url, openUrl: url && url + "#file.tap",
        addresses: game.addresses,
        onSample(bytes) {
          if (!active || !loaded || failed) return
          if(views.length===1 && views[0].label==="Smooth")return
          try {
            const state = game.decode(bytes)
            if (state === undefined) return showOriginal()
            latest = state
            renderers.forEach((draw,i)=>{
              const layer=views[i]
              if (layer.label!=="Smooth" && (!layer.drawOnDemand || selected.current===i+1)) draw(state)
            })
            if (readings.current && game.describe) readings.current.value = game.describe(state)
            if (!available) {
              available = true
              setReady(true)
            }
          } catch { fail() }
        },
        onAudio(bytes,left,right) {
          if(muted.current){left.fill(0);right.fill(0);return}
          const layer = soundOn.current ? views[1] : undefined
          if (!active || !available || failed || !layer || layer.label==="Smooth") return
          try {
            const state = game.decode(bytes)
            if (state !== undefined) audio?.process(state, layer.label, left, right)
          } catch { fail() }
        },
      })
      machine.onReady(() => {
        if (!active) return
        if (snapshot) machine!.loadSnapshotFromStruct(snapshot())
        const source=target.querySelector("canvas")
        if(source)smooth=attachSmooth(source,layers[0],()=>setSmoothReady(false))
        setSmoothReady(!!smooth)
        setControls(machine)
        loaded = true
        paintSelection.current(selected.current)
        focus()
      })
    }
    if (window.ReplayEnhanced) start()
    else {
      script.src = "/jsspeccy/enhanced.js"
      script.onload = start
      script.onerror = () => setError("Player unavailable. Check the emulator setup.")
      document.head.append(script)
    }
    return () => {
      active = false
      smooth?.dispose()
      paintSelection.current = ()=>{}
      script.onload = script.onerror = null
      script.remove()
      machine?.exit()
      target.replaceChildren()
      if (url) URL.revokeObjectURL(url)
      audio?.dispose?.()
    }
  }, [game, snapshot, tape, views,run])

  const help=<>
    <h2>{game.title}</h2>
    <p>{game.description}</p>
    {game.guideSections?.map(([heading,copy])=><section key={heading}><h3>{heading}</h3><p>{copy}</p></section>)}
    <h3 className="manual-keys">{controlsHeading(pad)}</h3>
    <ControlList pad={pad}/>
    {game.tip && <p>{game.tip}</p>}
    <EnhancementNotes guide={game}/>
  </>
  return <main className={guide?"player":"player wide"}>
    <div>
      <div className="display" ref={display} data-view={labels[enabled(view)?view:0]}>
        <div className="console-frame">
          <PlayerBar stage={display} machine={controls} title={game.title} mode={labels[view]} pad={pad}
            key={run} restart={()=>restart(r=>r+1)}
            options={{preferences:prefs,border,enhanced:true,update:next=>{
              setPrefs(next)
              if(view!==2)switchView(Number(next.polished))
            }}}
            snapshotVersion={game.snapshotVersion} practice={practice} tape={tape} close={close} focus={focus}/>
          <div className="demo-stage" data-border={border.shown?"on":"off"} ref={stage} onClick={focus}>
            <div className="screen" ref={host}/>
            {views.map((v,i) => <canvas key={v.label} hidden={!enabled(i+1) || view !== i+1}
              width={v.label==="Smooth"?640:v.width} height={v.label==="Smooth"?480:v.height} aria-label={playerLabel(labels[i+1])+" view"}
              style={{imageRendering: v.label!=="Smooth" && v.pixelated ? "pixelated" : "auto"}}/>)}
          </div>
          <Enhancements graphics={view===2} sound={game.createAudio?sound:undefined} enabled={ready} focus={focus}
            change={name=>name==="sound"?setSound(!sound):switchView(view===2?Number(prefs.polished):2)}>
            <GuideButton visible={guide} toggle={()=>setGuide(!guide)} focus={focus}>{help}</GuideButton>
            {practice && controls?.setPractice && <PracticeMenu {...practice} focus={focus}/>}
          </Enhancements>
        </div>
      </div>
    </div>
    <aside hidden={!guide}>
      {help}
      {game.describe && <output ref={readings} aria-live="off">Loading…</output>}
      {error && <p role="alert">{error}</p>}
    </aside>
  </main>
}
