import {materials,type BeltArtwork} from './miner-artwork'
import {supportResolver,terrainPlan,type TerrainTile} from './miner-terrain'
import {conveyor} from './miner-conveyor'
import {regionHash} from '../frame-signature'
import {floorDebris} from './central-terrain'
import {iceTile} from './cold-room'
import {hazardPixels} from './hazard-pixels'
import {alpha,packedInk} from './miner-pixels'

type Pixels=Uint8ClampedArray
type Paint=(u:number,v:number,seed:number,shine:number,tick:number,x:number,y:number)=>number
type Surface={paint:Paint,drop?:number,staticPattern?:boolean}
const shadow=0x191a34
function tint(palette:keyof typeof materials):[number,number,number]{
  const [light,mid,dark]=materials[palette].map(c=>parseInt(c.slice(1),16))
  return [light,mid,dark]
}

// Each pattern starts at the supporting edge. Empty pixels reveal the
// current backdrop, including the moving shaft behind the ice shelves.
const patterns:Partial<Record<TerrainTile['design'],string[]>>={
  shelf:['hhlllhhl','mlllllml','dmmmdmmm','sdddsddd','.s.d..s.','...s....'],
  truss:['lhhhhhhl','mmmlmmml','lddddddl','sl....ls','s.m..m.s','s..dd..s','dmddddmd','ssssssss'],
  grate:['llhlhlhl','mldldldl','dm.m.m.m','dm.m.m.m','dd.d.d.d','sdsdsdsd','ssssssss'],
  bracket:['lhhhhhhl','mmlllmml','ddmmmddd','..dmld..','..dmd...','.dmdd...','dmdd....','ssd.....'],
  branch:['llhlllhh','mmllmllm','ddmmmdmm','..dmd.dd','..md...m','.dl....d','hd......','d.......'],
  mesh:['hhlhhhlh','mddlmdlm','d.m..m.d','s..mm..s','..d..d..','.d....d.','mmddddmm','s..ss..s'],
  fracture:['hlhshhlh','mlmslmml','mmslmmml','mdmsmmdm','d.dms.dm','s.d.s.ds','..s...s.'],
  brick:['shhlllmd','lmmmmmds','mddmddds','ssssssss','llmdshhl','mmdslmmm','dddsmmdd','ssssssss'],
  cross:['lhmmmmlh','mlsddsld','mslhhlsm','ddlhhldd','ddlmmlmd','mslddlsm','mdmssmmd','dssssssd'],
  panel:['shhlllmd','lhmmmmds','lmdddmds','lmdmmmds','mmdlldds','mmdmmdhs','mdddddds','ssssssss'],
  pipes:['smlmdhmd','smlmdhmd','dhlllhld','sdddsddd','smlmdhmd','smlmdhmd','smlmdhmd','smlmdhmd'],
  trunk:['dmlmdsld','dlmmdsmd','dlmdmsmd','dmsdlmmd','ldsdmlmd','mdmdmlmd','dmldmmds','dmlmdsld'],
  check:['hhlllmmd','hllmmmds','lllmmdms','ldddssss','mmmdhhll','mmmdhllm','mmmdlllm','sssslddd'],
  ladder:['lhmmmmlh','mldddddm','mlssssdm','mlssssdm','lhhhhhlh','mldddddm','mlssssdm','mlssssdm'],
  frame:['lhhhhhhl','mdssssdm','md....dm','md....dm','md....dm','md....dm','md....dm','md....dm'],
  post:['lhhhhhhl','dmmllmmd','..slmd..','..slmd..','..slmd..','..slmd..','..slmd..','..sddd..'],
}

function surface(tile:TerrainTile):Paint|undefined{
  const {design,palette,depth}=tile
  const rows=patterns[design]
  if(!rows)return hazardPixels(design,tint(palette),palette==='plum')
  const [light,mid,dark]=tint(palette)
  // Blend the face between the lit edge and the material's own shadow.
  const face=((mid&0xfefefe)+(dark&0xfefefe))>>1
  const colours:Record<string,number>={h:light,l:mid,m:face,d:dark,s:shadow}
  return (u,v,seed,shine)=>{
    if(v>=depth)return 0
    let col=u
    if(design==='fracture')col=(u+seed%3)&7
    const key=rows[v]?.[col]
    if(key==='h' && shine===u+v)return 0xfffbe3
    if(design==='brick' && key==='m' && (seed+u+v*3)%17===0)return mid
    if(design==='branch' && v===3 && (seed+u)%13===0)return light
    return colours[key]??0
  }
}

function rollers(art:BeltArtwork,forward:number,back:number):Surface{
  const [light,mid,dark]=tint(art.palette)
  const bottom=art.depth-1
  return {paint(u,v){
    if(v>bottom)return 0
    if(v===0 || v===bottom){
      const step=(u+2*(v?back:forward))&7
      return step<4?(step===0?light:mid):shadow
    }
    if(bottom<=3)return v===1?dark:0x283450
    const dy=2*v-bottom,dx=2*u-7
    const r=dx*dx+dy*dy
    if(r>bottom*bottom)return shadow
    if(r>(bottom-2)**2)return dy<0?mid:dark
    return u===3+Number(forward<2) && v===Math.floor(bottom/2)+forward%2?light:0x303958
  }}
}

export function pixelTerrain(room:number,paper:number){
  const ice=room===1
  const {tiles,belt}=terrainPlan(room,[1,2,3,5,6,7])
  const cells=new Map<number,Surface>()
  for(const tile of tiles){
    const paint=ice?iceTile(tile.design):surface(tile)
    if(paint)cells.set(tile.signature,{paint,drop:tile.drop,staticPattern:ice || !!patterns[tile.design]})
  }
  const track=belt?conveyor(belt,rollers):undefined
  const resolve=supportResolver(room,paper,track)
  const weak=tiles.find(t=>t.drop===0)
  const debris=weak?floorDebris(paper,...tint(ice?'ice':weak.palette)):undefined
  // Cache the source tile identification. A single changed pixel
  // invalidates it, including a partial screen copy or a passing sprite.
  // Support, animation, debris and the backdrop still update every frame.
  const previous=new Uint32Array(320*128)
  const identified=new Array<Surface|undefined>(32*16)
  const patternsByCell=new Array<{tile:Surface,colours:Uint32Array}|undefined>(32*16)
  let tick=0
  function unchanged(pixels:Uint32Array,start:number){
    for(let v=0;v<8;v++,start+=320)
      for(let u=0;u<8;u++)if(pixels[start+u]!==previous[start+u])return false
    return true
  }
  return (frame:ImageData,dst:Pixels,bg:Pixels,anchor?:{x:number,y:number})=>{
    const support=resolve(frame,anchor)
    const pixels=new Uint32Array(frame.data.buffer,frame.data.byteOffset+24*320*4,320*128)
    const out=new Uint32Array(dst.buffer),back=new Uint32Array(bg.buffer)
    let cell=0
    for(let y=24;y<152;y+=8)for(let x=32;x<288;x+=8,cell++){
      if(!tick || !unchanged(pixels,(y-24)*320+x)){
        identified[cell]=cells.get(regionHash(frame,x,y,8,8))??track?.(frame,x,y)
      }
      const tile=support(x,y,identified[cell])
      if(!tile)continue
      const seed=x/8*13+y/8*7
      const shine=(Math.floor(tick/2)-x+2*y+512)%257
      const drop=tile.drop??0
      if(tile.drop!==undefined)debris?.observe(x,y,seed,drop)
      // A glint can reach an 8×8 pattern only when u+v is in 0..14.
      // Keep the unlit pattern local to its seed and erosion depth.
      const cacheable=tile.staticPattern && shine>14
      const cached=cacheable?patternsByCell[cell]:undefined
      if(cached?.tile===tile){
        for(let v=0;v<8;v++)for(let u=0;u<8;u++){
          const p=(y+v)*320+x+u
          out[p]=cached.colours[v*8+u] || (back[p]|alpha)
        }
        continue
      }
      const colours=cacheable?new Uint32Array(64):undefined
      for(let v=0;v<8;v++)for(let u=0;u<8;u++){
        const p=(y+v)*320+x+u
        const rgb=v<drop?0:tile.paint(u,v-drop,seed,shine,tick,x,y)
        const colour=rgb?alpha|packedInk(rgb):0
        if(colours)colours[v*8+u]=colour
        out[p]=colour || (back[p]|alpha)
      }
      if(colours)patternsByCell[cell]={tile,colours}
    }
    previous.set(pixels)
    debris?.paint(frame.data,dst)
    tick++
  }
}
