import type {Preferences as PadPreferences} from "./gamepad"
import type {GameGuide} from "../guides/guides"

// Re-enable the toolbar comparison and Modern together for sound studies.
export const experimentalSound = false

export const compatibilityModel="48K (Compatibility)"
export const models=["48K",compatibilityModel,"128K"] as const
export type Model=typeof models[number]
export type Preferences = {
  polished: boolean
  muted: boolean
  soundMode: "Original"|"Polished"|"Modern"
  manual: boolean
}
export const defaults: Preferences = {
  polished:false, muted:false, soundMode:"Original", manual:false
}

export type GameProfile = {
  machine:48|128
  extended:boolean
  audio?:"sound"|"sound-and-music"
  guide:GameGuide
}
export function gameDefaults(profile?:GameProfile){
  const model:Model=profile?.machine===48?"48K":"128K"
  return {
    model:model as Model,preferences:defaults,
    pads:{} as Record<string,PadPreferences>,
    features:{graphics:true,sound:true,music:true,guide:true,border:!!profile?.extended}
  }
}
export type GameSettings=ReturnType<typeof gameDefaults>

export function atDefaults(settings:GameSettings,profile?:GameProfile){
  const initial=gameDefaults(profile)
  return !Object.keys(settings.pads).length && settings.model===initial.model &&
    Object.entries(initial.preferences).every(([key,value])=>settings.preferences[key as keyof Preferences]===value) &&
    Object.entries(initial.features).every(([key,value])=>settings.features[key as keyof GameSettings["features"]]===value)
}

export function readGame(id?:string,profile?:GameProfile):GameSettings{
  const game=gameDefaults(profile)
  if(!id)return game
  try {
    const model=localStorage.getItem("spectrum-model-"+id)
    game.model=models.find(option=>option===model)??game.model
    const saved=JSON.parse(localStorage.getItem("spectrum-features-"+id) || "{}")
    for(const key of Object.keys(game.features) as (keyof GameSettings["features"])[]){
      if(typeof saved[key]==="boolean")game.features[key]=saved[key]
    }
    // Import older per-device mappings once. TZX used the bare file hash.
    if(saved.pads)game.pads=saved.pads
    else {
      const prefix='pad-v1-["'+id.replace(/^tzx-/,"")+'",'
      for(const key of Object.keys(localStorage)){
        if(!key.startsWith(prefix))continue
        try {
          const pad=JSON.parse(localStorage.getItem(key) || "null")
          if(pad?.preset)game.pads["["+key.slice(prefix.length)]=pad
        } catch { /* Ignore a malformed device entry. */ }
      }
    }
    const p=saved.preferences ?? {}
    game.preferences={
      ...defaults,polished:p.polished===true,muted:p.muted===true,
      soundMode:p.soundMode==="Modern" && experimentalSound?"Modern":
        p.soundMode==="Polished" || p.softenHighs || p.warmth?"Polished":"Original"
    }
  } catch { /* Browser storage is optional for direct playback. */ }
  return game
}
export function saveGameSettings(id:string,game:GameSettings){
  localStorage.setItem("spectrum-features-"+id,JSON.stringify({...game.features,preferences:game.preferences,pads:game.pads}))
  localStorage.setItem("spectrum-model-"+id,game.model)
}
