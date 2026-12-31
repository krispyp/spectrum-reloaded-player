import { playerLabels } from "../enhancements/package"
import {PlayerBar, type Controls} from "./PlayerBar"
import {ControlList,controlsHeading,usePad} from "./Controller"
import { Enhancements } from "./PlayerOptions"
import { GuideButton } from "../guides/GuideButton"
import {EnhancementNotes,ManualIntro} from "../guides/ManualIntro"
import { useEffect, useLayoutEffect, useRef, useState } from "react"

import {compatibilityModel,readGame,saveGameSettings,type GameProfile,type GameSettings} from "./preferences"
import { soundFilters } from "./soundFilters"
import type { TapeProps } from "../tapes/identifyTape"

import type { GameGuide } from "../guides/guides"
import type { Presentation, Layer } from "../enhancements/presentation"
import { attachSmooth } from "../enhancements/edge-scale"
import { PracticeMenu, usePractice } from "./Practice"
type Emulator = Partial<Controls> & {
  exit(): void; onReady(callback: () => void): void
}
declare global {
  interface Window {
    JSSpeccy?: (target: HTMLElement, options: {
      machine: number; zoom: number; autoStart: boolean; autoLoadTapes: boolean
      openUrl: string; uiEnabled: boolean; sandbox: boolean
    }) => Emulator
  }
}

export function Player({ fullscreen, tape, realTime, close, identity, error, guide:matched, presentation:art,profile }: TapeProps & { guide?: GameGuide; presentation?: Presentation;profile?:GameProfile }) {
  const automatic = matched?.machine ?? 128
  const [game,setGame]=useState(()=>readGame(identity,profile))
  const {preferences,features}=game
  const [sessionOnly,setSessionOnly]=useState(!identity)
  const model=game.model==="128K"?128:48
  const guide = model===automatic ? matched : undefined
  const compatibility=game.model===compatibilityModel
  const presentation = guide ? art : undefined
  const pad=usePad(matched,identity,{pads:game.pads,update:pads=>change({...game,pads}),sessionOnly})
  const host = useRef<HTMLDivElement>(null)
  const emulator = useRef<Emulator | null>(null)
  const [run, setRun] = useState(0)
  const [controls,setControls]=useState<Controls>()
  const [sidebar,setSidebar]=useState<HTMLDivElement|null>(null)
  const Companion=presentation?.Companion
  const [sample,setSample]=useState<readonly number[]>([])
  const labels = presentation?.labels ?? playerLabels.slice(0,2)
  const layer = useRef<HTMLCanvasElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const [fullscreenDenied,setFullscreenDenied]=useState(false)
  useLayoutEffect(()=>{
    if(fullscreen)void stage.current?.requestFullscreen().catch(()=>setFullscreenDenied(true))
  },[fullscreen])
  const effect = useRef<Layer | null>(null)
  const extended=presentation?.border==="extended"
  const sound=useRef(game)
  sound.current=game
  const view=presentation && features.graphics ? 2 : Number(preferences.polished)
  const [ready, setReady] = useState(false)
  const practiceSettings=usePractice(matched?.practice)
  const practice=guide ? practiceSettings : undefined
  const [failed, setFailed] = useState(false)
  function change(next:GameSettings){
    if(next.model!==game.model)restart()
    if(identity)try {saveGameSettings(identity,next);setSessionOnly(false)} catch {setSessionOnly(true)}
    setGame(next)
  }
  function toggle(key:keyof typeof features){
    change({...game,features:{...features,[key]:!features[key]}})
  }
  function restart() {
    setSample([])
    setFailed(false)
    setControls(undefined)
    setReady(false)
    setRun(run+1)
  }
  useEffect(()=>{if(ready)effect.current?.select(view)},[ready,view])
  useEffect(()=>{if(ready)effect.current?.sound?.(features.sound)},[ready,features.sound])
  useEffect(()=>{if(ready)effect.current?.music?.(features.music)},[ready,features.music])
  const focus = () => host.current?.querySelector<HTMLElement>('[tabindex]')?.focus()
  useEffect(() => {
    const target = host.current!
    const url = URL.createObjectURL(tape)
    // JSSpeccy selects its file parser by suffix. The fragment stays local.
    const options = {
      machine: model, tapeAutoLoadMode: guide?.tapeAutoLoadMode, compatibility48: compatibility, zoom: 2, autoStart: true, autoLoadTapes: realTime || !preferences.manual, tapeTrapsEnabled: !realTime,
      openUrl: url + (/\.tzx$/i.test(tape.name) ? '#file.tzx' : '#file.tap'), uiEnabled: false, sandbox: true
    }
    const script = document.createElement("script")
    let started=false
    let typing: ReturnType<NonNullable<Presentation["keyboard"]>> | undefined
    let audio=presentation?.observeAudio
    const filters=soundFilters()
    let lastMode=""
    function start() {
      const runtime = window.ReplayEnhanced
      if (runtime) typing=presentation?.keyboard?.(target)
      const machine: Emulator = runtime
        ? runtime(target, {...options, addresses:presentation?.addresses ?? [],
          onRestore(){filters.reset();effect.current?.reset?.();setSample([])},
          onAudio:(bytes,left,right,position)=>{
            try { audio?.(bytes.slice(),left.slice(),right.slice()) } catch { audio=undefined }
            if(emulator.current!==machine)return
            const active=effect.current
            // Filter only native samples. Independent enhanced music is mixed afterwards.
            const {preferences:prefs,features}=sound.current
            const mode=prefs.muted?"Off":active?.sound && features.sound?"Enhanced":prefs.soundMode
            if(mode!==lastMode)filters.reset()
            lastMode=mode
            if(mode==="Polished" || mode==="Modern")filters.process(left,right,prefs)
            try { active?.mixAudio?.(bytes,left,right,position) }
            catch { if(active)active.mixAudio=undefined }
            if(prefs.muted){left.fill(0);right.fill(0)}
          },
          onSample(bytes) {
            if(emulator.current!==machine)return
            typing?.frame()
            if(presentation?.Companion && (presentation.companionReady?.(bytes) ?? true)){
              setSample(last=>last.length===bytes.length && last.every((v,i)=>v===bytes[i]) ? last : bytes.slice())
            }
            effect.current?.sample?.(bytes)
            if(!started && machine.control && emulator.current===machine){
              started=true
              setControls(machine as Controls)
            }
          }})
        : window.JSSpeccy!(target, options)
      emulator.current = machine
      machine.onReady(async () => {
        if (emulator.current !== machine) return
        if (!document.querySelector("dialog[open], .play-guide:focus-within")) focus()
        const canvas = target.querySelector("canvas")
        if (canvas && layer.current) {
          try {
            const attach=presentation?.prepare ? await presentation.prepare(tape) : presentation?.attach
            if(emulator.current!==machine || !layer.current)return
            if(!runtime && presentation?.addresses?.length)throw Error("Missing sample source")
            effect.current=attach ? attach(canvas,layer.current)
              : attachSmooth(canvas,layer.current,()=>setReady(false)) ?? null
            setReady(!!effect.current)
          } catch { if(emulator.current===machine)setFailed(true) }
        }
      })
    }
    if (!window.ReplayEnhanced) {
      script.src = "/jsspeccy/enhanced.js"
      script.onload = start
      script.onerror = () => { setFailed(true); start() }
      document.head.append(script)
    } else start()
    return () => {
      typing?.dispose()
      script.onload = script.onerror = null
      script.remove()
      effect.current?.dispose()
      effect.current = null
      emulator.current?.exit()
      emulator.current = null
      target.replaceChildren()
      URL.revokeObjectURL(url)
    }
  }, [tape, realTime, run, model, presentation, guide?.tapeAutoLoadMode, compatibility])


  const help=guide && <>
    <h2>{guide.title}</h2>
    <ManualIntro guide={guide}/>
    {guide.manual && <h3 className="manual-keys">{controlsHeading(pad)}</h3>}
    <ControlList pad={pad}/>
    {guide.tip && <p>{guide.tip}</p>}
    <EnhancementNotes guide={guide}/>
  </>
  return <main className={"player"+(guide && features.guide?"":" wide")}>
    <div>
      <div className="display" ref={stage} data-model={model} data-view={ready?labels[view]:"Original"}>
        <div className="console-frame">
          <PlayerBar key={run} stage={stage} machine={controls} tape={tape} saveSuffix={compatibility?"-48-compat":model===automatic?"":"-"+model} pad={pad}
            title={guide?.title??tape.name} mode={labels[view]} close={close} focus={focus}
            practice={practice} restart={restart} sidebar={sidebar}
            tapeOptions={{identity,knownTitle:matched?.title,game,profile,change}}
            companion={Companion && <Companion sample={sample} focusGame={focus}/>}/>
          <div className="demo-stage" data-border={features.border?"on":"off"} onClick={focus}>
            <div className="screen" ref={host}/>
            <canvas key={model} hidden ref={layer} width={640} height={480}
              data-extended={extended && view===2 ? "" : undefined}
              aria-label={presentation?.canvasLabel ?? "Original+ view"}/>
          </div>
          {presentation && <Enhancements graphics={features.graphics}
            sound={effect.current?.sound ? features.sound : undefined}
            music={effect.current?.music ? features.music : undefined}
            enabled={ready} focus={focus} change={toggle}>
            {guide && <GuideButton visible={features.guide} toggle={()=>toggle("guide")} focus={focus}>{help}</GuideButton>}
            {practice && controls?.setPractice && <PracticeMenu {...practice} focus={focus} restart={restart}/>}
          </Enhancements>}
        </div>
        {fullscreenDenied && <p role="status" className="hint">Couldn?t start in fullscreen. Try Fullscreen in the toolbar.</p>}
        {error && <p role="alert">{error}</p>}
        {failed && <p role="alert">Some player features are unavailable. Original playback is still available.</p>}
        {matched && !guide && <p className="hint">Enhancements need the {automatic}K model. Choose {automatic}K in Game settings and reload the game.</p>}
        {sessionOnly && <p className="hint">Game settings apply only to this session.</p>}
        {realTime && <p className="hint">This tape loads automatically at Spectrum speed. Loading can take several minutes.</p>}
        {!realTime && preferences.manual && <p className="hint">Manual loading is on. {model===128 ? "Select Tape Loader and press Enter." : 'Press J, then Ctrl+P twice for LOAD "". Press Enter.'}</p>}
        {preferences.muted && <p className="hint">Sound is muted in Settings.</p>}
      </div>
    </div>
    {guide && <aside hidden={!features.guide} className={guide.help?"with-guide":undefined}>
      {guide.help ? <><h2>{guide.title}</h2><div ref={setSidebar}/></> : help}
    </aside>}
  </main>
}
