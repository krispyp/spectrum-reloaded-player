// Central Cavern, in 320 x 240 presentation coordinates. The displayed
// bitmap controls every moving surface, even during a partial screen copy.
type Pixels = Uint8ClampedArray
type Position = {x:number,y:number}
type Chip = {x:number,y:number,dx:number,age:number,dust:boolean}

function ink(src:Pixels,i:number){
  return src[i]*65536+src[i+1]*256+src[i+2]
}
function paint(dst:Pixels,i:number,c:number){
  dst[i]=c>>16
  dst[i+1]=(c>>8)&255
  dst[i+2]=c&255
}

function masonry(u:number,v:number,seed:number){
  // Broken corners, a warm reflected edge and occasional ore seams.
  if(v===7 || u===7 || (v===0 && u===0))return 0x391e35
  if(!v)return u<4 ? 0xffc77e : 0xe89658
  if(v===6)return u<2 ? 0x944849 : 0x663646
  if(!u)return v<5 ? 0xed9956 : 0xb85b48
  if(seed%5===0 && u===5-(v>>1))return v===3 ? 0xffdd87 : 0x884042
  if(seed%3===1 && v>2 && u===v-1)return 0x793841
  if(u===(seed%4)+2 && v===2)return 0xe38b52
  return v+Number(u>5)>4 ? 0x944849 : (seed%2 ? 0xc56a4b : 0xb95e48)
}

// Willy shares the red attribute of a ledge. Below its solid lip, only
// bits absent from the empty tile can be identified as part of his suit.
export function underLedge(pose:Position,x:number,y:number){
  const v=y&7, u=x&7
  return (v>=6 || (v===5 && u!==1) || (v===4 && !(0xc5 & (128>>u)))) &&
    x>=pose.x-6 && x<=pose.x+7 && y>=pose.y && y<pose.y+16
}

function ledge(u:number,v:number,seed:number){
  if(!v)return !u ? 0x994444 : u>=2 && u<=4 ? 0xffe49b : 0xffbc73
  if(v===1)return !u ? 0x783243 : u===6 ? 0xffad57 : 0xd55541
  if(v===2)return u===1+(seed%6) ? 0x67263b : 0x913344
  if(v===3 || (v===4 && (u===1 || u===2 || u===seed%7)))return 0x50223b
  return 0
}

const fissure=[0,-1,0,1,0,-1,-1]
function shale(u:number,v:number,seed:number,drop:number){
  if(v<0 || v>=7)return 0
  const crack=[3,5,2][seed%3]+fissure[v]
  if(u===crack || (drop>=2 && v===1 && u===crack+1) ||
    (drop>=4 && u===crack-1))return 0x35172b
  if(!v)return 0xffdf96
  if(v===1)return u===6 ? 0xffe8a5 : 0xd58156
  if(v<4)return u===crack+1 ? 0xeb9658 : 0xc06a48
  return u%3<2 && v<7-((Math.floor(u/3)+seed)%3) ? 0x9f4b40 : 0
}

// A passing sprite can add pixels to the green belt. Vote across all
// twenty cells before locating the leading edge of the four-pixel tread.
const patterns=[0x0f,0x3c,0xf0,0xc3]
function treadPhase(src:Pixels){
  const votes=[0,0,0,0]
  let best=-1
  for(let x=96;x<256;x+=8){
    let mask=0
    for(let u=0;u<8;u++)if(ink(src,4*(96*320+x+u)))mask|=1<<u
    const index=patterns.indexOf(mask)
    if(index<0)continue
    votes[index]++
    // On a split copy the first complete pattern wins a tie.
    if(best<0 || votes[index]>votes[best])best=index
  }
  return best
}
function roller(u:number,v:number,mask:number,phase:number){
  if(!v)return (mask>>u)&1 ? 0xc8ff97 : 0x247572
  if(v===1)return 0x38b98e
  if(v===6)return 0x146776
  if(v===7)return 0x38b98e
  const radius=(u-3.5)**2+(v-3.5)**2
  if(radius>7)return 0x102439
  if(radius>3)return v<4 ? 0x53ce9e : 0x278e80
  return u===3+Number(phase===0 || phase===6) && v===3+Number(phase<4)
    ? 0xffdf94 : 0x152949
}

export function floorDebris(paper:number,light:number,mid:number,dark:number,chipShade=mid){
  const depths=new Map<number,number>()
  const chips:Chip[]=[]
  function observe(x:number,y:number,seed:number,drop:number){
    const cell=y*320+x
    const prev=depths.get(cell)
    depths.set(cell,drop)
    if(prev===undefined || drop<=prev || (drop%2 && drop!==1))return
    const dx=(seed+drop/2)%2<1 ? -1 : 1
    chips.push({x:x+3+dx*2,y:y+8,dx,age:0,dust:false},
      {x:x+4-dx,y:y+8,dx:-dx,age:0,dust:true})
  }
  function render(src:Pixels,dst:Pixels){
    for(let n=chips.length-1;n>=0;n--){
      const p=chips[n],t=p.age++
      const x=p.x+p.dx*Math.floor(t/4)
      const y=p.y+Math.floor(p.dust ? t/3 : t*t/16)
      const i=4*(320*y+x)
      if(t>=14 || y>=152 || ink(src,i)!==paper){chips.splice(n,1);continue}
      paint(dst,i,p.dust ? (t<6 ? mid : dark) : t<7 ? light : chipShade)
    }
  }
  return {observe,paint:render,reset(){depths.clear();chips.length=0}}
}

export function centralTerrain(){
  const debris=floorDebris(0,0xe7985d,0xbe835c,0x654253,0xa45442)
  return (src:Pixels,dst:Pixels,mine:Pixels,reset:boolean,pose?:Position)=>{
    if(reset)debris.reset()
    const index=treadPhase(src)
    const mask=patterns[index]
    for(let y=24;y<152;y+=8)for(let x=32;x<288;x+=8){
      const start=4*(y*320+x)
      const first=ink(src,start)
      const wall=x===32 || x===280 || (y===88 && x>=168 && x<192) ||
        (y===120 && x>=192 && x<216)
      const belt=y===96 && x>=96 && x<256
      const fragile=(y===64 && x>=144 && x<216 && x!==176) ||
        (y===120 && x>=216 && x<256)
      if(wall && first!==0xc04010 && first!==0xe0c010)continue
      if(belt && !mask)continue
      if(!wall && !belt && !fragile && first!==0xff4030)continue
      const seed=x/8*13+y/8*7
      let drop=0
      if(fragile){
        // Only the leading empty rows count. Willy can fill the last
        // row from below without damaging the tile.
        while(drop<8 && ink(src,start+1280*drop)!==0xc04010)drop++
        debris.observe(x,y,seed,drop)
        if(drop===8)continue
      }
      for(let v=0;v<8;v++)for(let u=0;u<8;u++){
        const i=start+1280*v+4*u
        const rgb=ink(src,i)
        if(rgb && rgb!==0xc04010 && rgb!==0xff4030 && rgb!==0x40b010 &&
          !(wall && rgb===0xe0c010))continue
        const c=wall ? masonry(u,v,seed) : belt ? roller(u,v,mask,index*2)
          : fragile ? shale(u,v-drop,seed,drop) : ledge(u,v,seed)
        if(!c && !rgb && y!==144)continue
        if(!c && rgb===0xff4030 && pose && underLedge(pose,x+u,y+v))continue
        paint(dst,i,c || (y===144 ? 0x271a32 : ink(mine,4*((y+v-24)*256+x+u-32))))
      }
    }
    debris.paint(src,dst)
  }
}
