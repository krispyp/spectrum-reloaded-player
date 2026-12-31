// Apply materials inside the live masks. No pose tables or animation clock.
export const keyCells = [24*320+104,24*320+264,32*320+160,56*320+224,72*320+272] as const
const keys = new Set(keyCells)
export function keyCell(x:number,y:number) {
  return keys.has((y&~7)*320+(x&~7))
}

// The patrol's top row has a long crown and a detached tip on the
// facing side. Read the pose directly, even on the reversal frame.
export function patrolPose(src:Uint8ClampedArray) {
  const yellow=(x:number,y:number)=>{
    const i=4*(320*y+x)
    return src[i]===255 && src[i+1]===232 && src[i+2]===80
  }
  let l=256,r=0
  for(let x=96;x<256;x++)if(yellow(x,80)){
    l=Math.min(l,x)
    r=x
  }
  // The projecting tip can disappear across a byte boundary. Use the
  // clipped edge of this same row, since the next row may be a new pose.
  if(r-l===4)return {dir:l%8===0?-1:1,centre:l+2.5,reach:7,stride:2}
  if(r-l<6)return
  const dir=yellow(l+1,80)?1:-1
  const centre=dir===1?l+2.5:r-1.5
  let count=0
  for(let x=96;x<256;x++)if(yellow(x,92))count++
  return {dir,centre,reach:r-l,stride:count>=6?4:count===3?0:2}
}


type Pose = {x:number,y:number,direction:number,partialFrames?:number}

// Other actors and landscape details can use the same ink. Look for the
// two-pixel lamp and asymmetric brim above a narrow, full-height body.
// An obscured pose needs nearby evidence from the previous presentation.
export function sharedMiner(src:Uint8ClampedArray,previous:Pose|undefined,paper:number,margin=2){
  const silver=(x:number,y:number)=>{
    const i=4*(320*y+x)
    return src[i]===192 && src[i+1]===192 && src[i+2]===192
  }
  let found:Pose|undefined
  for(let y=24;y<=128;y++)for(let x=40;x<279;x++){
    if(!silver(x,y) || !silver(x+1,y) || silver(x-1,y) || silver(x+2,y))continue
    const right=silver(x-2,y+1),left=silver(x+3,y+1)
    if(right===left)continue
    const direction=right?1:-1
    const centre=x-2*direction
    if(centre<42 || centre>276)continue
    let count=0,width=0,complete=true
    for(let row=y;row<y+16;row++){
      let n=0
      for(let col=centre-4-margin;col<=centre+5+margin;col++){
        if(!silver(col,row))continue
        width=Math.max(width,centre-col+1,col-centre)
        n++
      }
      if(!n || width>5){complete=false;break}
      count+=n
    }
    if(!complete || count<60 || count>83)continue
    if(found){
      // A split copy can leave the previous face one row above the
      // new lamp, making two overlapping, opposite-facing silhouettes.
      // Only resolve that pair when the boots confirm the lower pose.
      if(!previous || y!==found.y+1 || Math.abs(centre-found.x)>1 ||
        direction===found.direction || direction!==previous.direction ||
        centre!==previous.x || y-previous.y!==4)return previous && clippedMiner(previous,silver)
      const feet=minerAnchor(src,previous,paper,previous)
      if(feet?.x!==centre || feet.y!==y)return clippedMiner(previous,silver)
    }
    found={x:centre,y,direction}
  }
  if(found)return found
  // Limit partial recovery to the last known region. Dropping the anchor
  // leaves the styled picture intact during entry, reset or ambiguity.
  if(!previous)return
  const neck=visibleNeck(previous,silver)
  if(neck)return neck
  // A platform can take the ink of a whole attribute row. The visible
  // parts then swap from boots to helmet and back over a single jump.
  // Require fresh body pixels abutting the seam, including on split copies.
  const behind=ledgePose(src,previous,paper,silver)
  if(behind)return behind
  const pose=minerAnchor(src,previous,paper,previous)
  if(pose && Math.abs(pose.x-previous.x)<=4 && Math.abs(pose.y-previous.y)<=5){
    // A jump can leave the crown inside a platform for many frames.
    // Re-establish the pose from a continuous torso and two separated
    // boots under a colour boundary, instead of extending a blind timer.
    const seam=(pose.y+7)&~7
    if(seam>pose.y && seam<=pose.y+6 && Math.abs(pose.x-previous.x)<=1){
      let solid=true,boots=0,gap=false
      for(let row=seam;row<=pose.y+15;row++){
        let count=0
        for(let col=pose.x-5;col<=pose.x+5;col++){
          if(silver(col,row)){
            count++
            if(row===pose.y+15 && !silver(col-1,row))boots++
          }
        }
        if(count<2 || count>10)solid=false
      }
      for(let col=pose.x-4;col<=pose.x+4;col++){
        const p=4*((seam-1)*320+col)
        const rgb=src[p]*65536+src[p+1]*256+src[p+2]
        if(rgb!==paper && rgb!==0xc0c0c0)gap=true
      }
      if(solid && gap && boots===2)return {...pose,direction:previous.direction}
    }
    if((previous.partialFrames??0)<8)return {...pose,partialFrames:(previous.partialFrames??0)+1}
  }
  return clippedMiner(previous,silver)
}

// The last few rows of a jump can be split across two screen copies.
// A guardian or exit can also take the colour of one side of the body.
// Measure only the local strip a step can reach, ignoring other silver
// elsewhere in the room. Never extend the previous pose over empty air.
function clippedMiner(previous:Pose,silver:(x:number,y:number)=>boolean):Pose|undefined{
  const {x,y,direction}=previous
  let top=144,bottom=0,left=280,right=0,count=0,rows=0
  for(let j=Math.max(24,y-4);j<=Math.min(143,y+19);j++){
    let n=0
    for(let i=Math.max(40,x-5);i<=Math.min(279,x+6);i++){
      if(!silver(i,j))continue
      left=Math.min(left,i)
      right=Math.max(right,i)
      n++
    }
    if(n){
      top=Math.min(top,j)
      bottom=j
      count+=n
      rows++
    }
  }
  if(count<5 || count>94)return
  // A two-pixel lamp over the brim fixes both axes even when only
  // the head is clear. Test the current facing to exclude the waist.
  for(let j=Math.max(top,y-4);j<=Math.min(y+4,top+1);j++){
    for(let i=x-3;i<=x+3;i++){
      const lamp=i+2*direction
      if(!silver(lamp,j) || !silver(lamp+1,j) || silver(lamp-1,j) || silver(lamp+2,j))continue
      if(silver(i,j+1) && silver(i+1,j+1) && silver(lamp,j+1) && silver(lamp+1,j+1))
        return {x:i,y:j,direction}
    }
  }
  const centre=Math.floor((left+right)/2)
  if(rows>=8 && count>=26 && bottom-top<=19){
    const height=bottom-top>=15 && Math.abs(top-y)>4?bottom-15:top
    if(Math.abs(height-y)<=4 && Math.abs(centre-x)<=4)
      return {x:centre,y:height,direction}
  }
  // A narrow fragment at a cell boundary cannot locate the whole
  // body. Keep shading that fragment only while it remains nearby.
  if((left%8===0 || right%8===7 || top%8===0) && rows>=2 && bottom-top<16 &&
    Math.abs(centre-x)<=5 && (previous.partialFrames??0)<16){
    const height=top%8===0 && Math.abs(bottom-15-y)<=4?bottom-15:y
    return {x,y:height,direction,partialFrames:(previous.partialFrames??0)+1}
  }
}

// When the lamp shares a cell with a guardian, the narrow neck
// between the chin and shoulders can still centre the costume.
function visibleNeck({x,y,direction}:Pose,silver:(x:number,y:number)=>boolean){
  for(let j=Math.max(30,y+2);j<=Math.min(134,y+10);j++)for(let i=x-3;i<=x+3;i++){
    if(!silver(i,j) || !silver(i+1,j) || silver(i-1,j) || silver(i+2,j))continue
    if(!silver(i,j-4) || !silver(i+1,j-4))continue
    if([-1,1].every(d=>silver(i-1,j+d) && silver(i,j+d) && silver(i+1,j+d) && silver(i+2,j+d)))
      return {x:i,y:j-6,direction}
  }
}

function ledgePose(src:Uint8ClampedArray,previous:Pose,paper:number,silver:(x:number,y:number)=>boolean):Pose|undefined{
  const {x,y,direction}=previous
  const start=Math.max(40,x-8),end=Math.min(279,x+8)
  for(let seam=Math.max(24,(y-4)&~7);seam<=Math.min(136,y+16);seam+=8){
    // At a platform end only one attribute cell takes the scenery ink.
    // Require an occupied cell beside the remaining silver, then use
    // the uninterrupted rows above and below it to measure height.
    let ink=0,columns=0,first=seam+8
    for(let row=seam;row<seam+8;row++)for(let col=start;col<=end;col++){
      if(silver(col,row)){first=Math.min(first,row);continue}
      const i=4*(row*320+col)
      if(src[i]*65536+src[i+1]*256+src[i+2]!==paper){
        ink++
        columns|=1<<(col-start)
      }
    }
    if(ink<12)continue
    let left=end,right=start,count=0
    const body=(row:number)=>{
      let n=0
      for(let col=start;col<=end;col++)if(silver(col,row)){
        left=Math.min(left,col);right=Math.max(right,col)
        n++
      }
      count+=n
      return n>0
    }
    let top=seam,bottom=seam+7
    while(top>24 && top>seam-16 && body(top-1))top--
    while(bottom<143 && bottom<seam+23 && body(bottom+1))bottom++
    const visible=bottom-top-7
    if(visible<5 || visible>15 || count<16)continue
    let height=bottom>=seam+8?bottom-15:top
    if(first<seam+8){
      for(let row=seam;row<seam+8;row++)body(row)
      const span=((1<<(right-left+1))-1)<<(left-start)
      if(!(columns&span))continue
      // Between two ledges the boots may also be clipped. Prefer a
      // visible lamp and brim over estimating height from those boots.
      if(top===seam)for(let col=left;col<right;col++){
        if(silver(col,first) && silver(col+1,first) && !silver(col-1,first) &&
          !silver(col+2,first) && silver(col+(direction>0?-2:3),first+1))height=first
      }
    }
    const centre=Math.floor((left+right)/2)
    if(right-left>11 || Math.abs(centre-x)>4)continue
    if(Math.abs(height-y)>4)continue
    return {x:centre,y:height,direction}
  }
}

// Read the entire visible body. In Central Cavern the normal white ink
// belongs to the miner, including cells where a key has already vanished.
// The upper and lower edges can be masked separately by scenery.
export function minerAnchor(src:Uint8ClampedArray, previous?:Pose,paper=0,region?:Pose):Pose|undefined {
  const silver=(x:number,y:number)=>{
    const i=4*(320*y+x)
    return src[i]===192 && src[i+1]===192 && src[i+2]===192
  }
  let left=280,right=0,top=144,bottom=0,crown=0
  const minX=region?Math.max(40,region.x-10):40,maxX=region?Math.min(280,region.x+12):280
  const minY=region?Math.max(24,region.y-5):24,maxY=region?Math.min(144,region.y+21):144
  for(let y=minY;y<maxY;y++)for(let x=minX;x<maxX;x++){
    if(!silver(x,y))continue
    if(!bottom){top=y;crown=x}
    bottom=y
    left=Math.min(left,x)
    right=Math.max(right,x)
  }
  if(!bottom || right-left>=16 || (region && (right-left>10 || bottom-top<7 || bottom-top>19)))return
  const x=Math.floor((left+right)/2)
  const nearby=previous && Math.abs(previous.x-x)<=8 && Math.abs(previous.y+15-bottom)<=12
  const span=bottom-top+1
  // If the lower edge disappears at a tile boundary while the helmet
  // remains visible, keep the helmet height. A floor contact is definitive.
  // A clipped helmet at the end of a ledge can start on row 1 or 2
  // inside the cell. Only trust the upper edge with a visible crown.
  const crownVisible=silver(crown+1,top) && !silver(crown+2,top) &&
    (silver(crown-2,top+1) || silver(crown+3,top+1))
  // A waist can have the same two-pixel outline as the crown. Require
  // actual scenery below the last row before attributing lost pixels to it.
  let surfaceBelow=false
  if(span<16 && bottom!==143 && bottom%8===7 && crownVisible){
    for(let i=left;i<=right;i++){
      const offset=4*((bottom+1)*320+i)
      if(src[offset]*65536+src[offset+1]*256+src[offset+2]!==paper)surfaceBelow=true
    }
  }
  // At the end of the Central conveyor one boot can extend beyond
  // the masked rows. Its last visible pixel is not the sole.
  const beltEdge=!region && !paper && x>=248 && x<260 && top<96 && bottom>=95 &&
    span<16 && crownVisible && nearby && Math.abs(top-previous.y)<=4
  const lowerMasked=surfaceBelow || beltEdge
  let y=lowerMasked ? top : bottom-15
  if(span>16 && nearby)y=Math.max(previous.y-4,Math.min(previous.y+4,y))
  y=Math.max(24,Math.min(128,y))
  let direction=nearby ? previous.direction : 1
  if(top===y && crownVisible){
    const facesRight=silver(crown-2,top+1)
    const facesLeft=silver(crown+3,top+1)
    if(facesRight!==facesLeft)direction=facesRight?1:-1
  }else if(nearby && Math.abs(previous.x-x)>=2){
    direction=Math.sign(x-previous.x)
  }
  // A copy split through the hat can briefly resemble the opposite
  // brim. A turn cannot precede the moving body by a whole jump.
  if(nearby && direction!==previous.direction && (span!==16 || (region && x===previous.x) ||
    (x-previous.x)*previous.direction>0))direction=previous.direction
  return {x,y,direction}
}

function miner(u:number,v:number,modern:boolean) {
  // u runs towards the visor in either direction.
  if (v===0) return 0xfff9c5
  if (v<=2) {
    if (u>=2) return 0xffffff
    if (v===2) return modern ? 0xff733a : 0xe58022
    return modern ? 0xffaa42 : 0xffdf48
  }
  if (v<=5) {
    if (u<0) return modern ? 0x987391 : 0xbb6c45
    if (v===3) return 0x91ffff
    return v===4 ? 0xffe4b2 : 0xf69d72
  }
  if (v===6) return modern ? 0xff5386 : 0xff5938
  if (v>=14) return v===14 ? 0xfb9c4c : 0xffdc96
  if (Math.abs(u)>=3 && v<=11) return v>=10 ? 0xffc067 : 0xff8557
  if (v===11) return u===0 ? 0xffea78 : 0x966787
  if (v===8 && Math.abs(u)===1) return 0xfff3b3
  return modern ? (u<0 ? 0x4888ec : 0x65fafa) : (u<0 ? 0x527bed : 0x53ccff)
}

export function material(rgb:number,x:number,y:number,modern:boolean,
  anchor:ReturnType<typeof minerAnchor>,fallback:number) {
  const u=x%8, v=y%8
  if (rgb===0xc0c0c0 && anchor && Math.abs(x-anchor.x)<=8 &&
      y>=anchor.y && y<anchor.y+16)
    return miner((x-anchor.x)*anchor.direction,y-anchor.y,modern)
  // Preserve the changing key hue and use a glint on the ring.
  if (keyCell(x,y)) return v===0 || u===0 ? 0xfffdda : fallback
  if (rgb===0xffe850 && y>=80 && y<96) {
    // Brass automaton with a luminous lens, ribbed belly and steel feet.
    const row=y-80
    if (row===0 || row===3) return 0xfff2a0
    if (row<3) return modern ? 0xff5050 : 0xff913e
    if (row===6 || row===9) return modern ? 0xff7660 : 0xe88c47
    if (row>=10) return row===14 ? 0xffbf52 : 0x93b5d7
    return modern ? 0xffb44a : 0xffda59
  }
  if (x>=264 && y>=128 && y<144) {
    // Keep the portal flash tied to the tape's changing paper colour.
    if (rgb===0x2030c0) return (u+v)%3 ? 0x5346bf : 0x9e88ff
    if (rgb===0xe0c010) return v===0 || u===0 ? 0xffed96 : 0xffad44
    return fallback
  }
  if (rgb===0x50e010) return v<3 ? 0xff9965 : v<6 ? 0xc6ef64 : 0x4cba81
  if (rgb===0x50c0b0) return v>4 ? 0xe1ffff : u<4 ? 0x65d8ee : 0x5693d5
  if (rgb===0x40b010 && y>=96 && y<104)
    return v===0 || v===7 ? 0xb6ffac : v===3 ? 0xffbf58 : 0x53ce9e
  if (rgb===0xe0c010) {
    const edge=(v%4)===0
    return modern ? (edge ? 0x96e3ed : 0x5783af) : (edge ? 0xffcb82 : 0xc86d52)
  }
  if (rgb===0xff4030 || rgb===0xc04010) {
    if (v===0) return modern ? 0xaff7ed : 0xffd493
    if (v>=3) return modern ? 0x5481a3 : 0xb56565
  }
  return fallback
}
