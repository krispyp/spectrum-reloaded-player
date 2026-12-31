import {regionHash} from "./frame-signature"

// Only complete, unmodified display cells qualify. Never reuse a previous
// match to cover a moving object or an incomplete copy of the display.
export function tileLayer<T extends {signature:number}>(
  size:number, area:{x:number,y:number,width:number,height:number},
  draw:(tile:T)=>HTMLCanvasElement,
){
  const sprites=new Map<number,HTMLCanvasElement>()
  let variant:((frame:ImageData,x:number,y:number)=>HTMLCanvasElement|undefined)|undefined
  const backing=document.createElement("canvas")
  const context=backing.getContext("2d")!
  return {
    backing,
    reset(tiles:T[],bg:Uint8ClampedArray,width:number,height:number,animated?:typeof variant){
      variant=animated
      sprites.clear()
      for(const tile of tiles){
        if(sprites.has(tile.signature))throw Error("Ambiguous tile assignment")
        sprites.set(tile.signature,draw(tile))
      }
      backing.width=width
      backing.height=height
      const image=context.createImageData(width,height)
      image.data.set(bg)
      context.putImageData(image,0,0)
    },
    paint(out:CanvasRenderingContext2D,frame:ImageData,resolve?:(
      x:number,y:number,sprite:HTMLCanvasElement|undefined
    )=>HTMLCanvasElement|undefined){
      if(!sprites.size && !variant)return
      out.save()
      out.imageSmoothingEnabled=false
      for(let y=area.y;y<area.y+area.height;y+=size){
        for(let x=area.x;x<area.x+area.width;x+=size){
          const match=sprites.get(regionHash(frame,x,y,size,size))??variant?.(frame,x,y)
          const sprite=resolve?resolve(x,y,match):match
          if(!sprite)continue
          out.drawImage(backing,x,y,size,size,x,y,size,size)
          out.drawImage(sprite,x,y,size,size)
        }
      }
      out.restore()
    }
  }
}
