import type { ReactNode } from "react"

export function DialogFooter({close, reset, children, disabled, label="Done"}:{
  close:()=>void
  reset?:()=>void
  children?:ReactNode
  disabled?:boolean
  label?:"Done"|"Close"|"Back"
}) {
  return <footer className="dialog-footer">
    {reset && <button className="secondary" onClick={reset}>Reset</button>}
    {children}
    <button onClick={close} disabled={disabled}>{label}</button>
  </footer>
}
