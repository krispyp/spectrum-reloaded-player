import {useRef,useState} from "react"

import {addresses,hasPrompt,notebook,people} from "./notebook"

const mask="M2 6Q7 4 12 8Q17 4 22 6L21 14Q18 20 12 14Q6 20 3 14ZM6 10l3 1M18 10l-3 1"
const door="M4 21h16M6 21V3h12v18M9 12h2"
const object="M4 7l8-4 8 4v10l-8 4-8-4zM4 7l8 4 8-4M12 11v10"
const paths:Record<string,string>={
  "China disguise":mask,
  "Old man’s disguise":mask,
  Watson:"M8 9a4 4 0 1 0 8 0a4 4 0 1 0-8 0M4 21a8 7 0 0 1 16 0M9 15l3 5 3-5",
  "Oil lamp":"M7 20h10l-2-3H9zM9 17Q4 14 9 8V4h6v4q5 6 0 9M7 8h10M12 16v-4",
  "Daily Chronicle":"M3 5h15v14H5a2 2 0 0 1-2-2zM18 9h3v8a2 2 0 0 1-2 2h-1M6 9h9M6 12h3v4H6zM12 12h3M12 16h3",
  Money:"M4 7l12-4 1 4M3 7h17v13H3zM20 11h-6v5h6M16 13v1",
}
const destinations=[
  ["King’s Cross","KINGS CROSS ROAD"],
  ["Paddington","BISHOPS ROAD"],
  ["Victoria","BUCKINGHAM PALACE ROAD"],
  ["Scotland Yard","PARLIAMENT STREET"],
  ["Baker Street","BAKER STREET"],
]
function CabDirectory({focusGame}:{focusGame:()=>void}){
  const [street,setStreet]=useState("")
  return <div className="cab-directory">
    <code aria-live="polite">SAY TO CABBIE "GO TO {street||"…"}"</code>
    <select aria-label="Cab destination" value={street} onChange={e=>{setStreet(e.target.value);focusGame()}}>
      <option value="">Choose a destination…</option>
      {destinations.map(([place,road])=><option value={road} key={road}>{place}</option>)}
    </select>
  </div>
}

function LocalHint({location,hint,more,focusGame}:{location:string,hint:string,more:string,focusGame:()=>void}){
  const [open,setOpen]=useState(false)
  return <>
    <div className="case-heading">
      <h3>{location}</h3>
      <button aria-label={"Hint for "+location} aria-expanded={open} onClick={()=>{setOpen(!open);focusGame()}}>{open?"Hide":"Hint"}</button>
    </div>
    {open && <div className="case-hint"><p>{hint}</p>
      {more && <details><summary onClick={()=>requestAnimationFrame(focusGame)}>More help</summary><p>{more}</p></details>}
    </div>}
  </>
}

type Item=string
function SherlockCompanion({sample,focusGame}:{sample:readonly number[],focusGame:()=>void}){
  const [selected,setSelected]=useState<Item>()
  const actions=useRef<HTMLDivElement>(null)
  const state=notebook(sample)
  if(!state)return <div className="case-panel"><small>Casebook</small>
    <p>Waiting for the next command prompt. You can open the Manual while you wait.</p></div>
  const {room,vehicle,location,travel,nearby,inventory,commands,advice,worn,hint,more}=state
  function group(title:string,items:Item[]){
    return <div role="group" aria-label={title}>
      <small>{title}</small>
      <div className="case-items">{items.length ? items.map(item=>
        <button key={item} aria-pressed={selected===item} onClick={()=>{
          setSelected(selected===item?undefined:item)
          focusGame()
          if(selected!==item)requestAnimationFrame(()=>actions.current?.scrollIntoView({block:"nearest"}))
        }}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true"><path d={paths[item] ?? (item.endsWith("door")?door:people.includes(item)?paths.Watson:object)}/></svg>
          {item}
        </button>) : <span>Check with {title==="Nearby"?"LOOK":"I"}</span>}</div>
    </div>
  }
  return <div className="case-panel">
    <small>Casebook</small>
    <LocalHint key={room+"-"+vehicle} {...{location,hint,more,focusGame}}/>
    {travel && <p>{travel}</p>}
    {worn && <p>Wearing {worn}</p>}
    {group("Nearby",nearby)}
    {group("Inventory",inventory)}
    <div className="case-actions" ref={actions}>
      {selected && [...nearby,...inventory].includes(selected) ? <>
        {advice[selected] ? <p>{advice[selected]}</p> : <small>Try typing</small>}
        {commands[selected].map(command=>command==='SAY TO CABBIE "GO TO …"' ?
          <CabDirectory key={room} focusGame={focusGame}/> :
          <code key={command}>{command}</code>)}
      </> : <p>Select an item for commands. Use L for the full scene or I for inventory.</p>}
    </div>
  </div>
}
export const sherlockCompanion = {
  addresses,
  companionReady:hasPrompt,
  Companion:SherlockCompanion
}
