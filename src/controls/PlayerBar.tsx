import { playerLabel } from "../enhancements/package"
import { SettingsFields, SoundSelector, type Options } from "./PlayerOptions"
import {atDefaults,experimentalSound,gameDefaults,type Model} from "./preferences"
import {SettingsHeading,TapeSettings,tapeFields,type TapeOptions} from "./TapeSettings"
import {PlayerIcon} from "./PlayerIcon"
import {visiblePicture} from "./ScreenBorder"
import {useEffect, useRef, useState, type RefObject} from "react"
import {fingerprintTape} from "../tapes/identifyTape"
import {createPortal} from "react-dom"
import {PlayGuidePanel} from "../guides/PlayGuidePanel"
import type {ReactNode} from "react"
import {DialogFooter} from "./DialogFooter"
import {PadInput,PadButton,PadPanel,type Pad} from "./Controller"
import {type Settings,type usePractice} from "./Practice"

export type Controls = {
  gamepad?(rows:Uint8Array,stick:number):void
  control(action:"pause"|"resume"|"save"|"load", state?:unknown): Promise<unknown>
  setPractice?(options:{release:string;[key:string]:boolean|number|string}):void
  history():unknown
}
type Save = {state:unknown; settings?:Settings; time:number}

async function slot(key:string, save?:Save):Promise<Save|undefined> {
  return new Promise((resolve,reject)=>{
    const open=indexedDB.open("spectrum-replay",1)
    open.onupgradeneeded=()=>open.result.createObjectStore("states")
    open.onerror=()=>reject(open.error)
    open.onsuccess=()=>{
      const db=open.result
      const tx=db.transaction("states",save?"readwrite":"readonly")
      const store=tx.objectStore("states")
      const request=save?store.put(save,key):store.get(key)
      tx.oncomplete=()=>resolve(save??request.result)
      tx.onabort=()=>reject(tx.error)
      db.close()
    }
  })
}

function download(name:string,blob:Blob) {
  const link=document.createElement("a")
  link.download=name
  link.href=URL.createObjectURL(blob)
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),10000)
}

export function PlayerBar({stage,machine,title,tape,saveSuffix="",snapshotVersion,mode,close,focus,restart,practice,pad,sidebar,companion,options:demoOptions,tapeOptions}:{
  tapeOptions?:TapeOptions
  options?:Options
  companion?:ReactNode
  sidebar?:HTMLElement|null
  pad:Pad
  stage:RefObject<HTMLDivElement|null>; machine?:Controls; title:string; tape?:File; saveSuffix?:string; snapshotVersion?:number
  mode:string; close:()=>void; focus:()=>void; restart?:(keepView?:boolean)=>void
  practice?:ReturnType<typeof usePractice>
}) {
  const settings=practice?.settings
  const release=practice?.practice.release
  useEffect(()=>{
    if(release && settings)machine?.setPractice?.({...settings,release})
  },[machine,release,settings])
  const dialog=useRef<HTMLDialogElement>(null)
  const [panel,setPanel]=useState<"Settings"|"Tools"|"Controller">()
  useEffect(()=>{
    if(panel && !dialog.current?.open)dialog.current?.showModal()
  },[panel])
  const options=tapeOptions?tapeFields(tapeOptions):demoOptions
  const [pending,setPending]=useState<Model>()
  const alternative=tapeOptions?.game.model==="128K"?"48K":"128K"
  const [paused,setPaused]=useState(false)
  const [busy,setBusy]=useState(false)
  const [full,setFull]=useState(false)
  const [message,setMessage]=useState("")
  const [stalled,setStalled]=useState(false)
  useEffect(()=>{
    if(machine || !tapeOptions)return
    const timer=setTimeout(()=>setStalled(true),5000)
    return ()=>clearTimeout(timer)
  },[machine,!!tapeOptions])
  const [key,setKey]=useState("")
  const [saved,setSaved]=useState<Save>()
  const temporary=useRef(false)
  useEffect(()=>{
    let active=true
    async function read(){
      const id=tape?await fingerprintTape(await tape.arrayBuffer()):"demo-"+title+(snapshotVersion?"-v"+snapshotVersion:"")
      if(!active || !id)return
      const name="3.2-v1-"+id+saveSuffix
      const save=await slot(name)
      if(active){setKey(name);setSaved(save)}
    }
    read().catch(()=>{ /* Session saves still work without browser storage. */ })
    const update=()=>setFull(!!document.fullscreenElement)
    update()
    document.addEventListener("fullscreenchange",update)
    return ()=>{active=false;document.removeEventListener("fullscreenchange",update)}
  },[title,tape,snapshotVersion,saveSuffix])
  useEffect(()=>{
    if(!message)return
    const timer=setTimeout(()=>setMessage(""),3000)
    return ()=>clearTimeout(timer)
  },[message])

  async function toggle(open?:"Settings"|"Tools",returnFocus=true){
    if(!machine || busy)return
    setBusy(true)
    try{
      if(!open || !paused){
        await machine.control(paused?"resume":"pause")
        setPaused(!paused)
      }
      if(open){
        temporary.current=!paused
        setPanel(open)
      }else if(returnFocus) focus()
    }catch{setMessage("Player controls unavailable")}
    finally{setBusy(false)}
  }

  async function useTool(action:"save"|"load"|"screen"|"issue"){
    if(!machine || busy)return
    setBusy(true)
    try{
      if(action==="save"){
        const save={state:await machine.control("save"),settings,time:Date.now()}
        setSaved(save)
        setMessage("Saved for this session")
        if(key){
          try{await slot(key,save);setMessage("State saved")}
          catch{setKey("")}
        }
      }else if(action==="load" && saved){
        await machine.control("load",saved.state)
        if(saved.settings)practice?.change(saved.settings)
        setMessage("State loaded")
      }else{
        const screen=stage.current!.querySelector(".demo-stage")!
        const source=screen.querySelector<HTMLCanvasElement>(".screen canvas")!
        const layer=screen.querySelector<HTMLCanvasElement>(":scope > canvas:not([hidden])")
        const view=visiblePicture(screen,layer??source,action==="issue")
        const name=title+" - "+playerLabel(mode)+" - "+Date.now()
        if(action==="screen"){
          view.toBlob(blob=>{if(blob)download(name+".png",blob)})
        }else{
          const report={title,mode,key,settings,display:view.toDataURL(),original:source.toDataURL(),
            recent:machine.history(),state:await machine.control("save")}
          const json=JSON.stringify(report,(_,v)=>{
            if(!(v instanceof Uint8Array))return v
            let data=""
            for(let i=0;i<v.length;i+=8192)data+=String.fromCharCode(...v.subarray(i,i+8192))
            return btoa(data)
          })
          download(name+".replay.json",new Blob([json],{type:"application/json"}))
        }
      }
      dialog.current?.close()
    }catch{setMessage("Could not complete that action");dialog.current?.close()}
    finally{setBusy(false)}
  }

  return <div className="bar">
    {sidebar && pad.guide?.help && createPortal(
      <PlayGuidePanel guide={pad.guide} help={pad.guide.help} pad={pad} panel={companion}
        paused={paused} busy={busy} canPause={!!machine} focusGame={focus}
        togglePause={returnFocus=>toggle(undefined,returnFocus)}/>, sidebar)}
    <button className="secondary eject" title={tape?"Eject":"Exit demo"} onClick={close}><PlayerIcon name={tape?"eject":"exit"}/>{tape?"Eject":"Exit demo"}</button>
    {restart && <button className="secondary restart" title="Restart" onClick={()=>restart()}><PlayerIcon name="restart"/>Restart</button>}
    {!machine && stalled && tapeOptions && <button className="secondary" onClick={()=>tapeOptions.change({...tapeOptions.game,model:alternative})}>Reload as {alternative}</button>}
    {machine && <>
      {experimentalSound && options && !options.enhanced && <label className="live-sound" title="Compare sound modes">
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M5 11V4l9-2v8M5 7l9-2"/><ellipse cx="3" cy="12" rx="2" ry="1.7"/><ellipse cx="12" cy="10" rx="2" ry="1.7"/>
        </svg>
        <SoundSelector {...options} live={focus}/>
      </label>}
      <button className="secondary pause" data-active={paused} disabled={busy}
        onClick={()=>toggle()} title={paused?"Resume":"Pause"}><PlayerIcon name={paused?"resume":"pause"}/>{paused?"Resume":"Pause"}</button>
      <button aria-label="Tools" title="Tools" className="secondary tools-button" disabled={busy} aria-haspopup="dialog" onClick={()=>toggle("Tools")}><PlayerIcon name="tools"/>Tools</button>
      <button aria-label="Settings" title="Settings" className="secondary settings-button" disabled={busy} aria-haspopup="dialog" onClick={()=>toggle("Settings")}><PlayerIcon name="settings"/>Settings</button>
    </>}
    {machine && document.fullscreenEnabled && <button className="secondary expand" aria-label={full?"Exit fullscreen":"Fullscreen"}
      title={full?"Exit fullscreen":"Fullscreen"} onClick={()=>{
        focus()
        void (full?document.exitFullscreen():stage.current!.requestFullscreen()).catch(()=>setMessage("Fullscreen unavailable"))
      }}>
      <PlayerIcon name={full?"shrink":"expand"}/>{full?"Exit fullscreen":"Fullscreen"}
    </button>}
    {machine && <PadInput pad={pad} paused={paused} machine={machine} disabled={busy} notify={setMessage} toggle={()=>void toggle()}/>}
    <dialog ref={dialog} className={panel==="Controller"?"practice controller":"practice options"} aria-label={panel==="Controller"?"Controller":panel==="Tools"?"Game tools":"Game settings"}
      onKeyDown={e=>e.stopPropagation()} onKeyUp={e=>e.stopPropagation()}
      onCancel={e=>{if(busy)e.preventDefault()}}
      onClose={()=>{
        setPanel(undefined)
        setPending(undefined)
        if(temporary.current){void machine?.control("resume");setPaused(false)}
        focus()
      }}>
      {panel==="Controller" && <PadPanel pad={pad} done={()=>dialog.current?.close()}/>}
      {(!panel || panel==="Settings") && <>
      <small>Game paused</small>
      <SettingsHeading enhanced={!!tapeOptions?.profile}/>
      {tapeOptions && <TapeSettings pad={pad} openController={()=>setPanel("Controller")} options={tapeOptions} tape={panel==="Settings"?tape:undefined} pending={pending} selectModel={setPending}/>}
      {demoOptions && <SettingsFields {...demoOptions}/>}
      {machine && !tapeOptions && <PadButton pad={pad} open={()=>setPanel("Controller")}/>}
      <DialogFooter close={()=>dialog.current?.close()} disabled={busy}>
        {tapeOptions && <button className="secondary"
          disabled={busy || ((!pending || pending===tapeOptions.game.model) && atDefaults(tapeOptions.game,tapeOptions.profile))}
          onClick={()=>{
            const defaults=gameDefaults(tapeOptions.profile)
            const current=tapeOptions.game.model
            setPending(defaults.model)
            tapeOptions.change({...defaults,model:current})
            if(defaults.model!==current)dialog.current?.scrollTo(0,0)
          }}>Reset to defaults</button>}
      </DialogFooter>
      </>}
      {panel==="Tools" && <>
      <small>Game paused</small>
      <h2>Game tools</h2>
      <p>{saved?"Saved "+new Date(saved.time).toLocaleString()+". Saving replaces this point.":key?"One save per game and model in this browser.":"One save for this session."}</p>
      <div className="tool-grid">
        <button className="secondary" disabled={busy} onClick={()=>useTool("save")}>Save state</button>
        <button className="secondary" disabled={!saved||busy} onClick={()=>useTool("load")}>Load state</button>
        <button className="secondary" disabled={busy} onClick={()=>useTool("screen")}>Screenshot</button>
        <button className="secondary" disabled={busy} onClick={()=>useTool("issue")}>Capture issue</button>
      </div>
      <p>Screenshot saves a PNG. Capture issue downloads both views, recent Spectrum frames, game inputs and memory. Keep this file private.</p>
      <DialogFooter close={()=>dialog.current?.close()} disabled={busy}/>
      </>}
    </dialog>
    {message && <span className="notice" role="status">{message}</span>}
  </div>
}
