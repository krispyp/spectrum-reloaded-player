import {coldBackdrop,plane} from './cold-backdrop'
const brick=[
  'bbllllhs','mmlmmmbs','smmmsmms','dddddddd',
  'llhsblhl','mmbsmmlm','mmmsmmms','dddddddd',
]
const shelf=[
  'wwhwwwhw','hlhhhhll','lmlhlmlm','bmbllbmb',
  '.s.bl.s.','...s....',
]
const crack=[
  'hhhshhhh','lmsllmlb','blmsbslb','sbbsbm.s',
  '.s.m.s..','...s.m..','.....s..',
]
const spike=[
  'wwwwwwwh','lhllhlm.','bhmhlb..','.lmhlm..',
  '.s.hl...','...lm...','...h....','...l....',
]
const colours:Record<string,number>={
  w:0xeaffff,h:0x98efff,l:0x55bbdb,m:0x417caf,b:0x385c90,s:0x243e69,d:0x182e52
}
export function iceTile(design:string){
  const tile=design==='brick'?brick:design==='shelf'?shelf:design==='icicle'?spike:crack
  return (u:number,v:number,seed:number,shine:number)=>{
    const key=tile[v]?.[u]
    if(!colours[key])return 0
    if(tile!==brick && u+v===shine)return 0xf9ffff
    if(tile===brick && key==='l' && (seed+u*13+v)%31===0)return colours.h
    return colours[key]
  }
}
type Pixels=Uint8ClampedArray
const read=(d:Pixels,i:number)=>d[i]*65536+d[i+1]*256+d[i+2]
function put(d:Pixels,i:number,rgb:number){
  d[i]=rgb>>16;d[i+1]=(rgb>>8)&255;d[i+2]=rgb&255
}

export function coldRoom(){
  const scenery=coldBackdrop()
  const ctx=plane().getContext('2d',{willReadFrequently:true})!
  const bg=new Uint8ClampedArray(320*240*4)
  let tick=0
  return (frame:ImageData,dst:Pixels,reset:boolean)=>{
    if(reset)tick=0
    scenery(ctx,tick/50)
    const sky=ctx.getImageData(0,0,256,128).data
    const src=frame.data
    for(let y=24;y<152;y++){
      const start=4*(320*y+32),row=1024*(y-24)
      bg.set(sky.subarray(row,row+1024),start)
      for(let i=start;i<start+1024;i+=4){
        const rgb=read(src,i)
        if(rgb===0x2030c0 || rgb===0x3040ff)put(dst,i,read(bg,i))
        else if(rgb===0xff70f0 || rgb===0xc040c0)
          put(dst,i,rgb===0xff70f0?colours.h:colours.m)
      }
    }
    tick++
    return bg
  }
}
