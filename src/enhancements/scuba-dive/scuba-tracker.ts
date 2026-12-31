type Pose={slot:number,w:number,h:number,rows:number[],first:number,left:number,top:number}
export type Match=Pose & {x:number,y:number,keep?:number[],split?:boolean,fringe?:number[],visibleRows?:number,restore?:number[],patch?:number[],hold?:number,launch?:{seat:number,d:number}}

// E34B sets bit 2 for a redraw during swimming ($81) or boarding ($01).
// Sometimes the diver returns one frame after the bit clears.
export function cameraRedraw(){
  let ready=-Infinity,waiting=false
  return (mode:number|undefined,tick:number,hasPose:boolean,complete=hasPose)=>{
    const active=mode===0x81||mode===1
    waiting=tick>ready&&tick-ready<=12&&(mode===0x85||mode===5||waiting&&active&&!hasPose)
    if(!waiting)ready=active&&complete?tick:-Infinity
    return waiting
  }
}

// Only called for the fingerprinted Durell tape. Read the S block locally.
// No original artwork ships with the renderer.
export function swimmingTable(tape:Uint8Array){
  const view=new DataView(tape.buffer,tape.byteOffset,tape.byteLength)
  let p=0
  while(view.getUint16(p,true)!==25858)p+=2+view.getUint16(p,true)
  return tape.subarray(p+3,p+3+0x51d4)
}

// The roof survives clipping of the bow and mast. During a moving redraw
// individual scanlines can be one pixel ahead of the rest of the vessel.
export function boatOrigin(ink:(x:number,y:number)=>number){
  const blue=0x2030c0
  if(ink(32,78)===blue&&ink(36,78)===blue){
    let end=37
    while(end<48&&ink(end,78)===blue)end++
    if(end<48)return end-34
  }
  for(let x=32;x<224;x++){
    // A moving mast can step left above the cabin mid-submission.
    // Anchor to the lower section that still agrees with the roof.
    if(x+34<224&&ink(x+6,74)===blue&&ink(x+7,77)===blue&&
       ink(x+22,76)===blue&&ink(x+21,78)===blue&&ink(x+34,78)===blue)return x+1
    if(ink(x,74)===blue&&ink(x,76)===blue&&
      (x+15>=224||ink(x+15,76)===blue))return x-6
    if(x<54&&ink(x,78)===blue&&ink(x+4,78)===blue&&ink(x+10,78)===blue&&
      [x,x+1,x+2].some(u=>ink(u,76)===blue))return x-20
    if(x<69&&ink(x,88)===0xc040c0&&ink(x,89)===0xc040c0&&ink(x,91)===0xc040c0&&
      ink(x-1,89)===0&&ink(x,85)===blue)return x-55
  }
}

// On the first vertical scroll only the last nine rows of the hull
// remain. Its long solid edge can otherwise pass for a clipped shark.
export function submergedBoat(data:Uint8ClampedArray,top=24){
  const on=(x:number,y:number)=>{
    const i=4*(y*320+x)
    return !!(data[i]||data[i+1]||data[i+2])
  }
  for(let x=32;x<=201;x++){
    if(!on(x,top)||x>32&&on(x-1,top))continue
    let edges=0,magenta=0
    for(const [j,dx] of [0,2,5,9,14].entries()){
      const y=top+j,u=x+dx
      if(!on(u-1,y)&&on(u,y)||!on(u,y)&&on(u+1,y))edges++
      for(let i=u+1;i<u+8;i++){
        const p=4*(320*y+i)
        if(data[p]===192&&data[p+1]===64&&data[p+2]===192)magenta++
      }
    }
    if(edges>=4&&magenta>=24)return x-8
  }
}

export function tracker(source:Uint8Array){
  const boat=source.subarray(0x2c9a,0x2d42),table=source.subarray(0x32cc,0x3c4c)
  const hash=(bytes:Uint8Array)=>bytes.reduce((h,b)=>(31*h+b)>>>0,0)
  if(table.length!==2432 || hash(table)!==1230800676 || hash(boat)!==2842899777)
    throw Error('Unexpected swimming table')
  const poses:Pose[]=[]
  for(let slot=0;slot<76;slot++){
    const rows=Array.from({length:16},(_,y)=>{
      const i=slot*32+y*2
      return table[i]*256+table[i+1]
    })
    if(!rows.some(Boolean))throw Error('Empty swimming pose')
    const top=rows.findIndex(Boolean)
    while(!rows[0])rows.shift()
    while(!rows.at(-1))rows.pop()
    const union=rows.reduce((a,b)=>a|b)
    const shift=Math.log2(union & -union)
    const w=32-Math.clz32(union)-shift
    poses.push({slot,w,top,left:Math.clz32(union)-16,h:rows.length,rows:rows.map(row=>row>>shift),
      first:Math.clz32(rows[0])-Math.clz32(union)})
  }
  const swimming=poses.slice(0,68)
  // Attribute cells can tint the tank or fins near the boat. A complete match must have black water
  // everywhere else inside its tight bounds. Never erase the padded 16x16 cell.
  function exact({data}:ImageData):Match|null|undefined{
    const rgb=(i:number)=>data[4*i]*65536+data[4*i+1]*256+data[4*i+2]
    const yellow=0xe0c010
    let panel=0
    for(let y=24;y<216;y+=4)for(let x=224;x<288;x+=4)
      if(rgb(y*320+x)===yellow)panel++
    if(panel<300)return null
    let found:Match|undefined
    for(let y=24;y<216;y++)for(let a=32;a<224;a++){
      const start=y*320+a
      if(!rgb(start) || (a>32 && rgb(start-1)))continue
      // Skip continuations of a vertical run above this candidate.
      if(y>24 && rgb(start-320))continue
    candidates:for(const pose of swimming){
        if(pose.slot===64)continue
        const {w,h,rows,first}=pose,x=a-first
        if(x<32 || x+w>224 || y+h>216)continue
        let gold=0
        for(let b=0;b<h;b++)for(let j=0;j<w;j++){
          const ink=rgb((y+b)*320+x+j)
          if(Boolean(rows[b]&(1<<(w-1-j)))!==Boolean(ink))continue candidates
          if(ink===yellow)gold++
        }
        if(gold<16)continue
        if(found)return null
        found={...pose,x,y}
      }
    }
    return found
  }


  // Capture the ink behind a confirmed swimmer by reversing its XOR draw.
  // A 2-pixel border permits the next move in either axis.
  const background=new Uint8Array(400)
  let last:Match|undefined
  const bit=(p:Pose,x:number,y:number)=>x>=0&&x<p.w&&y>=0&&y<p.h&&
    Boolean(p.rows[y]&(1<<(p.w-1-x)))
  function recover(prev:Match,ink:(x:number,y:number)=>number){
    const x0=prev.x-prev.left,y0=prev.y-prev.top
    let best:Match|undefined,score=10,tied=false
    // During a copy the Spectrum can submit a mixture of two kicks. Check
    // the entire local difference against both masks, including ink outside
    // the old rectangle. Retain the last complete pose for one submission.
    const changed:number[]=[]
    let yellow=0
    for(let j=-1;j<=16;j++)for(let i=-1;i<=16;i++){
      const colour=ink(x0+i,y0+j)
      if(colour===0xe0c010)yellow++
      if(Number(!!colour)!==background[(j+2)*20+i+2])changed.push((j+1)*18+i+1)
    }
    const mixed=!prev.split&&yellow>=8&&changed.length>=30&&changed.length<=68
    const outside=changed.filter(n=>!bit(prev,n%18-1-prev.left,Math.floor(n/18)-1-prev.top))
    const kickEvidence=mixed&&outside.length>0&&outside.length<changed.length-3&&
      outside.every(n=>ink(x0+n%18-1,y0+Math.floor(n/18)-1)===0xe0c010)
    let combination=false
    // Check the current silhouette against the previous clear background.
    // Require complete evidence for the special bent collecting pose.
    for(const p of swimming){
      if(p.slot===64)continue
      const turn=Math.abs((prev.slot>>2)-(p.slot>>2))
      if(prev.slot<65&&p.slot<65&&turn>1&&turn<15)continue
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
        const x=x0+p.left+dx,y=y0+p.top+dy
        if(x<32||x+p.w>224||y<24||y+p.h>216)continue
        if(kickEvidence&&!combination&&
          outside.every(n=>bit(p,n%18-1-p.left-dx,Math.floor(n/18)-1-p.top-dy))){
          // Every pixel common to both poses must still be present.
          combination=true
          for(let b=0;b<p.h&&combination;b++)for(let a=0;a<p.w;a++){
            if(!bit(p,a,b)||!bit(prev,x+a-prev.x,y+b-prev.y))continue
            if(Number(!!ink(x+a,y+b))===background[(b+p.top+dy+2)*20+a+p.left+dx+2]){
              combination=false
              break
            }
          }
        }
        let errors=0,gold=0,visible=0
        const keep:number[]=[]
        for(let j=0;j<p.h&&errors<=score;j++)for(let i=0;i<p.w;i++){
          const actual=ink(x+i,y+j),mask=bit(p,i,j)
          const behind=background[(j+p.top+dy+2)*20+i+p.left+dx+2]
          if((actual?1:0)!==(behind^Number(mask)))errors++
          if(mask&&actual){
            visible++
            if(actual===0xe0c010)gold++
          }
          if(!mask&&actual)keep.push(j*p.w+i)
        }
        if(errors>score||visible<20||errors>0&&(gold<8||p.slot>=65))continue
        if(errors===score && best){tied=true;continue}
        score=errors
        best={...p,x,y,keep}
        tied=false
      }
    }
    if(best&&!tied&&score===0&&(!combination||best.slot!==prev.slot||best.x!==prev.x||best.y!==prev.y))return best
    if(combination){
      const fringe=outside.map(n=>(y0+Math.floor(n/18)-1)*320+x0+n%18-1)
      return {...prev,split:true,fringe}
    }
    if(best&&!tied&&score<=5)return best
    // The moving fish can change several adjacent background pixels at once.
    // A complete previous mask with an intact yellow tail is still visible.
    const keep:number[]=[]
    let missing=0,tail=0
    for(let j=0;j<prev.h;j++)for(let i=0;i<prev.w;i++){
      const colour=ink(prev.x+i,prev.y+j)
      if(!bit(prev,i,j)){
        if(colour)keep.push(j*prev.w+i)
      }else if(!colour)missing++
      else if(colour===0xe0c010)tail++
    }
    if(!missing&&tail>=6&&keep.length<=16)return {...prev,keep,split:false,fringe:undefined}
    if(prev.split)return
    // A single submitted frame can contain two successive animation phases.
    // Never carry a pose into a blank frame, a scroll or a loss.
    let same=0,gold=0,count=0
    for(let j=0;j<prev.h;j++)for(let i=0;i<prev.w;i++){
      if(!bit(prev,i,j))continue
      count++
      const colour=ink(prev.x+i,prev.y+j)
      if(colour)same++
      if(colour===0xe0c010)gold++
    }
    if(same<count*.65||gold<8)return
    const fringe:number[]=[]
    // Remove residual yellow tips outside the last complete bounds for this
    // one mixed presentation. Keep non-diver ink visible inside the rectangle.
    for(let j=-1;j<=16;j++)for(let i=-1;i<=16;i++){
      const x=x0+i,y=y0+j
      if(x>=prev.x&&x<prev.x+prev.w&&y>=prev.y&&y<prev.y+prev.h)continue
      if(ink(x,y)===0xe0c010&&!background[(j+2)*20+i+2])fringe.push(y*320+x)
    }
    return {...prev,split:true,fringe,keep:keep.filter(n=>
      ink(prev.x+n%prev.w,prev.y+Math.floor(n/prev.w))!==0xe0c010)}
  }
  // On a camera step the actor disappears, then the first rows can arrive
  // before the rest. Require an unambiguous prefix at the translated anchor.
  let beforeScroll:Match|undefined,absent=0
  function reentry(prev:Match,ink:(x:number,y:number)=>number){
    let found:Match|undefined
    for(const [dx,dy] of [[0,-64],[0,64],[64,0],[-64,0]]){
      const ax=prev.x-prev.left+dx,ay=prev.y-prev.top+dy
      if(ax<33||ay<25||ax>207||ay>199)continue
      let left=18,top=18,right=-1,bottom=-1,n=0
      for(let j=-1;j<17;j++)for(let i=-1;i<17;i++){
        if(ink(ax+i,ay+j)!==0xe0c010)continue
        left=Math.min(left,i);top=Math.min(top,j)
        right=Math.max(right,i);bottom=Math.max(bottom,j);n++
      }
      if(n<16)continue
      candidates:for(const p of swimming){
        if((p.slot>>2)!==(prev.slot>>2))continue
        const rows=bottom-top+1
        if(rows>=p.h||rows<5)continue
        const union=p.rows.slice(0,rows).reduce((a,b)=>a|b)
        const x=ax+left-(Math.clz32(union)+p.w-32),y=ay+top
        if(Math.abs(x-p.left-ax)>1||Math.abs(y-p.top-ay)>1||x+p.w<=ax+right)continue
        for(let j=0;j<rows;j++)for(let i=0;i<p.w;i++){
          if(ink(x+i,y+j)!==(bit(p,i,j)?0xe0c010:0))continue candidates
        }
        if(found)return
        found={...p,x,y,visibleRows:rows}
      }
    }
    return found
  }
  // The boat and player are XORed into the same bitmap. Above the
  // waterline the clear colour is turquoise, below it is black.
  const sky=0x50c0b0,blue=0x2030c0
  const filled=(colour:number)=>colour!==0&&colour!==sky
  function restore(p:Pose,x:number,y:number,ink:(x:number,y:number)=>number,surface=true):Match{
    const restore=[]
    for(let j=0;j<p.h;j++)for(let i=0;i<p.w;i++){
      const c=ink(x+i,y+j)
      const above=surface&&y+j<88
      restore.push(!bit(p,i,j)?c:filled(c)?(above?sky:0):(above?blue:0xc040c0))
    }
    return {...p,x,y,restore}
  }
  const counts=new Uint8Array(65536)
  for(let i=1;i<counts.length;i++)counts[i]=counts[i>>1]+(i&1)
  const masks=new Uint16Array(320*48),changesAt=new Uint16Array(masks.length)
  function surface(ink:(x:number,y:number)=>number){
    if(ink(32,32)!==sky||ink(192,32)!==sky)return
    const b=boatOrigin(ink)??-128
    const hull=(i:number,y:number)=>i>=0&&i<56&&y>=73&&y<=96&&
      !!(boat[(y-73)*7+(i>>3)]&(128>>(i%8)))
    // The three launch seats are five pixels apart. The roll moves down
    // one scanline at a time and left every other scanline.
    let best:Match|undefined,score=Infinity
    const previous=last?.launch
    // A moving boat can sail on after the roll starts. Recover the
    // departure point from the last visible pose, independently of b.
    const departure=last&&previous&&previous.d>0?
      last.x-last.left-previous.seat+6+Math.ceil(previous.d/2):b
    // At launch the tail of a horizontal fish can cancel the diver.
    // Undo the proposed roll and require a complete fish, including gaps.
    function crossing(p:Pose,x:number,y:number){
      for(let i=0;i<p.w;i++)for(let j=0;j<p.h;j++){
        if(!bit(p,i,j)||filled(ink(x+i,y+j)))continue
        for(const base of [0x2285,0x2254])for(let phase=0;phase<3;phase++){
          const start=base+phase*16
          for(let v=0;v<8;v++)for(let u=0;u<16;u++){
            if(!(source[start+2*v+(u>>3)]&(128>>(u%8))))continue
            const ax=x+i-u,ay=y+j-v
            if(ax<32||ax>208||ay<98)continue
            let ok=true
            for(let k=0;k<128&&ok;k++){
              const a=ax+k%16,c=ay+(k>>4)
              const fish=!!(source[start+(k>>3)]&(128>>(k%8)))
              ok=filled(ink(a,c))===(fish!==!!bit(p,a-x,c-y))
            }
            if(!ok)continue
            // Outside the fish, the entire rest of the roll must agree.
            for(let k=0;k<p.w*p.h&&ok;k++){
              const dx=k%p.w,dy=Math.floor(k/p.w),a=x+dx,c=y+dy
              if(a>=ax&&a<ax+16&&c>=ay&&c<ay+8)continue
              ok=filled(ink(a,c))===!!bit(p,dx,dy)
            }
            if(ok)return true
          }
        }
        return false
      }
      return false
    }
    // Undo the proposed roll and locate the jellyfish's vertical stem.
    // Require the complete combined pattern below the boat, gaps included.
    function throughBell(p:Pose,x:number,y:number){
      if(y+p.h<98)return false
      let stem=-1
      for(let i=Math.max(32,x-2);i<Math.min(224,x+p.w+2);i++)if(filled(ink(i,97))!==!!bit(p,i-x,97-y)){
        if(stem>=0)return false
        stem=i
      }
      if(stem<36||stem>220)return false
      const left=stem-4
      phases:for(let phase=0;phase<3;phase++){
        let diver=0
        for(let j=96;j<Math.max(101,y+p.h);j++){
          const row=j<=100?source[0x2d43+16*phase+j-85]:0
          for(let i=Math.min(x,left);i<Math.max(x+p.w,left+8);i++){
            const bell=i>=left&&i<left+8&&!!(row&(128>>(i-left)))
            const on=!!bit(p,i-x,j-y)
            if(on)diver++
            if(filled(ink(i,j))!==(bell!==on))continue phases
          }
        }
        return diver>=7
      }
      return false
    }
    function check(slot:number,ax:number,ay:number,seat?:number,mode:'normal'|'detached'|'waterline'='normal'){
      const p=poses[slot],x=ax+p.left,y=ay+p.top
      if(x<32||x+p.w>224)return
      const d=ay-78
      const following=previous&&previous.seat===seat&&d>=previous.d&&d<=previous.d+2
      let missed=0,extra=0,agree=0
      for(let j=0;j<p.h;j++)for(let i=0;i<p.w;i++){
        const u=x+i-b,v=y+j
        const clear=seat&&u>=33&&u<seat+4&&v>=81&&v<=(slot===71&&seat!==38?87:86)
        const change=filled(ink(x+i,v))!==(!clear&&hull(u,v))
        if(mode!=='normal'&&(mode==='detached'||v!==87&&v!==88)&&!!bit(p,i,j)!==change)return
        if(bit(p,i,j)){
          if(change)agree++
          else missed++
        }else if(change)extra++
      }
      const rolling=slot===72||slot===73
      const error=missed*3+extra
      const pair=mode==='normal'&&slot>=73&&slot<=75&&agree>=8&&throughBell(p,x,y)
      if(!pair&&mode==='normal'){
        if(following&&(rolling||slot===71&&d>0)){
          if(agree<6||extra>48)return
        }else if(missed>(slot>=74&&following?5:slot===71&&seat===38&&d>0?3:1)||extra>(slot>=74&&following?25:slot===71?8:5)){
          if(slot!==75||agree<22||extra>16||!crossing(p,x,y))return
        }
      }
      const cost=mode==='detached'?-100:pair?-90:error+(following?0:8)-(slot===73&&agree>=25?30:0)
      if(cost>=score)return
      score=cost
      best=restore(p,x,y,ink)
      if(seat){
        best.launch={seat,d}
        if(d>12)return
        // At the waterline two animation phases can be XORed together.
        // Rebuild this strip from the hull without the departing crew.
        const patch=[]
        for(let v=80;v<=93;v++)for(let u=seat-12;u<seat+7;u++){
          if(u+b<32||u+b>=224)continue
          if(v<87&&u>=seat+4)continue
          const c=hull(u,v)&&!(u>=33&&v<87)?(v<88?blue:0xc040c0):(v<88?sky:0)
          patch.push(v*320+b+u,c)
        }
        // During the last step of the tuck the bottom row can already
        // extend past the repair strip as the boat travels left.
        if(slot===72&&d===5)for(let i=0;i<p.w;i++){
          const u=x+i-b
          if(u>=seat+7&&bit(p,i,p.h-1)&&ink(x+i,93)===0xc040c0&&!hull(u,93))
            patch.push(93*320+x+i,0)
        }
        best.patch=patch
      }
    }
    if(b>=0)for(const seat of [33,38,43]){
      for(let d=0;d<=21;d++){
        const slot=d<3?71:d<7?72:d<12?73:d<17?74:75
        // The final roll can start two rows early. Test its actual ink,
        // including when a fish cancels part of the previous silhouette.
        const test=(origin:number)=>{
          const ax=origin+seat-6-Math.ceil(d/2)
          check(slot,ax,78+d,seat)
          if(d===15||d===16)check(75,ax,78+d,seat)
        }
        if(previous?.seat===seat&&previous.d>0&&d>=previous.d&&d<=previous.d+2)test(departure)
        else test(b)
      }
    }
    // A replay can start two rows into a moving launch. The hull redraw
    // covers rows 87–88. Require both the head and the row below it.
    if(!best&&b>=0&&!previous)for(const seat of [33,38,43]){
      for(let drift=1;drift<=3;drift++)check(71,b+drift+seat-7,80,seat,'waterline')
    }
    for(const y of [79,80])for(const dx of [54,55,56,57,58])check(70,b+dx,y)
    // A moving hull can travel beyond the launch seat. Find a detached
    // roll by its top row anywhere below the waterline. A complete cell
    // outranks a partial roll suggested by strands across the hull.
    if(score>0)for(const slot of [74,75]){
      const p=poses[slot]
      for(let d=slot===74?13:15;d<=(slot===74?16:21);d++){
        const y=78+d+p.top
        if(y<97)continue
        for(let x=32;x<=224-p.w;x++){
          if(!filled(ink(x+p.first,y)))continue
          check(slot,x-p.left,78+d,previous?.seat??43,'detached')
          if(score<0)break
        }
        if(score<0)break
      }
      if(score<0)break
    }
    if(!best&&previous&&previous.d>=1&&previous.d<=11&&last&&
       Math.abs(departure-b)<=10&&(last.hold??0)<(last.slot===72?3:2))
      return {...restore(last,last.x,last.y,ink),hold:(last.hold??0)+1}
    if(best)return best
    // Near the hull even the fins can be blue or purple. Compare the
    // bitmap after subtracting the moving boat and its vacant seat.
    if(last&&last.slot>=69&&last.slot!==75)return
    const px=last?last.x-last.left:0,py=last?last.y-last.top:0
    if(last&&py>98&&last.slot!==75)return
    let found:Match|undefined,quality=0
    const range=last?2:0
    const left=last?Math.max(32,px-range):32,right=last?Math.min(208,px+range):208
    const top=last?py-range:80,bottom=last?py+range:98
    if(top<72||bottom>104)return
    const compare=last&&last.slot<64
    // Cache a 16-bit window at each possible left edge. Each row then
    // needs just an XOR and a population count, even on reacquisition.
    for(let y=top;y<=bottom+15;y++){
      let mask=0,changed=0
      for(let x=right+15;x>=left;x--){
        const actual=Number(filled(ink(x,y)))
        const behind=Number(hull(x-b,y)&&!(x-b>=33&&x-b<37&&y>=81&&y<87))
        const index=(y-72)*320+x
        masks[index]=mask=(mask>>1)|((actual^behind)<<15)
        if(compare){
          const prev=background[(y-py+2)*20+x-px+2]
          changesAt[index]=changed=(changed>>1)|((actual^prev)<<15)
        }
      }
    }
    for(let ay=top;ay<=bottom;ay++){
      for(let ax=left;ax<=right;ax++){
        const near=ax>=b-16&&ax<=b+60
        if(!near&&ay>88)continue
        candidates:for(const p of swimming){
          if(p.slot>=64)break
          const x=ax+p.left,y=ay+p.top
          const index=(y-72)*320+x,shift=16-p.w
          if(!last&&!(masks[index]&(32768>>p.first)))continue
          let hits=0,miss=0,extra=0,changes=0
          for(let j=0;j<p.h;j++){
            const pos=index+320*j,row=p.rows[j],actual=masks[pos]>>shift
            if(compare)changes+=counts[(changesAt[pos]>>shift)^row]
            hits+=counts[actual&row]
            miss+=counts[row&~actual]
            extra+=counts[actual&~row]
            if(miss>(last?46:6)||extra>(last?50:24))continue candidates
          }
          if(!near&&(!last||last.slot>=64)&&(miss||extra>2))continue
          if(!near&&last&&miss>6&&changes>8)continue
          const q=hits-miss-extra*.4
          const rank=compare&&changes<=18&&hits>=7?100-changes:q
          if(rank>quality&&((hits>=25&&q>(last?14:22))||rank>=82)){
            found=restore(p,x,y,ink)
            quality=rank
          }
        }
      }
    }
    // A repeating background can otherwise confirm its own stale pose
    // after the boat wipes the swimmer. Limit weak repeats to two frames.
    if(found&&last&&found.slot===last.slot&&found.x===last.x&&found.y===last.y&&py<=92&&quality<82){
      if((last.hold??0)>=2)return
      found.hold=(last.hold??0)+1
    }
    if(!found&&last&&last.slot<64&&py<=92&&(last.hold??0)<2){
      let visible=0
      for(let j=0;j<last.h;j++)visible+=counts[last.rows[j]&(masks[(last.y+j-72)*320+last.x]>>(16-last.w))]
      if(visible>=6)found={...restore(last,last.x,last.y,ink),hold:(last.hold??0)+1}
    }
    if(found){
      // The boat redraw can clear a strip through the middle of a kick.
      // Restore the hull before painting the complete swimmer.
      for(let j=0;j<found.h;j++)for(let i=0;i<found.w;i++){
        const u=found.x+i-b,v=found.y+j
        if(v<81||v>92||u<0||u>=56)continue
        const colour=hull(u,v)&&!(u>=33&&u<37&&v<87)?(v<88?blue:0xc040c0):(v<88?sky:0)
        found.restore![j*found.w+i]=colour
      }
    }
    return found
  }
  // The loss burst remains fixed while a fish may continue through it.
  function burst(prev:Match,ink:(x:number,y:number)=>number){
    const p=poses[69],x=prev.x-prev.left+p.left,y=prev.y-prev.top+p.top
    let n=0,other=0
    for(let j=0;j<p.h;j++)for(let i=0;i<p.w;i++){
      if(!filled(ink(x+i,y+j)))continue
      if(bit(p,i,j))n++
      else other++
    }
    if(n>=18&&other<90)return restore(p,x,y,ink)
  }
  // The screen can show parts of two kicks, a jelly and the hull in the
  // same cells. Use a submitted pointer only to narrow the visible search.
  let recent:Match|undefined
  function waterline(ink:(x:number,y:number)=>number,sample:number[]){
    if(sample.length!==7||ink(32,32)!==sky||ink(192,32)!==sky)return
    const [cx,cy,dx,dy,lo,hi,mode]=sample
    const slot=(lo+256*hi-0x92cc)/32
    const board=slot===70&&mode===1
    if(!board&&(mode!==129||slot<0||slot>=64||!Number.isInteger(slot)))return
    const ax=32+cx*8+dx,ay=24+cy*8+dy
    if(ay<79||ay>89||ax<32||ax>208)return
    const b=boatOrigin(ink)??-128
    if(board&&Math.abs(ax-b-56)>3)return
    const hull=(u:number,y:number)=>u>=0&&u<56&&y>=73&&y<=96&&
      !(u>=33&&u<37&&y>=81&&y<87)&&!!(boat[(y-73)*7+(u>>3)]&(128>>(u%8)))
    let best:Match|undefined,score=0
    for(const p of board?[poses[70]]:poses.slice(slot&~3,(slot&~3)+4)){
      for(let y=ay+p.top-1;y<=ay+p.top+1;y++)for(let x=ax+p.left-1;x<=ax+p.left+1;x++){
        if(x<32||x+p.w>224)continue
        let hits=0,miss=0
        for(let j=0;j<p.h;j++)for(let i=0;i<p.w;i++)if(bit(p,i,j)){
          if(filled(ink(x+i,y+j))!==hull(x+i-b,y+j))hits++
          else miss++
        }
        const q=hits-miss+(p.slot===slot?4:0)+12
        if(hits<20||q<=score)continue
        score=q
        best=restore(p,x,y,ink)
      }
    }
    // The hull can wipe a whole swimmer during its redraw. Bridge only
    // short overlaps at the sampled position beside a confirmed kick.
    if(!best&&!board&&recent&&recent.slot<64&&(recent.hold??0)<3&&ax>=b-12&&ax<b+56&&
       Math.abs(recent.x-recent.left-ax)<=2&&Math.abs(recent.y-recent.top-ay)<=2){
      const p=poses[slot]
      best=restore(p,ax+p.left,ay+p.top,ink)
      best.hold=(recent.hold??0)+1
    }
    if(best){
      // The restored swimmer is in front. Keep the actual colours outside
      // its bounds and let the compositor redraw the hull behind it.
      if(board||best.x<b+56&&best.x+best.w>b)best.restore!.fill(0)
    }
    return best
  }
  // In open water the animal and diver can cancel each other's ink so
  // neither silhouette survives. Undo a well supported kick locally before
  // looking for wildlife. Compare four phases at the sampled cell and
  // the preceding movement step. Reject solid rock and dense backgrounds.
  function underwater(ink:(x:number,y:number)=>number,sample:number[]){
    const [cx,cy,dx,dy,lo,hi]=sample
    const slot=(lo+256*hi-0x92cc)/32
    if(!Number.isInteger(slot)||slot<0||slot>=64)return
    let best:Match|undefined,score=0
    // A turn and an eight-pixel cell wrap can precede the new picture.
    const headings=new Set([slot&~3])
    if(last&&last.slot<64)headings.add(last.slot&~3)
    const shifts=dy===0?[0,-1,1,8]:dy===7?[0,-1,1,-8]:[0,-1,1]
    for(const heading of headings)for(let s=heading;s<heading+4;s++){
      const p=poses[s]
      for(const v of shifts)for(let u=-1;u<=1;u++){
        const x=32+cx*8+dx+p.left+u,y=24+cy*8+dy+p.top+v
        if(x<32||y<24||x+p.w>224||y+p.h>216)continue
        let hits=0,miss=0,extra=0
        for(let j=0;j<p.h&&miss<=12;j++)for(let i=0;i<p.w;i++){
          const c=ink(x+i,y+j)
          const on=c&&c!==0xc04010
          if(bit(p,i,j)){
            if(on)hits++
            else miss++
          }else if(on)extra++
        }
        const quality=hits-miss-extra*.5
        if(miss>12||hits<30||hits<miss*3||extra>hits||quality<=score)continue
        score=quality
        best=restore(p,x,y,ink,false)
      }
    }
    return best
  }
  function find(frame:ImageData,sample?:number[]):Match|undefined{
    const ink=(x:number,y:number)=>{
      const i=(320*y+x)*4,d=frame.data
      return d[i]*65536+d[i+1]*256+d[i+2]
    }
    if(frame.width!==320||frame.height!==240){last=undefined;return}
    const current=exact(frame)
    let pose=current===null?undefined:current??surface(ink)??(last&&(last.slot<68||last.slot===69)?burst(last,ink):undefined)??
      (last&&last.slot<68?recover(last,ink):undefined)
    if(current!==null&&sample?.[6]===129&&(sample[1]>=10||ink(32,32)!==sky)&&(!pose||pose.keep?.length))
      pose=underwater(ink,sample)??pose
    if(sample?.[6]===129&&pose&&pose.y<100&&ink(32,32)===sky){
      const aligned=(d:number)=>Math.abs(d)<=2||Math.abs(d-8)<=1
      if(pose.slot>=64||!aligned(pose.x-pose.left-32-sample[0]*8-sample[2])||
         !aligned(pose.y-pose.top-24-sample[1]*8-sample[3]))pose=undefined
    }
    if(current===null||pose){beforeScroll=undefined;absent=0}
    else if(last){beforeScroll=last;absent=1}
    else if(beforeScroll&&++absent<=10)pose=reentry(beforeScroll,ink)
    // A tight match can still have tips from the preceding kick just
    // outside its bounds. Remove only confirmed old ink on clear water.
    if(last&&pose&&!pose.split&&Math.abs(pose.x-pose.left-last.x+last.left)<=1&&
       Math.abs(pose.y-pose.top-last.y+last.top)<=1){
      for(let j=0;j<last.h;j++)for(let i=0;i<last.w;i++){
        const x=last.x+i,y=last.y+j
        if(x>=pose.x&&x<pose.x+pose.w&&y>=pose.y&&y<pose.y+pose.h)continue
        if(bit(last,i,j)&&ink(x,y)===0xe0c010&&!background[(j+last.top+2)*20+i+last.left+2])
          (pose.fringe??=[]).push(y*320+x)
      }
    }
    last=pose?.visibleRows?undefined:pose
    if(pose&&!pose.split&&!pose.visibleRows){
      const left=pose.x-pose.left-2,top=pose.y-pose.top-2
      for(let y=0;y<20;y++)for(let x=0;x<20;x++){
        background[y*20+x]=Number(filled(ink(left+x,top+y)))^Number(bit(pose,x-2-pose.left,y-2-pose.top))
      }
      for(const n of pose.fringe??[])background[(Math.floor(n/320)-top)*20+n%320-left]=0
    }
    recent=pose??(current!==null&&sample?waterline(ink,sample):undefined)
    return recent
  }
  // A shark can cover part of the diver without cancelling shared ink.
  // Test the exposed kick against the current bank close to the sampled
  // cell. The sample alone cannot place a swimmer or predict a move.
  function exposed({data}:ImageData,sample:number[],animals:{at:number,x:number,y:number,w:number,h:number,outline:number[]}[]){
    const [cx,cy,dx,dy,lo,hi]=sample
    const slot=(lo+256*hi-0x92cc)/32
    if(!Number.isInteger(slot)||slot<0||slot>=64&&slot!==68&&slot!==69)return
    const ax=32+cx*8+dx,ay=24+cy*8+dy
    // During a downward page change the next map cell can be sampled
    // while the picture still shows the previous 64-pixel band.
    const shifts=sample[6]===133?[0,64]:[0,-8,8]
    // A sideways move or loss burst can be one attribute column ahead.
    const columns=[0,-1,1,-8,8,-7,7,-9,9]
    const nearby=animals.filter(a=>a.x<ax+25&&a.x+a.w>ax-9&&
      shifts.some(s=>a.y<ay+s+17&&a.y+a.h>ay+s-1))
    if(!nearby.length&&slot<64)return
    const covered=new Set(nearby.flatMap(a=>a.outline.map(n=>a.at+n)))
    let best:Match|undefined,score=0
    for(const p of slot>=68?[poses[slot]]:poses.slice(slot&~3,(slot&~3)+4)){
      for(const shift of shifts)for(const v of [0,-1,1])for(const u of columns){
        const x=ax+p.left+u,y=ay+p.top+shift+v
        if(x<32||y<24||x+p.w>224||y+p.h>216)continue
        let hits=0,missing=0,cancelled=0
        const keep:number[]=[]
        for(let j=0;j<p.h&&missing<=4;j++)for(let i=0;i<p.w;i++){
          const n=(y+j)*320+x+i
          const on=!!(data[n*4]||data[n*4+1]||data[n*4+2])
          if(covered.has(n)){
            if(!on&&bit(p,i,j))cancelled++
            continue
          }
          if(bit(p,i,j)){
            if(on)hits++
            else missing++
          }else if(on)keep.push(j*p.w+i)
        }
        // Mixed scanlines can add background ink inside a perfectly
        // visible kick. Preserve it for the animal or terrain layer.
        const miss=missing+keep.length
        const strong=hits>=18&&missing<=Math.floor(hits/10)&&keep.length<=(slot>=68?16:8)
        if(!strong&&(hits<6||miss>2||Math.abs(u)>1))continue
        const quality=hits+cancelled*.25-missing*4-miss*.5+Number(p.slot===slot)
        if(quality<=score)continue
        score=quality
        // On a split kick the lower rows can still contain the preceding
        // legs, one scanline earlier. Keep unrelated ink between the fins.
        const previous=poses[(p.slot&~3)+((p.slot+3)&3)]
        const retained=missing&&slot<64?keep.filter(n=>!bit(previous,
          n%p.w+p.left-previous.left,Math.floor(n/p.w)+p.top-previous.top+1)):keep
        best={...p,x,y,keep:retained}
      }
    }
    return best
  }
  // Ink in an overlapping attribute cell can be entirely the animal's
  // colour. Require the complete swimmer after reversing the XOR, and
  // at least one cancelled pixel in the confirmed animal silhouette.
  function contact({data}:ImageData,a:{at:number,x:number,y:number,w:number,h:number,outline:number[]}){
    const mask=new Set(a.outline)
    const ink=(i:number)=>Boolean(data[i*4]||data[i*4+1]||data[i*4+2])!==mask.has(i-a.at)
    let found:Match|undefined
    for(let y=Math.max(24,a.y-15);y<Math.min(216,a.y+a.h);y++){
      for(let u=Math.max(32,a.x-15);u<Math.min(224,a.x+a.w+15);u++){
        const start=y*320+u
        if(!ink(start)||u>32&&ink(start-1)||y>24&&ink(start-320))continue
        candidates:for(const p of swimming){
          const x=u-p.first
          if(p.slot>=64||x<32||x+p.w>224||y+p.h>216||x>=a.x+a.w||x+p.w<=a.x)continue
          let crossed=false
          for(let j=0;j<p.h;j++)for(let i=0;i<p.w;i++){
            const n=(y+j)*320+x+i
            const on=bit(p,i,j)
            if(on!==ink(n))continue candidates
            if(on&&mask.has(n-a.at))crossed=true
          }
          if(!crossed)continue
          if(found)return
          found={...p,x,y}
        }
      }
    }
    return found
  }
  // A scanline can still show another kick one movement step away.
  // Only queried for unclaimed yellow after matching scenery and animals.
  function kickInk(p:Match,x:number,y:number){
    if(p.slot>=64)return false
    const u=x-p.x+p.left,v=y-p.y+p.top
    if(u< -1||u>16||v< -1||v>16)return false
    const first=p.slot&~3
    for(let i=first;i<first+4;i++){
      const q=poses[i]
      for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++)
        if(bit(q,u-q.left+j,v-q.top+k))return true
    }
    return false
  }
  function reset(){
    last=recent=beforeScroll=undefined
    absent=0
    background.fill(0)
  }
  return Object.assign(find,{exact,contact,exposed,kickInk,reset})
}
