/** Bind a semantic role to original artwork. A null override explicitly keeps
 * the live pixels. Evidence for one reference never approves another. */
export type Artwork = {
  design:string
  width:number
  height:number
  palette:string
  review:"pending"|"approved"
}
export type ArtworkPlan<T extends Artwork> = {
  shared:Record<string,T | undefined>
  scenes:Record<number,Record<string,T | null> | undefined>
}

export function artworkFor<T extends Artwork>(plan:ArtworkPlan<T>,scene:number,role:string){
  const local=plan.scenes[scene]
  if(local && Object.hasOwn(local,role))return local[role]??undefined
  return Object.hasOwn(plan.shared,role)?plan.shared[role]:undefined
}
