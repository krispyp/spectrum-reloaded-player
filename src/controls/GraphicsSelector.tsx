import {visiblePicture} from "./ScreenBorder"

export function fadeFromView(display:Element|null) {
  const stage=display?.querySelector(".demo-stage")
  if(!stage)return
  const previous=stage.querySelector<HTMLElement>(".view-fade")
  const source=stage.querySelector<HTMLCanvasElement>(":scope > canvas:not([hidden])")
    ?? stage.querySelector<HTMLCanvasElement>(".screen canvas")
  if(!source || !stage.animate || matchMedia("(prefers-reduced-motion: reduce)").matches){
    previous?.remove()
    return
  }
  const layer=document.createElement("div")
  layer.className="view-fade"
  layer.setAttribute("aria-hidden","true")
  const copy=layer.appendChild(document.createElement("canvas"))
  const prior=previous?.querySelector("canvas")
  const picture=visiblePicture(stage,source)
  copy.width=Math.max(picture.width,prior?.width??0)
  copy.height=Math.max(picture.height,prior?.height??0)
  copy.style.imageRendering=getComputedStyle(source).imageRendering
  const ctx=copy.getContext("2d")
  if(!ctx)return
  ctx.imageSmoothingEnabled=copy.style.imageRendering!=="pixelated"
  ctx.drawImage(picture,0,0,copy.width,copy.height)
  if(previous && prior){
    ctx.globalAlpha=Number(getComputedStyle(previous).opacity)
    ctx.drawImage(prior,0,0,copy.width,copy.height)
    previous.remove()
  }
  stage.append(layer)
  const fade=layer.animate({opacity:[1,0]},{duration:150,easing:"ease-out",fill:"forwards"})
  fade.onfinish=fade.oncancel=()=>layer.remove()
}
