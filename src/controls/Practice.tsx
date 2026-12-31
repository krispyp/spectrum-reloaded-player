import {useRef,useState} from "react"
import {DialogFooter} from "./DialogFooter"
import {PlayerIcon} from "./PlayerIcon"

export type Settings = Record<string,boolean|number>
export type Practice = {
  release:string
  options:readonly {
    key:string
    label:string
    description:string
    choices?:readonly string[]
  }[]
  restartLabel?:string
}

function defaults(practice?:Practice):Settings {
  return Object.fromEntries(practice?.options.map(option=>[option.key,option.choices?0:false])??[])
}

export function usePractice(practice?:Practice) {
  const [settings,change]=useState(()=>defaults(practice))
  return practice ? {practice,settings,change} : undefined
}

export function PracticeMenu({practice,settings,change,focus,restart}:NonNullable<ReturnType<typeof usePractice>> & {
  focus:()=>void; restart?:()=>void
}) {
  const dialog=useRef<HTMLDialogElement>(null)
  const active=practice.options.some(({key})=>!!settings[key])
  return <>
    <button className="secondary cheats" aria-haspopup="dialog" data-active={active}
      onClick={() => dialog.current?.showModal()}><PlayerIcon name="cheats"/>Cheats{active && " · On"}</button>
    <dialog className="practice" ref={dialog} aria-labelledby="practice-title" onClose={focus}
      onKeyDown={e => e.stopPropagation()} onKeyUp={e => e.stopPropagation()}>
      <small>Practice</small>
      <h2 id="practice-title">Cheats</h2>
      {practice.options.map(({key,label,description,choices})=>{
        const id="option-"+key
        const help=id+"-help"
        return <div className="practice-option" key={key}>
          <label htmlFor={id}>
            {!choices && <input id={id} type="checkbox" checked={!!settings[key]} aria-describedby={help}
              onChange={e=>change({...settings,[key]:e.target.checked})}/>}
            {label}
          </label>
          {choices && <select id={id} value={Number(settings[key]??0)} aria-describedby={help}
            onChange={e=>change({...settings,[key]:Number(e.target.value)})}>
            {choices.map((title,i)=><option key={title} value={i}>{i+1}. {title}</option>)}
          </select>}
          <p id={help}>{description}</p>
        </div>
      })}
      <DialogFooter close={()=>dialog.current?.close()} reset={()=>change(defaults(practice))}>
        {restart && practice.restartLabel && <button className="secondary"
          onClick={()=>{dialog.current?.close();restart()}}>{practice.restartLabel}</button>}
      </DialogFooter>
    </dialog>
  </>
}
