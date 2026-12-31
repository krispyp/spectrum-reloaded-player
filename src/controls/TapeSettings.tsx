import {createContext,useContext,type ComponentType} from "react"
import {PadButton,type Pad} from "./Controller"
import {SettingsFields,type Options} from "./PlayerOptions"
import {compatibilityModel,models,type GameProfile,type GameSettings,type Model} from "./preferences"

// Only a host with a tape library supplies membership controls.
export const TapeHeading=createContext<ComponentType<{tape:File;identity?:string;knownTitle?:string}>>(
  ({tape,knownTitle})=><strong className="game-title">{knownTitle??tape.name}</strong>
)

export type TapeOptions={
  profile?:GameProfile
  game:GameSettings
  change:(settings:GameSettings)=>void
  identity?:string
  knownTitle?:string
}

export function SettingsHeading({enhanced}:{enhanced:boolean}){
  return <h2 className="settings-heading">Game settings
    {enhanced && <span><img src="/enhancements.svg" width="21" height="18" alt=""/>Enhanced</span>}
  </h2>
}

export function tapeFields({game,profile,change}:TapeOptions):Options{
  const {preferences,features}=game
  return {
    preferences,update:next=>change({...game,preferences:next}),
    enhanced:!!profile,enhancedSound:!!profile?.audio,
    border:{shown:features.border,extended:!!profile?.extended,
      toggle:()=>change({...game,features:{...features,border:!features.border}})}
  }
}

export function TapeSettings({options,tape,pending,selectModel,pad,openController}:{
  pad:Pad;openController:()=>void
  options:TapeOptions;tape?:File;pending?:Model;selectModel?:(model:Model)=>void
}){
  const Heading=useContext(TapeHeading)
  const {game,change,profile,identity,knownTitle}=options
  const {features}=game
  const model=pending??game.model
  function toggle(key:keyof typeof features){
    change({...game,features:{...features,[key]:!features[key]}})
  }
  return <>
    {tape && <Heading tape={tape} identity={identity} knownTitle={knownTitle}/>}
    <hr className="settings-divider"/>
    <label className={model===compatibilityModel?"compatibility-model":undefined}>Spectrum model
      <select value={model} onChange={e=>{
        const next=e.target.value as Model
        if(selectModel)selectModel(next)
        else change({...game,model:next})
      }}>
        {models.map(option=><option key={option}>{option}</option>)}
      </select>
    </label>
    <p>{profile?"Enhancements require the "+profile.machine+"K model.":"If the game won’t load, try another model. Older games may need 48K (Compatibility)."}</p>
    {model!==game.model && <div className="reload-game">
      <span>Reload to apply this model. Unsaved progress will be lost.</span>
      <button onClick={()=>change({...game,model})}>Reload game</button>
    </div>}
    <hr className="settings-divider"/>
    <SettingsFields {...tapeFields(options)}/>
    <PadButton pad={pad} open={openController}/>
    {profile && <details className="feature-settings">
      <summary>Enhancements</summary>
      <label>Enhanced graphics<input type="checkbox" checked={features.graphics} onChange={()=>toggle("graphics")}/></label>
      {profile.audio && <label>Enhanced sound<input type="checkbox" checked={features.sound} onChange={()=>toggle("sound")}/></label>}
      {profile.audio==="sound-and-music" && <label>Enhanced music<input type="checkbox" checked={features.music} onChange={()=>toggle("music")}/></label>}
      <label>Show guide<input type="checkbox" checked={features.guide} onChange={()=>toggle("guide")}/></label>
    </details>}
  </>
}
