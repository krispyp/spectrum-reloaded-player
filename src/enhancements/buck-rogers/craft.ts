// The renderer samples only the two drawn records and one alignment of
// each pose. The tape supplies the silhouette, including gaps in the wings.
const poses=[
  {ptr:32769,stride:5,h:18,dir:0},
  {ptr:33129,stride:4,h:22,dir:-1},
  {ptr:33481,stride:4,h:22,dir:1},
  {ptr:33833,stride:5,h:14,dir:0},
  {ptr:34113,stride:4,h:14,dir:-1},
  {ptr:34337,stride:4,h:14,dir:1}
]
const range=(start:number,n:number)=>Array.from({length:n},(_,i)=>start+i)
export const craftAddresses=[...range(0xc350,6),...range(0xc350+98,6),
  ...poses.flatMap(p=>range(p.ptr,p.stride*p.h))]

// Colour runs follow occupied pixels only. Read the bank from the raised
// wing down, reflecting the paint when the opposite wing lifts.
const level=['cc','wwwccwww','tt','wrwsttswrw','wrwscctwrw',
  'wlsswwllllwwsslw','srrwsbwwwwbswrrs',
  'LwwrrwwsbksssskbswwrrwwL','befeeksskeefeb','kbeebkkkkbeebk']
const bank=['rL','ww','ws','rs','ww','wsw','wwsrrw','ccwwsb',
  'wttwwlsbef','tssee','swwlbk','wsllwws','rwsbbk','wwbef','swe',
  'Lwrsbek','wwrsbkkk','wss','w','w','r','L']

// Packed colours in canvas byte order.
const paint:Record<string,number>={
  w:0xffe2f6ff,l:0xffe8ccd3,s:0xffc28f80,b:0xff864531,k:0xff40201a,
  c:0xffffed58,t:0xffaf6623,r:0xff5046ff
}
const jet=[0xffffae1e,0xfffff354,0xffffffbd,0xffffe33c]
const shade=[0xff31182d,0xff41223c]

function record(bytes:readonly number[],start:number,shadow:boolean){
  const a=start+(shadow?6:0)
  const ptr=bytes[a]+256*bytes[a+1],addr=bytes[a+4]+256*bytes[a+5]
  let mask=start+12
  for(const [i,p] of poses.entries()){
    const size=p.stride*p.h,shift=(ptr-p.ptr)/size
    if((i>=3)===shadow&&Number.isInteger(shift)&&shift>=0&&shift<4&&
      bytes[a+2]===p.stride&&bytes[a+3]===p.h&&addr>=0x4000&&addr<0x5800){
      const x=32+(addr&31)*8+2*shift
      const y=25+((addr>>5)&192)+((addr>>8)&7)+((addr>>2)&56)-p.h
      return {...p,x,y,mask}
    }
    mask+=size
  }
}

type Pose=NonNullable<ReturnType<typeof record>>
export function spacecraft(){
  const previous:Array<Pose|undefined>=[]
  let direction=0,turned=-100
  return (ink:Uint32Array,bytes:readonly number[],start:number,tick:number,space=false)=>{
    for(const slot of [0,1]){
      if(space&&slot)continue
      const current=record(bytes,start,slot===1)
      const old=previous[slot]
      previous[slot]=current
      // Scanout can still show the preceding record, sometimes for
      // only part of the height. Choose independently on each scanline.
      if(!current)continue
      const candidates=old&&old.ptr===current.ptr&&old.x===current.x&&old.y===current.y
        ?[current]:old?[current,old]:[current]
      const partial=new Set<number>()
      const rows=new Map<number,{pose:Pose,xs:number[],hits:number}>()
      for(const pose of candidates){
        const {x,y,h,stride,mask}=pose
        for(let j=0;j<h;j++){
          const row=y+j
          if(row<80||row>=216)continue
          const offset=mask+(h-j-1)*stride,xs:number[]=[]
          let hits=0
          for(let u=0;u<stride*8;u++){
            if(!(bytes[offset+(u>>3)]&(128>>(u&7))))continue
            xs.push(x+u)
            if(x+u<288&&ink[row*320+x+u]){
              hits++
              if(!slot)partial.add(row*320+x+u)
            }
          }
          if(hits>(rows.get(row)?.hits??0))rows.set(row,{pose,xs,hits})
        }
      }
      if(!rows.size)continue
      const visible=Array.from(rows.values())[0].pose
      if(!slot&&direction!==visible.dir){
        direction=visible.dir
        turned=tick
      }
      for(const [y,{pose,xs}] of rows){
        const j=y-pose.y
        const colors=(pose.dir?bank:level)[j]
        if(!slot&&colors?.length!==xs.length)continue
        for(let i=0;i<xs.length;i++){
          const x=xs[i],k=y*320+x
          if(x>=288||!ink[k])continue
          if(slot){
            ink[k]=shade[Number(i===0||i===xs.length-1||j<2)]
            continue
          }
          partial.delete(k)
          const key=colors[pose.dir>0?xs.length-1-i:i]
          const u=x-pose.x-(pose.dir?4:0)
          const sweep=(tick-turned)*4
          const across=direction<0?21-u:u
          const phase=(Math.floor(tick/2)+j+Number(u<12))%4
          let color=paint[key]
          if(key==='e')color=jet[phase]
          else if(key==='f')color=jet[phase===0?1:2]
          else if(key==='L')color=tick%48<5?0xffc6ffb4:paint.r
          else if(across>=sweep&&across<sweep+4&&'wsl'.includes(key))color=0xffffffdc
          ink[k]=color
        }
      }
      // Launch XOR can split a moving wing within one scanline.
      // Retain the few occupied fragments from the other alignment.
      for(const k of partial)ink[k]=paint.s
    }
  }
}
