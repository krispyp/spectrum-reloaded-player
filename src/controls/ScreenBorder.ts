// Match the stage's framing for fades and screenshots. Issue reports keep
// the renderer's native coordinates for comparison with the Spectrum frame.
export function visiblePicture(stage:Element, source:HTMLCanvasElement, diagnostic=false) {
  const base=stage.querySelector<HTMLCanvasElement>(".screen canvas")
  const partial=source.dataset.partial==="true"
  if((diagnostic || !stage.hasAttribute("data-border") || source.hasAttribute("data-extended")) && !partial)return source
  const border=diagnostic || stage.matches('[data-border="on"]')
  const full=source.hasAttribute("data-full-frame")
  if(!partial && (border ? source===base : full))return source
  const image=document.createElement("canvas")
  const x=full ? 0 : source.width/10, y=full ? 0 : source.height/10
  const w=source.width-2*x, h=source.height-2*y
  image.width=border ? w*1.25 : w
  image.height=border ? h*1.25 : h
  const ctx=image.getContext("2d")!
  ctx.imageSmoothingEnabled=false
  if(base && base!==source){
    if(border)ctx.drawImage(base,0,0,image.width,image.height)
    else if(partial)ctx.drawImage(base,32,24,256,192,0,0,w,h)
  }
  ctx.drawImage(source,x,y,w,h,(image.width-w)/2,(image.height-h)/2,w,h)
  return image
}
