import { useState, type ReactNode } from "react"
import { experimentalSound, type Preferences } from "./preferences"
import { fadeFromView } from "./GraphicsSelector"

export type Options = {
  preferences:Preferences
  update:(next:Preferences)=>void
  border?:{shown:boolean; extended:boolean; toggle:()=>void}
  enhanced?:boolean
  enhancedSound?:boolean
}

export function SoundSelector({preferences,update,live}:Options & {live?:()=>void}){
  return <select aria-label={live?"Live sound":undefined} value={preferences.muted?"Off":preferences.soundMode}
    onKeyDown={e=>e.stopPropagation()} onKeyUp={e=>e.stopPropagation()}
    onChange={e=>{
      const mode=e.target.value as Preferences["soundMode"]|"Off"
      update({...preferences,muted:mode==="Off",soundMode:mode==="Off"?preferences.soundMode:mode})
      live?.()
    }}>
    <option>Original</option><option value="Polished">Original+</option>{experimentalSound && <option>Modern</option>}<option>Off</option>
  </select>
}

export function SettingsFields({preferences,update,border,enhanced,enhancedSound}:Options){
  function choice(key:"polished"|"muted",label:string,a:string,b:string){
    return <label>{label}
      <select value={Number(preferences[key])} onChange={e=>update({...preferences,[key]:e.target.value==="1"})}>
        <option value="0">{a}</option><option value="1">{b}</option>
      </select>
    </label>
  }
  return <>
    {choice("polished","Graphics","Original","Original+")}
    <p>{enhanced?"Used when enhanced graphics are off.":"Original+ smooths pixel edges."}</p>
    {border && <>
      <label>Show border
        <span className="border-control">
          <input type="checkbox" checked={border.shown} aria-describedby="border-help"
            onChange={border.toggle}/>
        </span>
      </label>
      <p id="border-help">{border.extended
        ? "Enhanced artwork fills the border. This affects Original and Original+ only."
        : "Hide the Spectrum border for a larger picture."}</p>
    </>}
    {enhanced && enhancedSound===undefined ? choice("muted","Sound","On","Off") : <>
      <label>Sound<SoundSelector preferences={preferences} update={update}/></label>
      <p>{enhancedSound?"Used when enhanced sound is off. Off mutes everything.":"Original+ softens sharp sounds and adds warmth."}{experimentalSound && " Modern tries a plucked synth on steady beeps. Switch live in the toolbar to compare."}</p>
    </>}
  </>
}

export function useFeatures(id?:string,extended=false){
  const key="spectrum-features-"+id
  const [features,setFeatures]=useState(()=>{
    const initial={graphics:true,sound:true,music:true,guide:true,border:extended}
    if(id)try{
      const saved=JSON.parse(localStorage.getItem(key) || "{}")
      for(const name of Object.keys(initial) as (keyof typeof initial)[])
        if(typeof saved[name]==="boolean")initial[name]=saved[name]
    }catch { /* Use defaults without local storage. */ }
    return initial
  })
  function toggle(name:keyof typeof features){
    const next={...features,[name]:!features[name]}
    setFeatures(next)
    if(id)try{localStorage.setItem(key,JSON.stringify(next))}catch { /* Session only */ }
  }
  const border={shown:features.border,extended,toggle:()=>toggle("border")}
  return {features,toggle,border}
}

export function Enhancements({graphics,sound,music,enabled,change,focus,children}:{
  graphics:boolean; sound?:boolean; music?:boolean; enabled:boolean; change:(name:"graphics"|"sound"|"music")=>void
  focus:()=>void; children?:ReactNode
}){
  return <div className="extras" role="group" aria-label="Enhancements">
    <small>Enhancements</small>
    {(["graphics","sound","music"] as const).map(name=>{
      const on={graphics,sound,music}[name]
      if(on===undefined)return null
      return <button key={name} type="button" role="switch" aria-checked={on} disabled={!enabled}
        onMouseDown={e=>e.preventDefault()}
        onClick={e=>{
          if(name==="graphics")fadeFromView(e.currentTarget.closest(".display"))
          change(name)
          focus()
        }}>{name==="graphics"?"Graphics":name==="music"?"Music":"Sound"}<span aria-hidden="true"/></button>
    })}
    {children}
  </div>
}
