import {keyCells} from "./cavern-art"

type Pixels=Uint8ClampedArray
const gems=new Map([
  [0x50c0b0,[0x91faff,0x269fc5]],
  [0xc040c0,[0xffadff,0xe453ca]],
  [0x40b010,[0xbaff93,0x57ce55]],
  [0xe0c010,[0xfff5ba,0xfba648]],
])
const glint=[9,2,3,12,20]
const gold=0xe0c010, blue=0x2030c0

function read(data:Pixels,i:number){
  return data[i]*65536+data[i+1]*256+data[i+2]
}
function put(data:Pixels,i:number,c:number){
  data[i]=c>>16
  data[i+1]=(c>>8)&255
  data[i+2]=c&255
}

function doorway(x:number,y:number,lift:number,flash:boolean,tick:number){
  const edge=Math.min(x,15-x)
  const lit=flash ? 0xfff5bb : 0xe8a6fc
  // Brass corner plates, fixed frame and recessed channels for the grille.
  if(edge<2 && (y<2 || y>13))return edge===0 ? 0xffbc53 : 0xffef9a
  if(!edge)return x===0 ? 0xb778df : lit
  if(!y)return 0x925aca
  if(y===15)return lift ? 0xffd77b : 0xec94eb
  if(edge===1)return lift ? 0x714a9b : 0x402863
  const row=y+lift
  if(row<=14){
    if(row===14)return lift ? 0xffc867 : 0x925aca
    if(x===7 || x===8){
      if(row===6)return 0xffeea3
      if(row===7 || row===8)return 0xf6a949
    }
    if(x%4===0 || x===2)return 0xb778df
    if(row%4===0)return 0x925aca
    return x%4===1 ? 0x5346bf : 0x37245f
  }
  return shaft(x,y,flash,tick)
}

export function shaft(x:number,y:number,flash:boolean,tick:number){
  const edge=Math.min(x,15-x)
  // Steps recede into a blue shaft. The game's flash catches the edges.
  if(y>=10 && edge>=Math.floor((16-y)/2)){
    if(y%2)return flash ? 0xa1f9f6 : 0x63ccd8
    return 0x305486
  }
  if(edge===2 || y===1)return flash ? 0xffe49c : 0xe89aff
  if(edge===3 || y===2)return 0x544999
  if(y===9-((Math.floor(tick/5)+x*3)%7) && (x===6 || x===9))return 0x94f6ff
  return y<6 ? 0x161839 : 0x203767
}

export function centralExit(){
  let tick=0,opening=0
  return (src:Pixels,dst:Pixels,reset:boolean)=>{
    if(reset)tick=opening=0
    let remaining=false
    // Shade only displayed key ink. A collected cell can contain silver
    // player pixels, including on the presentation that loses the key.
    for(const [index,cell] of keyCells.entries()){
      const phase=Math.floor(((tick+index*43)%215)/3)
      for(let p=0;p<64;p++){
        const i=4*(cell+(p>>3)*320+(p&7))
        const pair=gems.get(read(src,i))
        if(!pair)continue
        remaining=true
        const lit=p<16 || (p&7)===4 || p===45
        put(dst,i,p===glint[phase] ? 0xffffff : pair[lit?0:1])
      }
    }
    tick++
    const start=4*(128*320+264)
    const corner=read(src,start)
    if(corner!==gold && corner!==blue)return false
    // A view switch into an already open room should show the stairs at once.
    opening=remaining ? 0 : reset ? 42 : Math.min(42,opening+1)
    const lift=Math.ceil(opening/3)
    for(let y=0;y<16;y++)for(let x=0;x<16;x++){
      const i=start+4*(y*320+x)
      const rgb=read(src,i)
      if(rgb===gold || rgb===blue)put(dst,i,doorway(x,y,lift,corner===blue,tick))
    }
    return !remaining
  }
}
