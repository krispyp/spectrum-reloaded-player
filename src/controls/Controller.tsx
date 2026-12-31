import {useEffect,useMemo,useRef,useState} from "react"
import {autoLayout,configuration,directions,label,layouts,pressed,signals,targets,type Device,type Preferences} from "./gamepad"
import type {GameGuide} from "../guides/guides"
import type {Controls} from "./PlayerBar"
import {DialogFooter} from "./DialogFooter"

const none:string[]=[]
function read(key:string):Preferences|undefined {
  try{return JSON.parse(localStorage.getItem(key) || "null")??undefined}catch{return undefined}
}
type PadSettings={
  pads:Record<string,Preferences>
  update:(pads:Record<string,Preferences>)=>void
  sessionOnly?:boolean
  draft?:boolean
}
export function usePad(guide?:GameGuide,identity?:string,settings?:PadSettings){
  const enabled=!settings?.draft || !!identity
  const [device,setDevice]=useState<Device>()
  const [held,setHeld]=useState(none)
  const [blocked,setBlocked]=useState(false)
  const [session,setSession]=useState<Partial<Record<string,Preferences>>>({})
  const [local,setLocal]=useState(true)
  useEffect(()=>{
    if(!enabled){setDevice(undefined);setHeld(none);return}
    let frame=0,previous=none,signature="",index=-1
    const poll=()=>{
      let pads: (Gamepad|null)[]
      try{pads=Array.from(navigator.getGamepads())}catch{setBlocked(true);return}
      const pad=pads.find(p=>p?.connected && p.index===index) || pads.find(p=>p?.connected)
      const next=pad?JSON.stringify([pad.index,pad.id,pad.buttons.length,pad.axes.length,pad.mapping]):""
      if(signature!==next){
        index=pad?.index??-1
        signature=next
        setDevice(pad?{id:pad.id,index,standard:pad.mapping==="standard",buttons:pad.buttons.length,axes:pad.axes.length}:undefined)
      }
      const active=pad && !document.hidden && document.hasFocus()?pressed(pad,previous):none
      if(active.join()!==previous.join()){previous=active;setHeld(active)}
      frame=requestAnimationFrame(poll)
    }
    const release=()=>{previous=none;setHeld(none)}
    window.addEventListener("blur",release)
    poll()
    return ()=>{cancelAnimationFrame(frame);window.removeEventListener("blur",release)}
  },[enabled])
  const key=JSON.stringify([device?.id,device?.buttons,device?.axes,device?.standard])
  // Demos retain their separate controller preferences.
  const demoKey="pad-v1-"+JSON.stringify([identity,device?.id,device?.buttons,device?.axes,device?.standard])
  const demoPrefs=useMemo(()=>!settings && identity && device?session[demoKey]??read(demoKey):undefined,
    [!!settings,identity,device,session,demoKey])
  const prefs=settings?settings.pads[key]:demoPrefs
  const config=device?configuration(device,guide?.gamepad || undefined,prefs):undefined
  function change(update:Partial<Preferences>){
    if(!config)return
    const next={preset:config.preset,layout:"",...prefs,...update}
    if(settings){
      const pads={...settings.pads}
      if(next.preset===config.options[0] && !next.layout && !next.custom)delete pads[key]
      else pads[key]=next
      settings.update(pads)
    } else {
      setSession(old=>({...old,[demoKey]:next}))
      if(identity)try{localStorage.setItem(demoKey,JSON.stringify(next))}catch{setLocal(false)}
    }
  }
  return {device,held,config,prefs,change,guide,blocked,draft:settings?.draft,local:local && !!identity && !settings?.sessionOnly}
}
export type Pad=ReturnType<typeof usePad>

export function controlsHeading(pad:Pad) {
  return pad.config && pad.guide?.gamepad!==false ? "Keys & buttons" : "Keys"
}

function keysFor([key,,group]:GameGuide["controls"][number]){
  return group?Object.keys(group):key.split(" / ")
}
function action(guide:GameGuide|undefined,key:string){
  const row=guide?.controls.find(row=>keysFor(row).includes(key))
  if(!row)return key
  return row[2]?.[key]??row[1].split(" / ")[keysFor(row).indexOf(key)]??row[1]
}
export function ControlList({pad}:{pad:Pad}){
  const {guide,config}=pad
  return <dl>{guide?.controls.map(row=>{
    const [key,text]=row
    const buttons=config?keysFor(row).map(k=>{
      const binding=Object.keys(config.map).find(input=>config.map[input]===k)
      return binding?label(binding,config.layout):"–"
    }):[]
    return <div key={key}><dt><kbd>{key}</kbd></dt><dd>{text}</dd>
      {buttons.some(b=>b!=="–") && <dd className="pad-hint" title="Controller">{buttons.join(" / ")}</dd>}
    </div>
  })}</dl>
}

export function PadInput({pad,paused,machine,toggle,disabled,notify}:{
  pad:Pad;paused:boolean;machine:Controls;toggle:()=>void;disabled:boolean;notify:(s:string)=>void
}){
  const {device,config,held}=pad
  const sent=useRef("")
  const wasPause=useRef(false)
  const previous=useRef(device?.id)
  useEffect(()=>{
    if(previous.current!==device?.id)notify(device?"Controller connected":"Controller disconnected")
    previous.current=device?.id
  },[device?.id,notify])
  useEffect(()=>{
    const keys=held.map(input=>config?.map[input]).filter((k):k is string=>!!k)
    const pause=keys.includes("Pause")
    const modal=!!document.querySelector("dialog[open]")
    if(pause && !wasPause.current && !modal)toggle()
    wasPause.current=pause
    const next=paused || modal || disabled?[]:keys.filter(k=>k!=="Pause")
    if(sent.current===next.join())return
    sent.current=next.join()
    const {rows,stick}=signals(next)
    machine.gamepad?.(rows,stick)
  })
  useEffect(()=>()=>{machine.gamepad?.(new Uint8Array(8),0)},[machine])
  return null
}

export function PadButton({pad,open}:{pad:Pad;open:()=>void}){
  const {device,config}=pad
  const status=config?.preset??(pad.blocked?"Unavailable":"Not connected")
  return <label>Controller
    <button className="secondary pad-button" aria-describedby="controller-state"
      type="button" title={device?device.id+" · "+config?.preset:"Controller settings"}
      data-active={!!device} onClick={open}>
      <svg width="22" height="18" viewBox="0 0 24 18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path d="M7 3h10q4 0 5 9t-6 1H8q-7 8-6-1T7 3Z"/><path d="M5 8h6M8 5v6m7-2h2m0-2h2"/>
      </svg>
      <span id="controller-state">{status}</span>
      <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" aria-hidden="true">
        <path d="m4 2 4 4-4 4"/>
      </svg>
    </button>
  </label>
}

function Diagram({pad}:{pad:Pad}){
  const {held,config,device}=pad
  if(!device || !config)return null
  const live=(s:string)=>held.includes(s)
  if(!device.standard)return <div className="raw-pad">{config.available.map(k=>
    <span key={k} data-lit={live(k)}>{label(k,config.layout)}</span>)}</div>
  // Face buttons, shoulders, menu buttons, stick clicks and directions.
  const positions=[[312,120],[348,86],[276,86],[312,52],[70,17],[330,17],[119,17],[281,17],
    [165,50],[227,50],[148,132],[252,132],[56,86],[112,86],[84,58],[84,114]]
  return <svg className="pad-art" viewBox="0 0 400 196" role="img" aria-label="Live controller inputs">
    <path d="M89 25H311Q353 25 368 61C380 91 393 145 388 170C382 197 355 195 337 177L295 139H285Q273 164 252 164H148Q127 164 115 139H105L63 177C45 195 18 197 12 170C7 145 20 91 32 61Q47 25 89 25Z"
      fill="#2c2b50" stroke="#948dbd" strokeWidth="2"/>
    <path d="M18 150Q51 120 91 140L58 171Q16 206 18 150M382 150Q349 120 309 140L342 171Q384 206 382 150" fill="#1d1d3b"/>
    <circle cx="84" cy="86" r="49" fill="#201f40"/>
    <path d="M69 44H99V71H126V101H99V128H69V101H42V71H69Z" fill="#100f29" stroke="#8882b9" strokeLinejoin="round"/>
    <circle cx="312" cy="86" r="53" fill="#201f40"/>
    {[148,252].map(x=><circle key={x} cx={x} cy="132" r="27" fill="#181731" stroke="#565381" strokeWidth="2"/>)}
    {positions.map(([x,y],i)=>{
      const k=directions[i-12]??"b"+i
      if(!config.available.includes(k))return null
      const name=label(k,config.layout)
      const face=i<4, stick=i===10 || i===11, direction=i>=12
      const width=direction?26:stick?40:face?(name.length>1?44:34):i<8?44:56
      const height=stick?40:face?34:26
      return <g key={k} data-lit={live(k)} transform={"translate("+x+" "+y+")"}>
        <rect x={-width/2} y={-height/2} width={width} height={height} rx={direction?4:height/2}
          strokeWidth={direction?0:1.5}/>
        <text textAnchor="middle" dy=".35em" fontSize={direction?19:name.length>3?13:face?19:15}>{name}</text>
      </g>
    })}
  </svg>
}
export function PadPanel({pad,done}:{pad:Pad;done:()=>void}){
  const {device,config,change,prefs,guide}=pad
  const heading=useRef<HTMLHeadingElement>(null)
  useEffect(()=>{
    const dialog=heading.current?.closest("dialog")
    if(!dialog)return
    dialog.scrollTop=0
    heading.current?.focus({preventScroll:true})
    return ()=>dialog.querySelector<HTMLButtonElement>(".pad-button")?.focus()
  },[])
  const editing=config?.preset==="Custom"
  return <>
    {!pad.draft && <small>Game paused</small>}<h2 ref={heading} tabIndex={-1}>Controller</h2>
    {    !device || !config?<p>{pad.blocked?"Gamepad access unavailable. Use HTTPS or localhost in a supported browser.":"Connect your controller, then press a button with this window active."}</p>:<>
      <p className="device"><strong>{device.id}</strong><br/>{device.buttons} buttons · {device.axes} axes · {device.standard?"Standard":"Raw inputs"}</p>
      <Diagram pad={pad}/>
      {device.standard && <div className="live-input">{pad.held.map(k=>label(k,config.layout)).join(" + ") || "D-pad or left stick to move · Press a button to test"}</div>}
      <div className="pad-settings">
        <label>Mapping<select aria-label="Mapping" value={config.preset} onChange={e=>{
          const preset=e.target.value
          change(preset==="Custom" ? {preset,custom:prefs?.custom??config.map} : {preset})
        }}>{[...config.options,"Custom"].map(name=><option key={name}>{name}</option>)}</select></label>
        {device.standard && <label>Button labels<select aria-label="Button labels" value={prefs?.layout??""} onChange={e=>change({layout:e.target.value})}>
          <option value="">Auto · {autoLayout(device)}</option>
          {Object.keys(layouts).map(name=><option key={name}>{name}</option>)}
        </select></label>}
      </div>
      {config.preset==="Kempston" && <p>Select Kempston in the game’s own menu if offered.</p>}
      {!device.standard && <p>Move a stick or press a button to identify it. Choose Custom under Mapping to assign inputs.</p>}
      <div className="bindings">
        {config.available.map(input=>{
          const key=config.map[input]
          if(!key && !editing)return null
          return <div key={input} data-lit={pad.held.includes(input)}>
            <b>{label(input,config.layout)}</b>
            {editing?<select aria-label={"Assign "+label(input,config.layout)} value={key??""}
              onChange={e=>change({preset:"Custom",custom:{...config.map,[input]:e.target.value}})}>
              {targets.map(k=><option key={k} value={k}>{k||"Unassigned"}</option>)}
            </select>:<><span>{action(guide,key)}</span>{action(guide,key)!==key && <kbd>{key}</kbd>}</>}
          </div>
        })}
      </div>
      <p>{pad.draft?"Choose Done in Game settings to save changes.":pad.local?"Saved automatically for this game and controller.":"Settings apply to this session."}</p>
    </>}
    <DialogFooter label={pad.draft?"Back":"Done"} close={done} reset={config && (()=>change({preset:config.options[0],layout:"",custom:undefined}))}/>
  </>
}
