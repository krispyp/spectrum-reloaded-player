import {useRef,useState} from "react"
import {ControlList,controlsHeading,type Pad} from "../controls/Controller"
import type {GameGuide,PlayGuide} from "./guides"
import type {ReactNode} from "react"
import "../styles/play-guide.css"
import {EnhancementNotes,ManualIntro} from "./ManualIntro"

export function PlayGuidePanel({guide,help,pad,paused,busy,canPause,focusGame,togglePause,panel}:{
  panel?:ReactNode
  guide:GameGuide; help:PlayGuide; pad:Pad
  paused:boolean; busy:boolean; canPause:boolean
  focusGame:()=>void; togglePause:(focus:boolean)=>void
}) {
  const preference="sidebar-v1-"+guide.fingerprints[0]
  const [companion,setCompanion]=useState(()=>{
    try{return !!panel && localStorage.getItem(preference)==="companion"}catch{return false}
  })
  function switchMode(next:boolean){
    if(busy || next===companion)return
    done()
    setCompanion(next)
    try{localStorage.setItem(preference,next?"companion":"guide")}catch{/* session only */}
  }
  const [topic,setTopic]=useState<PlayGuide["topics"][number]>()
  const automatic=useRef(false)
  const results=useRef<HTMLDivElement>(null)
  function begin(){
    if(topic)return
    automatic.current=canPause && !paused && !busy
    if(automatic.current)togglePause(false)
  }
  function done(){
    if(busy)return
    setTopic(undefined)
    if(automatic.current && paused)togglePause(true)
    else focusGame()
    automatic.current=false
  }
  return <div className="play-guide" onKeyDown={event=>{
    if(event.key==="Escape" && topic){event.preventDefault();done()}
  }}>
    {panel && <div className="sidebar-switch" role="group" aria-label="Sidebar">
      <button aria-pressed={!companion} disabled={busy} onClick={()=>switchMode(false)}>Manual</button>
      <button aria-pressed={companion} disabled={busy} onClick={()=>switchMode(true)}>{help.livePanelLabel ?? "Companion"}</button>
    </div>}
    {companion ? panel : <>
    {topic && <div className="guide-actions">
      <button disabled={busy} onClick={done}>← All topics</button>
      <span>{paused?"Game paused":"Playing"}</span>
    </div>}
    {topic ? <div className="guide-page" key={topic.title} ref={results} tabIndex={0}>
      <h3>{topic.controls?controlsHeading(pad):topic.title}</h3>
      {topic.controls && <ControlList pad={pad}/>}
      {topic.entries.map(([label,text])=>
        <p key={label || text}>{label && <code>{label}</code>}{text}</p>)}
    </div> : <>
      <div className="guide-topics">
        <ManualIntro guide={guide}/>
        {help.topics.map(item=><button key={item.title} onClick={()=>{
          begin()
          setTopic(item)
          requestAnimationFrame(()=>results.current?.focus({preventScroll:true}))
        }}>{item.controls?controlsHeading(pad):item.title}<span aria-hidden="true">›</span></button>)}
        <EnhancementNotes guide={guide}/>
      </div>
    </>}
    </>}
  </div>
}
