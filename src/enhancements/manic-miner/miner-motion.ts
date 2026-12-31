import type {minerAnchor} from './cavern-art'
import {underLedge} from './central-terrain'
import {artworkFor} from '../artwork'
import {minerArtwork} from './miner-artwork'
import {regionHash} from '../frame-signature'

type Pose=NonNullable<ReturnType<typeof minerAnchor>>
type Trail={x:number,y:number,age:number,landing:boolean}

// The source lamp, brim, face and sole remain on their submitted rows.
// Keep the shoulders centred. A stationary jump keeps both legs under
// the belt, including when the player is pushing against a wall.
const poses={
  push:  ['...rr...','..cssc..','.csyysc.','.cttttc.','ggbbgbgg','..tbbt..','..tb.bt.'],
  tuck:  ['..rrr...','..cssc..','.csyysc.','gcttttcg','g.bbtng.','..ttbbn.','.tb..oo.'],
  lift:  ['...rr...','..cssc..','.csyysc.','gcttttcg','ggbbgbgg','..tbbt..','.nt..tn.'],
  open:  ['...rr...','..cssc..','.csyysc.','.cttttc.','ggbbgbgg','..tbbt..','.tb..tn.'],
  land:  ['..hhh...','..rrr...','.ccssc..','.csyysc.','gcttttcg','ggbbgbgg','.nn..nn.'],
  settle:['...rr...','..cssc..','.csyysc.','.cttttc.','ggbbgbgg','..tbbt..','.nb..bn.'],
}
const fabric:Record<string,number>={
  r:0xff4948,c:0x1caac3,s:0x87fff6,y:0xffec98,g:0xffbd73,h:0xba5535,
  t:0x269eee,b:0x225599,n:0x7bedff,o:0xee732d,
}
const forwardFace=['....ww','.yyyym','oyyyyo','.hhs..','.hfbf.','.hff..']
const frontFace=['..ww..','.yyyy.','oyyyyo','hffffh','hfbbfh','.ffff.']
const faceInk:Record<string,number>={
  w:0xfff9c5,y:0xffdf48,m:0xfff4a0,o:0xe67725,h:0xa14c34,
  s:0xffd99b,f:0xffcc89,b:0x151932,
}

// Check the actual cell beneath a visible sole. A repeated airborne pose
// or a guardian next to the boots is not evidence of a landing.
function supported(frame:ImageData,{x,y}:Pose,room:number){
  const row=y+16
  if(row%8 || row>144)return false
  const src=frame.data
  let checked=-1
  for(let u=x-4;u<=x+5;u++){
    const i=(row*320+u)*4
    if(src[i-1280]!==192 || src[i-1279]!==192 || src[i-1278]!==192)continue
    const cell=u&~7
    if(cell===checked)continue
    checked=cell
    const hash=regionHash(frame,cell,row,8,8)
    for(const role of ['terrain-1','terrain-2','terrain-3','terrain-4']){
      const tile=artworkFor(minerArtwork,room,role)
      if(tile && 'signature' in tile && tile.signature===hash)return true
      if(tile?.design==='belt' && regionHash(frame,cell,row+1,8,1)===tile.rail &&
          regionHash(frame,cell,row+3,8,5)===tile.base)return true
    }
  }
  return false
}

// On contact the Spectrum can paint the entire miner in the guardian's
// attribute before the walls flash. Keep only confirmed silhouette pixels.
// A belt may already have hidden the legs. Accept a complete head in
// that case, but require the same silhouette and one replacement ink.
function contactColours(suit:(x:number,y:number,pose:Pose)=>number){
  const offsets=new Uint32Array(16*14),colours=new Uint32Array(offsets.length)
  let head:Pose|undefined
  let count=0,age=0
  return (src:Uint8ClampedArray,dst:Uint8ClampedArray,pose:Pose|undefined,paper:number,reset:boolean)=>{
    if(reset)count=0
    if(pose){
      count=age=0
      for(let y=pose.y;y<pose.y+16;y++)for(let x=pose.x-6;x<=pose.x+7;x++){
        const i=4*(y*320+x)
        if(src[i]!==192 || src[i+1]!==192 || src[i+2]!==192)continue
        offsets[count]=i
        colours[count++]=dst[i]*65536+dst[i+1]*256+dst[i+2]
      }
      head=count===30 && offsets[0]===4*(pose.y*320+pose.x+2*pose.direction) &&
        offsets[count-1]<4*((pose.y+8)*320)?pose:undefined
      return
    }
    if(!count || (!head && count<60) || count>83 || ++age>9)return
    let ink=-1,missing=0
    for(let n=0;n<count;n++){
      const i=offsets[n],rgb=src[i]*65536+src[i+1]*256+src[i+2]
      if(!head && rgb===paper && ++missing<=2)continue
      if(head && rgb===0xc0c0c0)continue
      if(rgb===paper || rgb===0xc0c0c0 || (ink!==-1 && ink!==rgb)){
        count=0
        return
      }
      ink=rgb
    }
    if(ink===-1)return
    for(let n=0;n<count;n++){
      const i=offsets[n]
      if(!head && src[i]*65536+src[i+1]*256+src[i+2]!==ink)continue
      const colour=colours[n]
      dst[i]=colour>>16;dst[i+1]=(colour>>8)&255;dst[i+2]=colour&255
    }
    // A split copy may restore the silver boots before the helmet.
    if(head)for(let y=head.y+8;y<head.y+16;y++)for(let x=head.x-4;x<=head.x+5;x++){
      const i=4*(y*320+x)
      if(src[i]!==192 || src[i+1]!==192 || src[i+2]!==192)continue
      const colour=suit(x,y,head)
      dst[i]=colour>>16;dst[i+1]=(colour>>8)&255;dst[i+2]=colour&255
    }
  }
}

// The Cold Room landing can have black boots for one attribute copy.
// Require a recognised miner and the affected rows of the landing cell.
export function minerInk(room:number,pose:Pose,x:number,y:number,rgb:number){
  return rgb===0xc0c0c0 || (room===0 && rgb===0xff4030 && underLedge(pose,x,y)) ||
    (room===1 && !rgb && y>=pose.y+12 && x>=80 && x<96 && y>=136)
}

export function minerMotion(){
  const contact=contactColours(suit)
  let paper=0,ice=false
  let backing:(i:number)=>number
  let launchX:number|undefined
  let previous:Pose|undefined, trail:Trail|undefined
  let idle=0, rise=0, fall=0, grounded=false, impact=0
  function update(room:number,frame:ImageData,pose:Pose|undefined,reset:boolean){
    if(reset || !pose){
      launchX=undefined
      previous=undefined
      grounded=false
      trail=undefined
      rise=fall=impact=idle=0
    }
    if(impact)impact--
    if(trail && ++trail.age>=13)trail=undefined
    if(!pose)return
    const {x,y}=pose
    const dy=previous?y-previous.y:0
    const floor=supported(frame,pose,room)
    // A partial copy can put the two-pixel neck in the lamp row.
    // During a vertical jump the game keeps the takeoff facing.
    if(previous && launchX===x && previous.x===x && (rise || fall) && !floor){
      pose.direction=previous.direction
    }
    if(previous && (Math.abs(x-previous.x)>6 || Math.abs(dy)>6)){
      launchX=undefined
      rise=fall=impact=0
      trail=undefined
      grounded=false
    }else if(previous){
      if(dy<0){
        if(grounded && dy<=-2){
          launchX=previous.x
          trail={x:previous.x,y:previous.y+15,landing:false,age:0}
        }
        rise-=dy
        fall=impact=0
      }else if(dy>0){
        fall+=dy
        rise=0
      }
      // Require the boots to settle on the same row after real descent.
      if(!dy && floor){
        launchX=undefined
        if(fall>=5){
          impact=8
          trail={x,y:y+15,landing:true,age:0}
        }
        rise=fall=0
      }
    }
    idle=previous && floor && !dy && previous.x===x && previous.direction===pose.direction && !impact?idle+1:0
    grounded=floor
    previous=pose
  }

  // Colour inside the current silhouette. In air the glove rises, the
  // scarf lifts and the knees tuck. Keep the bright sole on the last row.
  function suit(x:number,y:number,pose:Pose){
    const v=y-pose.y, u=(x-pose.x-.5)*pose.direction
    const breath=idle>36 && idle%116<40
    const blink=idle>45 && idle%177<6
    const tuck=rise>3 || fall>0 && fall<6
    const dip=impact>=4?1:0
    if(v===0)return 0xfff9c5
    if(v===1)return u>1?0xfff4a0:u<0?0xffb02e:0xffdf48
    if(v===2)return u>1?0xffe07a:0xe67725
    if(v<=5){
      if(u<-.5)return v===3?0x542938:0xa14c34
      if(v===4 && u===1.5)return blink?0xd57e48:0x151932
      return v===5?0xf5985a:0xffd99b
    }
    if(v===6+dip || (v===7 && (u<0 || breath)) || (tuck && u<-2 && v===8))
      return u<0?0xe7364c:0xff7654
    const hand=10+dip
    if(Math.abs(u)>=2.5 && v<12){
      if(v>=hand)return v===hand?0xffda8c:0xe48a49
      return u<0?0x1caac3:0x93fff6
    }
    if(v<10+dip){
      if(v===8+dip && Math.abs(u)===1.5)return 0xffed9a
      return u<0?0x219add:0x52e3ed
    }
    if(v===10+dip)return u===.5?0xffdc60:0x6c3a42
    if(v===15)return 0xffdc96
    if(v===14 || (v===13 && (dip || tuck && u<0)))return u<0?0xa64832:0xee732d
    if(v===12 && (tuck || dip))return u<0?0x2161ac:0x7bedff
    return u<0?0x225599:0x269eee
  }

  // Affect paper alone. The light and grit cannot paint over platforms,
  // the moving belt, the guardian, a key or a single visible player pixel.
  function effects(dst:Uint8ClampedArray,src:Uint8ClampedArray,pose:Pose){
    function tint(x:number,y:number,a:number,frost=false){
      if(x<40 || x>=280 || y<24 || y>=144)return
      const i=(y*320+x)*4
      if(src[i]*65536+src[i+1]*256+src[i+2]!==paper)return
      dst[i]+=((frost?157:255)-dst[i])*a
      dst[i+1]+=(231-dst[i+1])*a
      dst[i+2]+=((frost?255:151)-dst[i+2])*a
    }
    const {x,y,direction}=pose
    const glance=idle%513
    const looking=glance>=235 && glance<301 && headClear(src,x,y)
    const airborne=launchX===x && (rise || fall) && headClear(src,x,y)
    const front=looking && (glance<243 || glance>=293)
    const d=looking?-direction:direction
    const pitch=impact ? impact/34 : rise ? -Math.max(.04,.22-rise*.008) : fall ? Math.min(.2,fall*.02) : 0
    for(let i=0;i<(front?0:35);i++){
      const half=1+Math.floor(i/6)
      const centre=y+1+Math.round(i*pitch)
      for(let j=-half;j<=half;j++){
        tint(x+(d>0?3:-2)+d*i,centre+j,.4*(1-i/35)*(1-.55*Math.abs(j)/half))
      }
    }
    if(looking || airborne){
      const rows=front?frontFace:forwardFace
      for(let j=0;j<6;j++)for(let u=0;u<6;u++){
        const i=4*((y+j)*320+x-2+u)
        const rgb=faceInk[rows[j][d>0?u:5-u]]
        dst[i]=rgb ? rgb>>16 : backing(i)
        dst[i+1]=rgb ? (rgb>>8)&255 : backing(i+1)
        dst[i+2]=rgb ? rgb&255 : backing(i+2)
      }
    }
    const apex=launchX!==undefined && Math.abs(x-launchX)<=1?poses.lift:poses.tuck
    const action=impact ? (impact>=5?poses.land:poses.settle)
      :rise ? (rise<10?poses.push:apex)
      :fall ? (fall<4?apex:poses.open) : undefined
    if(action)articulate(dst,src,pose,action)
    if(!trail)return
    const {age,landing}=trail
    for(const side of [-1,1])for(let j=0;j<(landing?4:2);j++){
      const t=(age-j)/10
      if(t<0 || t>=1)continue
      const offset=3+Math.round(t*(4+j*2))
      const h=Math.round(t*(1-t)*(landing?14-j*3:7))
      tint(trail.x+(side>0?1:0)+side*offset,trail.y-h,.8*(1-t),ice)
    }
  }
  // Never turn the actual player or cover a ledge. Only replace a fully
  // visible head, with the original feet and body still in place.
  function headClear(src:Uint8ClampedArray,x:number,y:number){
    for(let j=0;j<6;j++){
      let ink=0
      for(let u=-4;u<=5;u++){
        const i=4*((y+j)*320+x+u)
        const rgb=src[i]*65536+src[i+1]*256+src[i+2]
        if(rgb===paper)continue
        if(rgb!==0xc0c0c0 || u< -2 || u>3)return false
        ink++
      }
      if(!ink)return false
    }
    return true
  }
  function articulate(dst:Uint8ClampedArray,src:Uint8ClampedArray,pose:Pose,rows:string[]){
    const {x,y,direction}=pose
    let left=280,right=0,count=0,bodyRows=0
    for(let j=0;j<16;j++){
      let n=0
      for(let u=x-6;u<=x+7;u++){
        const i=4*((y+j)*320+u)
        if(src[i]!==192 || src[i+1]!==192 || src[i+2]!==192)continue
        left=Math.min(left,u)
        right=Math.max(right,u)
        n++
      }
      if(n && j>=6 && j<=12)bodyRows++
      count+=n
    }
    const width=right-left+1
    // A split copy can repeat a row or leave a gap above the shoulders.
    // Judge the rows being replaced independently of the hat and boots.
    if(![6,8,10].includes(width) || count<48 || bodyRows<6)return
    // A ledge or belt can own a whole attribute cell during the jump.
    // Retain the mask shading whenever the body is mixed with scenery.
    for(let j=6;j<=12;j++)for(let u=left;u<=right;u++){
      const i=4*((y+j)*320+u)
      const colour=src[i]*65536+src[i+1]*256+src[i+2]
      if(colour!==paper && colour!==0xc0c0c0)return
    }
    for(let j=6;j<=12;j++)for(let u=left;u<=right;u++){
      const i=4*((y+j)*320+u)
      const col=direction>0?u-left:right-u
      // Extra width belongs to the hands and stride, never the chest.
      const index=width===6 ? [0,2,3,4,5,7][col] : Math.max(0,Math.min(7,col-(width-8)/2))
      const rgb=fabric[rows[j-6][index]]
      if(rgb){
        dst[i]=rgb>>16
        dst[i+1]=(rgb>>8)&255
        dst[i+2]=rgb&255
      }else{
        dst[i]=backing(i)
        dst[i+1]=backing(i+1)
        dst[i+2]=backing(i+2)
      }
    }
  }
  return (room:number,frame:ImageData,dst:Uint8ClampedArray,pose:Pose|undefined,
    reset:boolean,paperColour:number,background:Uint8ClampedArray)=>{
    paper=paperColour
    ice=room===1
    const compact=background.length===256*128*4
    backing=compact ? i=>background[(Math.floor(i/1280)-24)*1024+i%1280-32*4] : i=>background[i]
    update(room,frame,pose,reset)
    const src=frame.data
    if(!pose)return contact(src,dst,pose,paper,reset)
    for(let y=pose.y;y<pose.y+16;y++)for(let x=pose.x-6;x<=pose.x+7;x++){
      const i=4*(y*320+x)
      const rgb=src[i]*65536+src[i+1]*256+src[i+2]
      if(!minerInk(room,pose,x,y,rgb))continue
      const colour=suit(x,y,pose)
      dst[i]=colour>>16
      dst[i+1]=(colour>>8)&255
      dst[i+2]=colour&255
    }
    effects(dst,src,pose)
    contact(src,dst,pose,paper,reset)
  }
}
