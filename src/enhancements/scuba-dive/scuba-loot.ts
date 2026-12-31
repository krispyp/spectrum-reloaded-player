// The camera and first three bytes of each four-byte item record.
// The release caps pearl placement at 99, with supplies and a terminator.
export const lootAddresses=[0x5b03,0x5b04,...Array.from({length:128*3},(_,i)=>0xa27e+4*Math.floor(i/3)+i%3)]

import type {Match} from './scuba-tracker'

export type Item={
  kind:'small'|'large'|'chest'|'air',x:number,y:number,open:boolean,empty:boolean,
  id:number,ink:number[]
}

export function items(table:Uint8Array,d:Uint8ClampedArray,bytes:number[],pose?:Match){
  const found:Item[]=[]
  for(let i=2;i+2<bytes.length;i+=3){
    const flag=bytes[i]
    if(flag&128)break
    if(!(flag&1))continue
    const kind=flag&64?'chest':flag&32?'air':flag&2?'small':'large'
    const w=kind==='large'||kind==='chest'?16:8,h=kind==='large'?16:8
    const x=32+8*((bytes[i+1]-8*bytes[0])&255)
    const y=24+8*(bytes[i+2]-8*bytes[1])-(h-8)
    if(x<32||x+w>224||y<24||y+h>216)continue
    const colour=kind==='air'?0xffffff:kind==='chest'?0x40b010:0xc0c0c0
    // The display can lag a flag during a redraw. Test both lids and only
    // claim ink from the better matching pose. Large shells store bottom first.
    let best:Item|undefined,score=.78
    for(const open of kind==='small'||kind==='large'?[true,false]:[false]){
      const base=kind==='small'?(open?0x51cc:0x51c4):kind==='large'?(open?0x516c:0x518c):
        kind==='air'?0x51ac:0x51b4
      const ink:number[]=[]
      let total=0,cancelled=0
      for(let v=0;v<h;v++)for(let u=0;u<w;u++){
        const row=h===16?v^8:v
        if(!(table[base+row*(w/8)+(u>>3)]&(128>>(u%8))))continue
        total++
        const n=(y+v)*320+x+u,j=n*4
        const rgb=d[j]*65536+d[j+1]*256+d[j+2]
        if(rgb===colour)ink.push(n)
        // At a vertical pickup, XOR can turn the shell black beneath the
        // reaching diver. Count those bits as evidence but never erase them.
        else if(!rgb&&pose&&pose.slot<68){
          const dx=x+u-pose.x,dy=y+v-pose.y
          if(dx>=0&&dx<pose.w&&dy>=0&&dy<pose.h&&pose.rows[dy]&(1<<(pose.w-1-dx)))cancelled++
        }
      }
      const confidence=(ink.length+cancelled)/total
      if(ink.length>=total*.45&&confidence>score){
        best={kind,x,y,open,empty:!!(flag&16),id:i,ink}
        score=confidence
      }
    }
    if(best)found.push(best)
  }
  return found
}
