import { useRef, useState, useSyncExternalStore, type ReactNode } from "react"
import {PlayerIcon} from "../controls/PlayerIcon"
import { DialogFooter } from "../controls/DialogFooter"

function subscribe(listener:()=>void) {
  document.addEventListener("fullscreenchange",listener)
  return ()=>document.removeEventListener("fullscreenchange",listener)
}

export function GuideButton({visible,toggle,focus,children}:{
  visible:boolean; toggle:()=>void; focus:()=>void; children:ReactNode
}){
  const [open,setOpen]=useState(false)
  const dialog=useRef<HTMLDialogElement>(null)
  const full=useSyncExternalStore(subscribe,()=>!!document.fullscreenElement)
  if(!full) return <button className="secondary" role="switch" aria-checked={visible}
    onMouseDown={e=>e.preventDefault()} onClick={()=>{toggle();focus()}}>Guide<span aria-hidden="true"/></button>
  return <>
    <button className="secondary" aria-haspopup="dialog" onClick={()=>{
      setOpen(true);dialog.current?.showModal()
    }}><PlayerIcon name="book"/>Guide</button>
    <dialog ref={dialog} aria-label="Manual" onClose={()=>{setOpen(false);focus()}}>
      {open && children}
      <DialogFooter label="Close" close={()=>dialog.current?.close()}/>
    </dialog>
  </>
}
