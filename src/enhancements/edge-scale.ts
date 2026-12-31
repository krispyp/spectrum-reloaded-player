// A source-frame view. The caller owns selection and the output canvas.
export function smoothFrame(out:CanvasRenderingContext2D){
  const scale=edgeScale(320,240,out)
  return (frame:ImageData)=>{
    if(frame.width!==320 || frame.height!==240)throw Error("Unexpected Spectrum frame size")
    scale(frame.data,frame)
  }
}

// Subdivide each pixel. Round corners only where two neighbours agree
// and their opposite neighbours differ. Compare the unshaded colours so
// gradients and highlights don't fragment an otherwise continuous outline.
export function edgeScale(width:number,height:number,output?:CanvasRenderingContext2D) {
  const canvas=output?.canvas ?? document.createElement("canvas")
  if(!output){
    canvas.width=width*2
    canvas.height=height*2
  }
  const ctx=output ?? canvas.getContext("2d")!
  const result=ctx.createImageData(width*2,height*2)
  const pixels=new Uint32Array(result.data.buffer)
  return (raw:Uint8ClampedArray,painted:ImageData)=>{
    const source=new Uint32Array(raw.buffer,raw.byteOffset,raw.length/4)
    const colour=new Uint32Array(painted.data.buffer)
    const stride=2*width
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const i=y*width+x,j=2*(y*stride+x)
      const p=colour[i]
      pixels[j]=pixels[j+1]=pixels[j+stride]=pixels[j+stride+1]=p
      if(!x || !y || x===width-1 || y===height-1)continue
      const top=source[i-width],bottom=source[i+width],left=source[i-1],right=source[i+1]
      if(top===bottom || left===right)continue
      if(top===left)pixels[j]=colour[i-1]
      if(top===right)pixels[j+1]=colour[i+1]
      if(bottom===left)pixels[j+stride]=colour[i-1]
      if(bottom===right)pixels[j+stride+1]=colour[i+1]
    }
    ctx.putImageData(result,0,0)
    return canvas
  }
}

// Observe JSSpeccy's complete frame submissions on this canvas only.
// No extra clock, worker, decoded state or readback during normal play.
export function attachSmooth(source:HTMLCanvasElement,layer:HTMLCanvasElement,failed:()=>void){
  const ctx=source.getContext("2d")
  const out=layer.getContext("2d")
  if(!ctx || !out || source.width!==320 || source.height!==240)return
  const paint=smoothFrame(out)
  const original=ctx.putImageData
  let active=false
  function dispose(){
    active=false
    ctx!.putImageData=original
    layer.hidden=true
  }
  function render(frame?:ImageData){
    try{
      paint(frame ?? ctx!.getImageData(0,0,320,240))
      layer.hidden=false
    }catch{
      dispose()
      failed()
    }
  }
  ctx.putImageData=function(frame,x,y,...dirty:number[]){
    Reflect.apply(original,ctx,[frame,x,y,...dirty])
    if(active)render(frame)
  }
  return {
    select(index:number){
      active=index===1
      if(active)render()
      else layer.hidden=true
    },
    dispose
  }
}
