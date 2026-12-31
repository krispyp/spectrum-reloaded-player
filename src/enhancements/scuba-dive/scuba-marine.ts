// Patterns are read only from the recognised local tape, starting at 0x6000.
// The octopus uses 8x8 tiles. Free swimmers use consecutive scanlines.
type Kind='jelly'|'octopus'|'fish'|'shark'|'squid'|'eel'|'shoal'|'ray'|'needle'|'lobster'
type Shape={turning:boolean,outline:number[],kind:Kind,phase:number,left:boolean,vertical:boolean,w:number,h:number,ink:number[],blank:number[],
  x0:number,x1:number,y0:number,y1:number}
export type Animal=Shape & {at:number,x:number,y:number}
type Anchor={shape:Shape,offset:number}

// A tiled redraw can cross the beam repeatedly. At a stationary, aligned
// origin require each complete display byte to belong to one of two poses.
function tiledTransition(a:Animal,shapes:Shape[],ink:number[]){
  if(a.x%8||a.x<32||a.x+a.w>224||a.y<24||a.y+a.h>216)return
  const pack=(pixels:number[])=>{
    const bytes=new Uint8Array(a.h*a.w/8)
    for(const n of pixels)bytes[(Math.floor(n/320)*a.w+n%320)>>3]|=128>>(n&7)
    return bytes
  }
  const before=pack(a.outline),shown=pack(ink)
  for(const shape of shapes){
    if(shape.kind!==a.kind||Math.abs(shape.phase-a.phase)!==1)continue
    const after=pack(shape.outline)
    let old=0,fresh=0
    for(let i=0;i<shown.length;i++){
      if(shown[i]!==before[i])fresh++
      if(shown[i]!==after[i])old++
    }
    if(!old||!fresh||!shown.every((b,i)=>b===before[i]||b===after[i]))continue
    return {...(fresh>old?shape:a),x:a.x,y:a.y,at:a.at,ink}
  }
}

function splitSwimmer(a:Animal,shapes:Shape[],mask:Uint8Array){
  const fixed=a.kind==='octopus'
  const dxMax=fixed?0:2,dyMax=fixed?0:1
  const old=new Set(a.outline)
  const ink:number[]=[]
  let errors=0
  for(let y=-dyMax;y<a.h+dyMax;y++)for(let x=-dxMax;x<a.w+dxMax;x++){
    if(a.x+x<32||a.x+x>=224||a.y+y<24||a.y+y>=216)continue
    const n=y*320+x
    if(mask[a.at+n]===1)ink.push(n)
    if(mask[a.at+n]!==2&&old.has(n)!==(mask[a.at+n]===1))errors++
  }
  if(ink.length<16||!errors)return
  // The beam can cross a redraw inside a row. Advance both sorted
  // outlines to the next screen byte, skipping already assigned pixels.
  let best=fixed?1:Math.min(errors,Math.floor(ink.length*.06)+1),result:Animal|undefined
  for(const shape of shapes){
    if(shape.kind!==a.kind||shape.w!==a.w||shape.h!==a.h)continue
    if(!shape.turning&&!a.turning&&shape.left!==a.left)continue
    for(let dy=-dyMax;dy<=dyMax;dy++)for(let dx=-dxMax;dx<=dxMax;dx++){
      const delta=dy*320+dx
      let mismatch=errors
      let i=0,j=0
      while(i<a.outline.length||j<shape.ink.length){
        const next=Math.min(a.outline[i]??Infinity,(shape.ink[j]??Infinity)+delta)
        const end=((a.at+next)|7)+1-a.at
        const row=Math.floor((next+dxMax)/320)
        while(i<a.outline.length&&a.outline[i]<end){
          const n=a.outline[i++]
          if(a.x+n%320>=32&&a.x+n%320<224&&a.y+row>=24&&a.y+row<216&&mask[a.at+n]!==2)
            mismatch+=mask[a.at+n]===1?1:-1
        }
        while(j<shape.ink.length&&shape.ink[j]+delta<end){
          const n=shape.ink[j++]
          if(a.x+dx+n%320>=32&&a.x+dx+n%320<224&&a.y+row>=24&&a.y+row<216&&mask[a.at+n+delta]!==2)
            mismatch+=mask[a.at+n+delta]===1?-1:1
        }
        if(mismatch>=best)continue
        best=mismatch
        const owned=ink.filter(n=>n<end?shape.ink.includes(n-delta):old.has(n))
        result=row<a.h/2?{...a,ink:owned}:{...shape,x:a.x+dx,y:a.y+dy,at:a.at+delta,ink:owned.map(n=>n-delta)}
        if(!best)return result
      }
    }
  }
  return fixed?tiledTransition(a,shapes,ink):result
}

export function marineTracker(bytes:Uint8Array,register?:(shape:Shape)=>void){
  function missingLimit(shape:Shape,size:number){
    if(shape.kind==='shark')return size<48?0:Math.floor(size*(size<120 ? .2 : .36))
    return Math.floor(size*(shape.w<24 ? .07 : .12))
  }
  const index:Anchor[][]=new Array(65536)
  // Alternate scanlines in the same animation bank. A submitted picture
  // can contain the beginning of one pose and the end of the previous one.
  const banks=new Map<number[],number[][][]>()
  const sharks:Shape[]=[]
  const swimmers:Shape[]=[]

  // Index the boundary scanline for each possible cut. The rest of the
  // visible crop must match exactly, even if the main anchors are offscreen.
  type EdgeAnchor=Anchor & {probe:number}
  const edges=Array.from({length:4},()=>new Map<number,EdgeAnchor[]>())
  function series(kind:Kind,w:number,h:number,count:number,bases:number[],turning=false){
    const bank=Array.from({length:h},()=>[] as number[][])
    for(const [direction,base] of bases.entries())for(let phase=0;phase<count;phase++){
      const start=base-0x6000+phase*w*h/8
      const ink:number[]=[],blank:number[]=[]
      const bit=(x:number,y:number)=>{
        const offset=kind==='octopus'?(y>>3)*w+(x>>3)*8+y%8:y*w/8+(x>>3)
        return !!(bytes[start+offset]&(128>>(x%8)))
      }
      for(let y=0;y<h;y++)for(let x=0;x<w;x++)(bit(x,y)?ink:blank).push(y*320+x)
      banks.set(ink,bank)
      for(let y=0;y<h;y++){
        const row=ink.filter(n=>Math.floor(n/320)===y).map(n=>n%320)
        if(row.length)bank[y].push(row)
      }
      const xs=ink.map(n=>n%320)
      const left=!!direction!==(turning&&phase>=count/2)
      const shape={turning,outline:ink,kind,w,h,phase,left,vertical:w<h&&kind!=='jelly',ink,blank,
        x0:Math.min(...xs),x1:Math.max(...xs),y0:Math.floor(ink[0]/320),y1:Math.floor(ink.at(-1)!/320)}
      register?.(shape)
      if(kind==='shark')sharks.push(shape)
      if(kind!=='shark'&&kind!=='jelly')swimmers.push(shape)
      for(let side=0;side<4;side++){
        const across=side<2?h:w,depth=side<2?w:h
        // For an exact single-edge crop the opposite tip must survive.
        // Count pixels by depth once to exclude crops with <6 visible.
        const counts=new Uint16Array(depth)
        let probe=0,extent=-1
        for(const n of ink){
          const v=side<2?n%320:Math.floor(n/320)
          const distance=side%2?depth-1-v:v
          counts[distance]++
          if(distance>extent){extent=distance;probe=n}
        }
        for(let i=depth-2;i>=0;i--)counts[i]+=counts[i+1]
        for(let cut=0;cut<depth;cut++){
          if(counts[side%2?depth-1-cut:cut]<6)continue
          const at=(i:number)=>side<2?bit(cut,i):bit(i,cut)
          let key=0,offset=0,best=0
          for(let i=0;i<across;i++){
            key=(key*2+Number(at(i)))&255
            if(i>=7&&key>best){best=key;offset=i-7}
          }
          if(!best)continue
          const list=edges[side].get(best)??[]
          list.push({shape,probe,offset:side<2?offset*320+cut:cut*320+offset})
          edges[side].set(best,list)
        }
      }
      // Prefer distinctive patches across the figure so one interrupted
      // scanline or a clipped tail doesn't remove every candidate.
      const patches=[]
      for(let y=0;y<=h-4;y++)for(let x=0;x<=w-4;x++){
        let key=0,edges=0
        for(let i=0;i<16;i++){
          const on=+bit(x+i%4,y+(i>>2))
          if(i%4&&on!==(key&1))edges++
          if(i>=4&&on!==((key>>3)&1))edges++
          key=key*2+on
        }
        patches.push({key,x,y,edges})
      }
      const chosen:typeof patches=[]
      for(const p of patches.sort((a,b)=>b.edges-a.edges)){
        if(p.edges<6||chosen.some(q=>Math.abs(q.x-p.x)<4&&Math.abs(q.y-p.y)<4))continue
        chosen.push(p)
        ;(index[p.key]??=[]).push({shape,offset:p.y*320+p.x})
        if(chosen.length===(w>=24?12:4))break
      }
      // A nose or tail can enter before any central anchor. Register
      // distinctive patches at both ends of the visible silhouette.
      if(w>=24&&kind!=='octopus'){
        for(const edge of [shape.x0,shape.x1-3]){
          for(const upper of [true,false]){
            const p=patches.find(q=>q.x===edge&&q.edges>=4&&(q.y<h/2)===upper)
            if(p&&!chosen.includes(p))(index[p.key]??=[]).push({shape,offset:p.y*320+p.x})
          }
        }
        for(const upper of [true,false]){
          const p=patches.find(q=>q.edges>=5&&(upper?q.y<6:q.y>=h-9))
          if(p&&!chosen.includes(p))(index[p.key]??=[]).push({shape,offset:p.y*320+p.x})
        }
      }
    }
  }
  series('jelly',8,16,3,[0x8d43])
  series('octopus',48,32,5,[0x8d74])
  series('fish',16,8,3,[0x8285,0x8254])
  series('fish',8,16,3,[0x8316,0x8347])
  series('shark',56,24,4,[0x6a26,0x70b7])
  series('shark',48,16,4,[0x6364,0x64e5])
  series('needle',32,8,4,[0x7c4f,0x7bce])
  series('squid',24,8,4,[0x60d9,0x6000])
  series('squid',8,24,4,[0x61b2,0x628b])
  series('eel',32,8,4,[0x7dd0,0x7ef1])
  series('eel',8,32,4,[0x8133,0x8012])
  series('ray',24,8,3,[0x798a,0x7a1b])
  series('ray',8,24,3,[0x7aac,0x7af5])
  series('shoal',24,24,3,[0x7748,0x7869])
  series('lobster',56,16,4,[0x83d8,0x8839])
  // Turning sequences use narrower silhouettes in the same cells.
  series('shark',56,24,6,[0x6cc7,0x7358],true)
  series('shark',48,16,5,[0x6666,0x6846],true)
  series('needle',32,8,4,[0x7d50,0x7cd0],true)
  series('lobster',56,16,6,[0x8599,0x89fa],true)
  series('squid',24,8,5,[0x613a,0x6061],true)
  series('squid',8,24,5,[0x6213,0x62ec],true)
  series('eel',32,8,5,[0x7e51,0x7f72],true)
  series('eel',8,32,5,[0x81b4,0x8093],true)
  series('ray',24,8,3,[0x79d3,0x7a64],true)
  series('ray',8,24,3,[0x7b86,0x7b3e],true)
  series('shoal',24,24,1,[0x7821,0x7942],true)
  series('fish',16,8,3,[0x82e6,0x82b6],true)
  series('fish',8,16,3,[0x8378,0x83a8],true)
  // At the waterline the bell can be XORed with a diver or vessel.
  // The eight lower rows distinguish the phases independently.
  const bells=Array.from(new Set(index.flat().map(a=>a.shape).filter(s=>s.kind==='jelly')))
  const mask=new Uint8Array(320*240)
  const rows=new Uint8Array(mask.length)
  let previous:{animal:Animal,colour:number}[]=[]
  let lastBells:Animal[]=[]
  let lastSwim:Animal[]=[]
  let held=new Map<Animal,number[]>()
  // Several consecutive submissions often have the same foreground.
  // Reuse only the geometric candidates, before any colour, overlap or
  // history decisions. Those still run on every submitted picture.
  const priorMask=new Uint8Array(mask.length)
  type Hit=Animal & {quality:number}
  type Partial={at:number,shape:Shape}
  let cached:{hits:Hit[],crossings:Animal[],partial:Partial[]}|undefined
  function candidates(){
    const hits:(Animal & {quality:number})[]=[]
    const crossings:Animal[]=[]
    const partial:Partial[]=[]
    for(let y=27;y<216;y++)for(let i=y*320+35;i<y*320+224;i++){
      const key=rows[i-960]*4096+rows[i-640]*256+rows[i-320]*16+rows[i]
      if(key===0||key===65535)continue
      const list=index[key]
      if(!list)continue
      for(const {shape,offset} of list){
        const at=i-963-offset,top=y-3-Math.floor(offset/320),x=at-top*320
        // Several patches of an intact swimmer can nominate the same
        // winner. If displaced by a rival it must compete again.
        if(hits.some(a=>a.at===at&&a.outline===shape.outline))continue
        let {ink,blank}=shape
        if(x<32||x+shape.w>224||top<24||top+shape.h>216){
          if(shape.w<24&&shape.kind!=='fish'&&shape.kind!=='jelly')continue
          // Reject edge candidates before allocating clipped masks.
          const l=32-x,r=224-x,t=(24-top)*320,b=(216-top)*320
          let count=0,miss=0
          for(let j=0;j<ink.length;j++){
            const n=ink[j]
            if(n<t||n>=b||n%320<l||n%320>=r)continue
            count++
            if(!mask[at+n])miss++
          }
          if(count<(shape.kind==='shark'?10:Math.min(20,shape.ink.length*.45)))continue
          if(miss>missingLimit(shape,count))continue
          const inside=(n:number)=>n>=t&&n<b&&n%320>=l&&n%320<r
          ink=ink.filter(inside)
          blank=blank.filter(inside)
        }
        let lost=0,extra=0
        const tip=shape.kind==='shark'&&ink.length<48
        const shark=shape.kind==='shark'
        const limit=missingLimit(shape,ink.length)
        for(const n of ink)if(!mask[at+n]&&++lost>limit)break
        const tolerance=tip?1:ink.length*(lost>ink.length*.28 ? .12 : lost>ink.length*.12 ? .32 : .55)
        if(lost<=limit)for(const n of blank)if(mask[at+n]&&++extra>tolerance)break
        // Keep a distinctive end for a stricter test behind another body.
        if((lost>limit||extra>tolerance)&&shape.h===8&&shape.w>=16&&ink===shape.ink&&
          (offset%320<=shape.x0+6||offset%320>=shape.x1-9))partial.push({at,shape})
        if(lost>limit)continue
        if(ink.length>=20&&lost<=ink.length*(shark&&shape.turning ? .16 : .12)&&
          !crossings.some(a=>a.at===at&&a.outline===shape.outline))
          crossings.push({...shape,at,x,y:top,ink})
        if(extra>tolerance||!shark&&ink.length<shape.ink.length*.45)continue
        const quality=ink.length-lost*2-extra*.25
        const prior=hits.find(a=>Math.abs(a.x-x)<3&&Math.abs(a.y-top)<3)
        if(prior&&prior.quality>=quality)continue
        if(prior)hits.splice(hits.indexOf(prior),1)
        hits.push({...shape,at,x,y:top,quality,ink})
      }
    }
    for(let side=0;side<4;side++){
      const step=side<2?320:1
      const start=[24*320+32,24*320+223,24*320+32,215*320+32][side]
      let key=0
      for(let i=0;i<192;i++){
        key=(2*key+mask[start+i*step])&255
        if(!key||i<7)continue
        const anchors=edges[side].get(key)
        if(!anchors)continue
        for(const {shape,offset,probe} of anchors){
          const at=start+(i-7)*step-offset
          if(!mask[at+probe])continue
          // A left-clipped origin can precede column zero by up to 23 pixels.
          const y=Math.floor((at+32)/320),x=at-y*320
          // A school can straddle two boundaries. The anchor and probe
          // must both be visible, but the rest is clipped on both axes.
          if(x>=32&&x+shape.w<=224&&y>=24&&y+shape.h<=216)continue
          const l=32-x,r=224-x,t=(24-y)*320,b=(216-y)*320
          let matches=true
          for(let j=0;j<shape.ink.length;j++){
            const n=shape.ink[j]
            if(n>=t&&n<b&&n%320>=l&&n%320<r&&!mask[at+n]){matches=false;break}
          }
          if(!matches)continue
          const inside=(n:number)=>n>=t&&n<b&&n%320>=l&&n%320<r
          const ink=shape.ink.filter(inside)
          if(ink.length<6)continue
          if(ink.length>=10)crossings.push({...shape,x,y,at,ink})
          if(shape.blank.some(n=>inside(n)&&mask[at+n]))continue
          hits.push({...shape,x,y,at,ink,quality:ink.length})
        }
      }
    }
    return {hits,crossings,partial}
  }
  return (d:Uint8ClampedArray,surface=false,continuous=false,original=d,demo=false,belowBoat=false,boat?:number,
          diver?:{x:number,y:number,w:number,h:number})=>{
    const rgb=(i:number)=>d[4*i]*65536+d[4*i+1]*256+d[4*i+2]
    let same=continuous&&!!cached
    for(let y=24;y<216;y++){
      let row=0
      for(let i=y*320+32;i<y*320+224;i++){
        const c=rgb(i)
        mask[i]=+(!!d[i*4+3]&&!!c&&c!==0x50c0b0&&c!==0xc04010&&c!==0xc0c0c0)
        if(mask[i]!==priorMask[i])same=false
        rows[i]=row=((row<<1)&15)|mask[i]
      }
    }
    if(!same){
      cached=candidates()
      priorMask.set(mask)
    }
    const hits=cached!.hits.map(a=>({...a}))
    const crossings=cached!.crossings.slice()
    if(surface)for(const shape of bells){
      const strands=shape.ink.filter(n=>n>=8*320)
      const gaps=shape.blank.filter(n=>n>=8*320)
      for(let x=32;x<=216;x++){
        const at=85*320+x
        if(shape.ink.every(n=>mask[at+n])){
          hits.push({...shape,x,y:85,at,quality:shape.ink.length})
          continue
        }
        // A launch can cancel one of the last four pixels for several
        // updates. Follow the confirmed bell only while its independent
        // upper strands and the phase-specific tip still agree.
        if(continuous&&boat!==undefined&&x+8>boat&&x<=boat+56&&
          mask[at+shape.ink[shape.ink.length-1]]&&
          lastBells.some(a=>a.x===x&&a.phase===shape.phase||
            a.x+1===x&&(a.phase+1)%3===shape.phase)&&
          strands.filter(n=>mask[at+n]).length>=strands.length-2&&
          gaps.filter(n=>mask[at+n]).length<=2){
          hits.push({...shape,x,y:85,at,quality:strands.length})
          continue
        }
        // A passing hull hides the cap and the stern ladder can wipe
        // row 96 too. Rows 97–100 are clear
        // of the hull and the final strand distinguishes all three poses.
        if(boat!==undefined&&x+8>boat&&x<=boat+56&&mask[at+12*320+4]&&
          strands.every(n=>n<12*320||mask[at+n])&&
          gaps.every(n=>n<12*320||!mask[at+n])&&
          strands.some(n=>n>=11*320&&n<12*320&&(mask[at+n]||
            original[4*(at+n)]===192&&original[4*(at+n)+2]===192))){
          hits.push({...shape,x,y:85,at,quality:strands.length})
          continue
        }
        if(mask[at+14*320+4]&&strands.every(n=>n<11*320||mask[at+n])&&
          gaps.every(n=>n<11*320||!mask[at+n])&&
          strands.filter(n=>n<11*320&&mask[at+n]).length>=2){
          hits.push({...shape,x,y:85,at,quality:strands.length})
          continue
        }
        if(!strands.every(n=>mask[at+n]||original[4*(at+n)]===192&&original[4*(at+n)+2]===192))continue
        if(strands.filter(n=>mask[at+n]).length<6||gaps.filter(n=>mask[at+n]).length>3)continue
        hits.push({...shape,x,y:85,at,quality:strands.length})
      }
    }
    // A raster split can show the new cap with the previous tail. The
    // last four rows lie below even the ladder. Require a single cut
    // between two consecutive poses and verify the gaps on both sides.
    if(continuous)for(const a of lastBells){
      if(a.y===21&&!surface){
        if(hits.some(b=>b.kind==='jelly'&&b.y===21&&Math.abs(b.x-a.x)<=1))continue
        // Below the first camera step the cap is clipped. A cut can
        // land anywhere in the strands, not only below the ladder.
        const split=splitSwimmer(a,bells,mask)
        if(split)hits.push({...split,quality:split.ink.length})
        continue
      }
      if(!surface||a.y!==85)continue
      if(a.x<32||a.x>215)continue
      const next=bells.find(s=>s.phase===(a.phase+1)%3)!
      // A split can also run through the middle of the 9-pixel union
      // at a Spectrum display byte boundary.
      const cuts=[13*320,14*320,15*320]
      if(mask[a.at+14*320+4]&&mask[a.at+5]&&mask[a.at+6]){
        for(let j=8;j<=12;j++)cuts.push(j*320,j*320+8-a.x%8)
      }
      for(const cut of cuts){
        const tail=a.outline.filter(n=>n>=cut)
        const head=next.ink.filter(n=>n+1<cut).map(n=>n+1)
        const ink=[...head,...tail]
        let exact=true
        // For a cut above the ladder demand the entire exposed picture.
        for(let j=cut<13*320?0:12;j<16&&exact;j++)for(let u=0;u<=8;u++){
          const n=j*320+u
          if(!!mask[a.at+n]!==ink.includes(n)){exact=false;break}
        }
        if(!exact||cut>=13*320&&!head.some(n=>n>=8*320&&n<12*320&&mask[a.at+n]))continue
        for(let i=hits.length-1;i>=0;i--){
          const b=hits[i]
          if(b.kind==='jelly'&&b.y===85&&(b.x===a.x||b.x===a.x+1))hits.splice(i,1)
        }
        hits.push({...next,x:a.x+1,y:85,at:a.at+1,ink:ink.map(n=>n-1),quality:ink.length})
        break
      }
    }
    // A fin can resemble a whole small fish. Assign shared ink to the
    // strongest complete silhouette before accepting smaller neighbours.
    const animals:Animal[]=[]
    // The octopus is stationary. A few rows of the next arms can already
    // be visible even when the rest still matches the old pose.
    if(continuous)for(const a of lastSwim){
      if(a.kind!=='octopus')continue
      const split=splitSwimmer(a,swimmers,mask)
      if(split)hits.unshift({...split,quality:split.ink.length})
    }
    for(const hit of hits.sort((a,b)=>b.quality-a.quality)){
      if(hit.ink.some(n=>mask[hit.at+n]===2)){
        // Two bells at the ladder can share one column. Require an
        // independent trailing strand and a neighbouring confirmed bell.
        if(!surface||hit.kind!=='jelly'||hit.y!==85||mask[hit.at+12*320+4]!==1||
          !animals.some(a=>a.kind==='jelly'&&a.y===85&&Math.abs(a.x-hit.x)===7))continue
      }
      hit.ink=hit.ink.filter(n=>mask[hit.at+n]===1)
      for(const n of hit.ink)mask[hit.at+n]=2
      animals.push(hit)
    }
    // The upper strands can advance one column before the tail. At
    // the stern require both complete new rows in the original picture
    // before taking any additional ink from the repaired mask.
    if(surface&&boat!==undefined)for(const a of animals){
      if(a.kind!=='jelly'||a.y!==85||a.x<boat+32||a.x>boat+55||a.x>=216)continue
      const next=bells.find(s=>s.phase===(a.phase+1)%3)!
      const upper=next.ink.filter(n=>n>=8*320&&n<10*320)
      if(!upper.every(n=>original[(a.at+n+1)*4]===192&&original[(a.at+n+1)*4+2]===192))continue
      for(const n of upper)if(mask[a.at+n+1]===1){
        a.ink.push(n+1)
        mask[a.at+n+1]=2
      }
    }
    // At the waterline one bell can erase part of its neighbour while
    // moving a pixel. Require independent strands and confine all missing
    // ink to the other bell's current or immediately preceding footprint.
    for(const a of animals.slice()){
      // One camera step clips the same surface bells by three rows.
      if(a.kind!=='jelly'||!(surface&&a.y===85||a.y===21))continue
      const first=Math.max(0,24-a.y)*320
      let best:Animal|undefined
      for(let x=Math.max(32,a.x-7);x<=Math.min(216,a.x+7);x++){
        if(x===a.x)continue
        const at=a.y*320+x
        for(const shape of bells){
          const ink=shape.ink.filter(n=>n>=first&&mask[at+n]===1)
          if(ink.length<16||ink.length<=(best?.ink.length??0))continue
          const missing=shape.ink.filter(n=>n>=first&&!mask[at+n])
          if(missing.length>10||missing.some(n=>x+n%320<a.x-1||x+n%320>a.x+8))continue
          if(shape.blank.some(n=>n>=first&&mask[at+n]===1))continue
          best={...shape,at,x,y:a.y,ink}
        }
      }
      if(best){
        for(const n of best.ink)mask[best.at+n]=2
        animals.push(best)
      }
    }
    if(!surface&&!demo)for(let x=32;x<=216;x++){
      const at=21*320+x
      // After a 64 pixel scroll only strands remain below the hull.
      if(mask[at+14*320+4]!==1||mask[at+13*320+4]!==1)continue
      for(const shape of bells){
        const ink=shape.ink.filter(n=>n>=3*320&&mask[at+n]===1)
        // Two clipped bells can fill each other's gaps. Require the
        // complete visible pose and an independent strand away from the hull.
        const intact=ink.length>=16&&shape.ink.every(n=>n<3*320||mask[at+n])&&
          !mask[at+14*320+3]&&!mask[at+14*320+5]
        if(!intact&&(!belowBoat||ink.length<6||shape.ink.some(n=>n>=12*320&&mask[at+n]!==1)))continue
        if(!intact&&shape.blank.some(n=>n>=12*320&&mask[at+n]===1))continue
        for(const n of ink)mask[at+n]=2
        animals.push({...shape,x,y:21,at,ink})
        break
      }
    }
    // A neighbour may fill the empty space around an otherwise intact
    // pose. Count only unexplained pixels once the stronger match is known.
    // At the viewport boundary the only distinctive patch may be under
    // another animal. Recheck the full visible outline, not last frame's
    // cleanup pixels. Require fresh evidence on every submission.
    if(continuous)for(const {animal:a} of previous){
      if(a.x>=32&&a.x+a.w<=224&&a.y>=24&&a.y+a.h<=216)continue
      const ink=a.outline.filter(n=>a.x+n%320>=32&&a.x+n%320<224&&
        a.y+Math.floor(n/320)>=24&&a.y+Math.floor(n/320)<216)
      if(ink.filter(n=>mask[a.at+n]).length>=ink.length*.8)crossings.push({...a,ink})
    }
    // A third swimmer can occupy the gaps of both neighbours. Revisit
    // the remaining candidates after each newly explained silhouette.
    crossings.sort((a,b)=>b.ink.length-a.ink.length)
    for(let pass=0;pass<3;pass++){
      const before=animals.length
      for(const a of crossings){
        if(animals.some(b=>b.kind===a.kind&&b.w===a.w&&Math.abs(a.x-b.x)<5&&Math.abs(a.y-b.y)<4))continue
        const fresh=a.ink.filter(n=>mask[a.at+n]===1)
        const turn=a.kind==='shark'&&a.turning
        const cropped=a.ink.length<a.outline.length
        if(fresh.length<Math.max(turn?24:cropped?6:16,a.ink.length*(turn ? .23 : .4)))continue
        let extra=0,shared=a.ink.some(n=>mask[a.at+n]===2)
        for(const n of a.blank){
          const v=mask[a.at+n]
          if(v===1)extra++
          if(v===2)shared=true
        }
        if(!shared)continue
        // A turning shark stays in its cell while other swimmers cross.
        // Require a matching prior cell or a complete new silhouette.
        if(extra>fresh.length*.1&&!(turn&&extra<=fresh.length*1.25&&
          (a.ink.every(n=>mask[a.at+n])||previous.some(({animal:b})=>
            b.turning&&a.x===b.x&&a.y===b.y&&a.w===b.w))))continue
        for(const n of fresh)mask[a.at+n]=2
        animals.push({...a,ink:fresh})
      }
      if(animals.length===before)break
    }
    // Require a distinctive end, an exact match in all unclaimed gaps
    // and a confirmed body covering every missing point. Never reuse
    // the previous frame's position across a camera step.
    for(const {at,shape} of cached!.partial){
      const x=at%320,y=Math.floor(at/320)
      if(animals.some(a=>a.kind===shape.kind&&Math.abs(a.x-x)<5&&Math.abs(a.y-y)<4))continue
      // A kick can overwrite a narrow swimmer. Require the complete
      // exposed portion, including its gaps and both fin tips if visible.
      if(diver&&x<diver.x+diver.w&&x+shape.w>diver.x&&y<diver.y+diver.h&&y+8>diver.y){
        const outside=(n:number)=>x+n%320<diver.x-1||x+n%320>diver.x+diver.w||
          y+Math.floor(n/320)<diver.y-1||y+Math.floor(n/320)>diver.y+diver.h
        const ink=shape.ink.filter(outside)
        if(ink.length>=(shape.w===16?16:24)&&ink.every(n=>mask[at+n]===1)&&!shape.blank.some(n=>outside(n)&&mask[at+n])){
          const remaining=shape.ink.filter(n=>mask[at+n]===1)
          for(const n of remaining)mask[at+n]=2
          animals.push({...shape,x,y,at,ink:remaining})
          continue
        }
      }
      if(shape.w<24||!animals.some(a=>a.h>=16&&a.w>=32&&a.y<=y+1&&a.y+a.h>=y+7&&
        a.x<x+shape.w&&a.x+a.w>x))continue
      const ink=shape.ink.filter(n=>mask[at+n]===1)
      if(ink.length<Math.max(24,shape.ink.length*.35)||shape.blank.some(n=>mask[at+n]===1))continue
      if(shape.ink.some(n=>!mask[at+n]&&!animals.some(a=>a.h>=16&&a.w>=32&&
        x+n%320>=a.x-2&&x+n%320<a.x+a.w+2&&y>=a.y-1&&y+7<=a.y+a.h)))continue
      for(const n of ink)mask[at+n]=2
      animals.push({...shape,x,y,at,ink})
    }
    // A large swimmer can erase the smaller one's ink on departure.
    // Prefer independent matches. If both are lost, reserve the smaller
    // outline only when the remaining picture still explains its partner.
    const matched=(a:Animal)=>animals.some(b=>b.kind===a.kind&&Math.abs(a.x-b.x)<=4&&Math.abs(a.y-b.y)<=3)
    const area=(a:Animal)=>(Math.min(224,a.x+a.w)-Math.max(32,a.x))*
      (Math.min(216,a.y+a.h)-Math.max(24,a.y))
    if(continuous)for(const a of lastSwim){
      if(matched(a)||a.kind==='octopus')continue
      const inside=(n:number)=>a.x+n%320>=32&&a.x+n%320<224&&
        a.y+Math.floor(n/320)>=24&&a.y+Math.floor(n/320)<216
      const ink=a.outline.filter(n=>inside(n)&&mask[a.at+n]===1)
      if(ink.length<12)continue
      for(const b of lastSwim){
        if(a.w*a.h>256||a.w*a.h>=b.w*b.h||a.x>=b.x+b.w||a.x+a.w<=b.x||a.y>=b.y+b.h||a.y+a.h<=b.y||
          matched(b)||b.kind==='octopus'||ink.length<16||ink.length<a.outline.length*.65)continue
        for(const n of ink)mask[a.at+n]=2
        let split=splitSwimmer(b,swimmers,mask)
        if(!split&&b.blank.every(n=>mask[b.at+n]!==1)&&b.outline.every(n=>mask[b.at+n]))
          split={...b,ink:b.outline.filter(n=>mask[b.at+n]===1)}
        if(split&&split.ink.length>=16){
          for(const n of split.ink)mask[split.at+n]=2
          animals.push({...a,ink},split)
          break
        }
        for(const n of ink)mask[a.at+n]=1
      }
      if(matched(a))continue
      // Require fresh, independent evidence and bound the missing parts
      // by a single larger neighbour within one movement step.
      const missing=a.outline.filter(n=>inside(n)&&!mask[a.at+n])
      if(missing.length>ink.length)continue
      const extra=a.blank.filter(n=>inside(n)&&mask[a.at+n]===1)
      if(extra.length>ink.length*.25&&a.w*a.h>256)continue
      if(!animals.some(b=>area(b)>area(a)&&b.x<a.x+a.w&&b.x+b.w>a.x&&
        b.y<a.y+a.h&&b.y+b.h>a.y&&[...missing,...extra].every(n=>{
          const x=a.x+n%320,y=a.y+Math.floor(n/320)
          return x>=b.x-2&&x<b.x+b.w+2&&y>=b.y-1&&y<b.y+b.h+1
        })))continue
      for(const n of ink)mask[a.at+n]=2
      animals.push({...a,ink})
    }
    // A split frame can leave neither end complete. Check the last
    // confirmed silhouette against unclaimed pixels of the same colour.
    // A split can be displayed repeatedly. Recheck the original
    // reference only while the local picture is identical.
    if(continuous){
      const current=animals.filter(a=>a.kind!=='shark'&&a.kind!=='jelly')
      // The opaque PRESS ANY KEY plaque in idlePainter covers this area.
      // Like already assigned animal ink, it cannot confirm or refute
      // a partial redraw. Never use it to extend the recovered mask.
      if(demo)for(let y=108;y<124;y++)mask.fill(2,y*320+67,y*320+181)
      const repeats=new Map<Animal,number[]>()
      for(const a of [...lastSwim,...held.keys()]){
        if(a.kind==='octopus'||current.some(b=>b.kind===a.kind&&Math.abs(a.x-b.x)<=4&&Math.abs(a.y-b.y)<=3))continue
        // The display can change pose halfway down a swimmer. Require
        // both parts of the submitted picture, including the gaps.
        const split=splitSwimmer(a,swimmers,mask)
        if(split){
          const picture:number[]=[]
          for(let y=Math.max(24,a.y-1);y<Math.min(216,a.y+a.h+1);y++)
            for(let x=Math.max(32,a.x-2);x<Math.min(224,a.x+a.w+2);x++){
              const i=y*320+x
              picture.push(mask[i]*0x1000000+rgb(i))
            }
          if(held.get(a)?.some((v,i)=>v!==picture[i]))continue
          repeats.set(a,picture)
          for(const n of split.ink)mask[split.at+n]=2
          animals.push(split)
        }
      }
      held=repeats
      lastSwim=current
      const confirmed=animals.filter(a=>a.kind==='shark').map(animal=>({
        animal,colour:rgb(animal.at+animal.ink[animal.ink.length>>1])
      }))
      for(const {animal:a,colour} of previous){
        const next=confirmed.find(({animal:b})=>Math.abs(a.x-b.x)<=5&&Math.abs(a.y-b.y)<=4)
        if(next){
          // Detached tips can still occupy the last confirmed scanlines.
          // Use only the previous pose, never its accumulated cleanup ink.
          const b=next.animal
          if(a.w===b.w&&colour===next.colour)for(const n of a.outline){
            const i=a.at+n
            if(mask[i]===1&&rgb(i)===colour){
              b.ink.push(i-b.at)
              mask[i]=2
            }
          }
          continue
        }
        const ink=a.ink.filter(n=>mask[a.at+n]===1&&rgb(a.at+n)===colour)
        if(ink.length<Math.max(5,a.ink.length*.35))continue
        for(const n of ink)mask[a.at+n]=2
        animals.push({...a,ink})
      }
      previous=confirmed
    }
    // Only claim unassigned ink of the animal's colour. A detached tip
    // must fit an actual scanline within one movement step. Include the
    // narrow strip beyond the cell that can already contain the new tail.
    for(const a of animals){
      if(a.kind==='octopus'||a.kind==='jelly')continue
      const colour=rgb(a.at+a.ink[a.ink.length>>1])
      // A burst can share the same rows as the incoming tail during a
      // turn. Match the top of the next pose up to the first missing bit,
      // leaving the burst and any other unclaimed pixels untouched.
      if(a.kind==='shark'&&a.turning){
        const last=a.phase===(a.w===56?5:4)
        const next=sharks.find(s=>s.w===a.w&&s.turning!==last&&
          s.phase===(last?0:a.phase+1)&&s.left===(a.phase===2?!a.left:a.left))
        if(next){
          const dx=last?(a.left?-2:2):0
          const tip:number[]=[]
          for(const n of next.outline){
            const i=a.at+n+dx
            if(!mask[i])break
            if(mask[i]===1&&rgb(i)===colour)tip.push(n+dx)
          }
          if(tip.length>=4)for(const n of tip){
            a.ink.push(n)
            mask[a.at+n]=2
          }
        }
      }
      const bank=banks.get(a.outline)!
      const reach=a.vertical?1:2
      const start=Math.max(-reach,32-a.x),end=Math.min(a.w+reach,224-a.x)
      for(let y=Math.max(-1,24-a.y);y<Math.min(a.h+1,216-a.y);y++){
        const at=a.at+y*320
        const extra:number[]=[]
        for(let x=start;x<end;x++)if(mask[at+x]===1&&rgb(at+x)===colour)extra.push(x)
        if(!extra.length)continue
        let matched=false
        for(let v=Math.max(0,y-1);!matched&&v<=Math.min(y+1,a.h-1);v++){
          for(const row of bank[v]){
            for(let dx=-reach;dx<=reach;dx++){
              if(!extra.every(x=>row.includes(x-dx)))continue
              if(row.every(x=>x+dx<start||x+dx>=end||mask[at+x+dx]===2||extra.includes(x+dx))){
                matched=true
                break
              }
            }
            if(matched)break
          }
        }
        for(const x of extra){
          if(!matched&&(a.kind!=='shark'||x<0||x>=a.w||y<0||y>=a.h||
            ![-1,1,320,-320,2,-2,640,-640].some(v=>mask[at+x+v]===2)))continue
          a.ink.push(y*320+x)
          mask[at+x]=2
        }
      }
    }
    lastBells=continuous?animals.filter(a=>a.kind==='jelly'&&a.y===(surface?85:21)):[]
    return animals
  }
}
