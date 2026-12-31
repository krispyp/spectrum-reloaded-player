type Pixel = (x:number,y:number,color:number,opacity?:number)=>void
const head=['wwk','yywwk','ooyyywk','rrroook','kkbbkk','ccwtk','kkk']
const coil=['wsk','bskcc','bsk..c','wsk...c','wsk...w','bsk..c','bskcc','ccwk','ttbk']
const rows=[...head,...coil,...coil,...coil,
  'wsk','wskcc','bsk..c','bsk...w','bsk..c','bskcc','kkbk','rrwwk','oobbbk','kkssbbk','ccctttk','kkkkkkk']
const palette:Record<string,number>={k:0x0d102b,b:0x454084,s:0x9684c7,w:0xfff9d9,c:0x62faff,
  t:0x148dab,r:0xff485b,o:0xff8b46,y:0xffe569}

// Use the user tape's bottom-up row masks for recognition only. The
// 26-pixel posts have slightly different silhouettes by byte alignment.
const masks=[
  {y:155,w:16,h:56,address:36911,stride:3,bytes:2,shift:0},
  {y:135,w:14,h:46,address:37997,stride:3,bytes:3,shift:3},
  {y:115,w:12,h:36,address:38351,stride:3,bytes:2,shift:0},
  {y:105,w:11,h:26,address:38567,stride:3,bytes:2,shift:5},
  {y:95,w:6,h:16,address:38975,stride:2,bytes:2,shift:4},
  {y:82,w:6,h:9,address:39007,stride:2,bytes:1,shift:2},
  {y:105,w:11,h:26,address:38645,stride:3,bytes:2,shift:3},
  {y:105,w:11,h:26,address:38723,stride:3,bytes:2,shift:1}
]
export const pylonAddresses=masks.flatMap(({address,h,bytes,stride})=>
  Array.from({length:h*bytes},(_,i)=>address+stride*Math.floor(i/bytes)+i%bytes))
const offsets=masks.map((_,i)=>masks.slice(0,i).reduce((n,m)=>n+m.h*m.bytes,0))

// The ULA may see just the top or bottom of a post, or two scales
// together. Test only the expected positions. Adjacent non-post ink
// belongs to the ship, its shadow or another actor and must survive.
function clearPost(dst:Uint32Array,sample:readonly number[],scale:number,u:number){
  const index=scale===3?[3,6,7,3][u&3]:scale
  const {y,w,h,bytes,shift}=masks[index]
  const x=32+2*u+Number(scale===1)
  if(x<32||x+w>288)return false
  const start=sample.length-pylonAddresses.length+offsets[index]
  const rows:number[]=[]
  let matches=0
  for(let j=0;j<h;j++){
    const offset=start+(h-1-j)*bytes
    let mask=0,bits=0
    for(let i=0;i<bytes;i++)mask=mask*256+sample[offset+i]
    mask>>>=shift
    rows.push(mask)
    for(let i=0;i<w;i++){
      // Nearby actors can recolour an entire 8x8 cell. Compare the
      // occupied pixels after ground removal, independent of ink colour.
      bits=bits*2+Number(dst[(y+j)*320+x+i]!==0)
    }
    if(mask&&bits===mask)matches++
  }
  if(matches<3)return false
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    if(!(rows[j]&(1<<(w-1-i))))continue
    dst[(y+j)*320+x+i]=0
  }
  return true
}
// Horizontal offset of the previous step, in units of the X record.
const previousOffset=[3,3,2,3,2,2]
const small=['wk','oyk','rkk','sc','b.c','wc','tk','ork','kkk']
const medium=['wk','yyk','rok','tk','wc','b.c','w.c','bc','sk','wc','b.c','w.c','bc','rk','ctk','kkk']

// Trigger on the visible change, which can trail the RAM countdown.
// No wall clock or retained images. A held frame keeps the same sparks.
export function stepEffect(){
  let last=-1,arrival=-10
  return (step:number,tick:number)=>{
    if(step!==last){
      arrival=step>=0&&last===step+1?tick:-10
      last=step
    }
    return tick-arrival
  }
}

export function pylons(src:Uint32Array,dst:Uint32Array,dot:Pixel,tick:number,
    sample:readonly number[],depth:number,left:number,right:number,height:number,status:number,
    remaining:number,loss:number,effect:ReturnType<typeof stepEffect>){
  if(depth>6)return
  let current=false,previous=false
  for(const dir of [-1,1]){
    const u=dir<0?left:right
    if(depth<6&&clearPost(dst,sample,depth,u))current=true
    // RAM can lead the submitted picture by a frame. Remove both
    // confirmed copies, then draw only the step visible on this frame.
    if(depth<5){
      if(clearPost(dst,sample,depth+1,u-dir*previousOffset[depth]))previous=true
    }else{
      const x=32+2*u-(depth===5?dir*4:0)
      if(src[80*320+x]===0xffffffff){
        dst[80*320+x]=0
        previous=true
      }
      if(depth===6&&(height===135||height===136))current=true
    }
  }
  if((!current&&!previous)||status===255||status===1){
    effect(-1,tick)
    return
  }
  const step=current?depth:depth+1
  const age=effect(loss?-1:step,tick)
  const charge=!loss&&step>0?Math.max(0,1-(current?remaining:0)/4):0
  for(const dir of [-1,1]){
    const u=(dir<0?left:right)-(current?0:dir*previousOffset[depth])
    const x=32+2*u+Number(step===1)
    if(step===6){
      const top=current?212-height:77
      for(let j=0;j<4;j++)dot(x,top+j,[palette.y,palette.r,palette.c,palette.k][j])
      if(height===135&&charge)dot(x,top+1,0x93ffff,charge)
      continue
    }
    const {y,w,h}=masks[step]
    const scale=h/46
    for(let j=0;j<7*scale;j++){
      for(let i=0;i<12*scale+1.2*j;i++)
        dot(x+w/2-6*scale-2.6*j+i,y+h-2*scale+j,0x341930,.72)
    }
    const pulse=6+Math.abs(tick%40-20)*1.7
    for(let j=0;j<h;j++){
      const row=Math.round(j*(rows.length-1)/(h-1))
      for(let i=0;i<w;i++){
        if(dst[(y+j)*320+x+i])continue
        // Always include the central conductor and the outer contour,
        // even when reducing the design to four or five pixels.
        const col=Math.round(6*Math.floor(Math.abs(i-(w-1)/2))/Math.floor((w-1)/2))
        const key=w===6?(h===9?small:medium)[j][Math.floor(Math.abs(i-2.5))]:rows[row][col]
        if(!palette[key])continue
        dot(x+i,y+j,palette[key])
        if(row>=6&&row<=39){
          const delta=Math.abs(row-pulse+col*.32)
          if(delta<6)dot(x+i,y+j,delta<1.5?0xedffff:0x45edff,1-delta/6)
          if(charge&&key!=='k')dot(x+i,y+j,col<2?0xdbffff:0x19dfff,charge*.85)
        }
      }
    }
    if(age<5){
      // A thin landing glint and an outward spray on the far side of
      // the post. Draw underneath the ship and outside the flight lane.
      const edge=dir<0?x:x+w-1,base=y+h-1,light=1-age/5
      for(let i=0;i<w;i++)dot(x+i,base-1,0x8fffff,light*.85)
      for(let i=0;i<3;i++){
        const dx=1+i+Math.floor(age*(i+1)/3)
        dot(edge+dir*dx,base-1-(i%2+1)*age-i,0x9bffff,light)
        dot(edge+dir*(dx+1),base+1,0x34cff5,light*.65)
      }
    }
  }
}
