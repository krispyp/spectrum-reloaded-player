// A submitted image is borrowed only until the synchronous draw finishes.
// RAM belongs to this presentation, never the most recent emulated frame.
export type Submission = {
  readonly image: ImageData
  readonly bytes: readonly number[]
  readonly id: number
}

export type AudioPosition={pc:number,iy:number}

export interface Layer {
  select(index:number):void
  sample?(bytes:number[]):void
  sound?(enabled:boolean):void
  music?(enabled:boolean):void
  mixAudio?(bytes:readonly number[],left:Float32Array,right:Float32Array,position?:AudioPosition):void
  reset?():void
  dispose():void
}

export interface Presentation {
  // Expose available switches before the tape and its audio layer have loaded.
  audio?:import("../controls/preferences").GameProfile["audio"]
  // Extended artwork uses the Spectrum margin for scenery or instruments.
  border?: "hidden" | "extended"
  // Retain the last confirmed sidebar sample during transitions.
  companionReady?(sample:readonly number[]):boolean
  Companion?:import("react").ComponentType<{sample:readonly number[],focusGame:()=>void}>
  labels?: readonly string[]
  description?: string
  canvasLabel?: string
  addresses?: readonly number[]
  keyboard?(host:HTMLElement): {frame():void; dispose():void}
  // Prepare private tape data before installing hooks, never after disposal.
  prepare?(tape:File):Promise<(canvas:HTMLCanvasElement, layer:HTMLCanvasElement)=>Layer>
  attach?(canvas:HTMLCanvasElement, layer:HTMLCanvasElement):Layer
  // Audio runs on the worker's cadence, including skipped video submissions.
  observeAudio?(bytes:readonly number[], left:Float32Array, right:Float32Array):void
}

export function observeFrames(source:HTMLCanvasElement, layer:HTMLCanvasElement,
    addresses:readonly number[], renderer:{
      select(index:number):void
      draw(frame:Submission):void
      inactive?(image:ImageData):void
      reset?():void
    }) {
  const ctx=source.getContext('2d')!
  const original=ctx.putImageData
  let pending:ImageData|undefined
  let last:readonly number[]|undefined=addresses.length?undefined:[]
  let id=0,selected=0,disposed=false
  function draw(image:ImageData,bytes:readonly number[]){
    try {
      if(selected)renderer.draw({image,bytes,id})
      else renderer.inactive?.(image)
    }
    catch { layer.hidden=true }
  }
  ctx.putImageData=function(image,x,y,...dirty:number[]){
    Reflect.apply(original,ctx,[image,x,y,...dirty])
    if(disposed)return
    id++
    if(addresses.length)pending=image
    else draw(image,[])
  }
  return {
    sample(bytes:number[]){
      const image=pending
      pending=undefined
      if(disposed || !image)return
      if(bytes.length!==addresses.length){
        last=undefined
        layer.hidden=true
        return
      }
      last=bytes
      draw(image,bytes)
    },
    select(index:number){
      if(disposed)return
      selected=index
      layer.hidden=true
      try { renderer.select(index) } catch { selected=0; return }
      if(index && last && !pending)draw(ctx.getImageData(0,0,320,240),last)
    },
    reset(){
      pending=undefined
      last=addresses.length?undefined:[]
      layer.hidden=true
      try { renderer.reset?.(); renderer.select(selected) } catch { selected=0 }
    },
    dispose(){
      disposed=true
      pending=undefined
      ctx.putImageData=original
      layer.hidden=true
    }
  }
}
