import type {TileDesign} from './miner-artwork'

// Use the same sharp tips as Central Cavern, with each room's own palette.
export const thorn=[
  '.t...t..','..g.g...','t..g.t..','.g.g...t',
  '..ggr..g','tg.g.gg.','.r.gg.r.','..rrgr..',
]

// The hanging strand meets the next cell at column three. The legs,
// points and teeth keep their extremities even while the lighting changes.
const shapes:Partial<Record<TileDesign,string[]>>={
  thorn,
  spider:[
    '...g....','t..g..t.','.gtgtg..','rggrggr.',
    '..ete...','rggrggr.','.grrrg..','t.....t.',
  ],
  pendant:[
    '...g....','...t....','..rgr...','t.tgt.t.',
    '.gmgmg..','rgegegr.','.grrrg..','t..g..t.',
  ],
  shard:[
    '.tttggg.','.gtmgrr.','..tmgr..','..gmgr..',
    '..rmg...','...tg...','...g....','...t....',
  ],
  gear:[
    '...tg...','.tggggt.','.grttrg.','tgtddtgg',
    'ggtddtgr','.grttrg.','.rggggr.','...gr...',
  ],
  spark:[
    '....t...','.g..g.t.','..g.gr..','...ttggt',
    'tggtt...','..rg.g..','.t.g..g.','...t....',
  ],
  vine:[
    'ttg.....','.rgg..tg','..rgtgg.','tg.ggr..',
    '.tgg....','..rg.tgg','...gggr.','....t...',
  ],
  spikes:[
    '.t...t..','.g...g..','.g...g..','tg..tg..',
    'tgr.tgr.','tgr.tgr.','gggtgggt','rgrrrgrr',
  ],
  coil:[
    '...gt...','..t..g..','tg....gt','.rgtggg.',
    '.gggtgr.','gt....tg','..g..t..','...tg...',
  ],
}

export function hazardPixels(design:TileDesign,[light,mid,dark]:number[],silk:boolean){
  const glint=0xfffbd1
  if(design==='wire'){
    // A single travelling pulse across contiguous cells, including when
    // a longer thread ends in a spider. Never widen the one-pixel line.
    return (u:number,v:number,_seed:number,_shine:number,tick:number,x:number,y:number)=>{
      if(u!==3)return 0
      const distance=(Math.floor(tick/(silk?4:2))+3*x-y-v+256)%256
      if(distance===0)return glint
      if(distance<3)return light
      return (v&3)===3?dark:mid
    }
  }
  const rows=shapes[design]
  if(!rows)return
  const colours:Record<string,number>={t:light,g:mid,r:dark,d:0x261a38,m:0x8ddefa,e:glint}
  return (u:number,v:number,seed:number,_shine:number,tick:number)=>{
    const key=rows[v][u]
    const rgb=colours[key]
    if(!rgb)return 0
    const phase=tick+seed*13
    switch(design){
      case 'spider':case 'pendant':
        if(key==='e')return phase%173<6?dark:glint
        break
      case 'gear':{
        // Move a brass reflection around the hub.
        const point=[19,20,29,37,44,43,34,26][Math.floor(phase/7)%8]
        if(v*8+u===point)return glint
        break
      }
      case 'coil':
        if((Math.floor(phase/3)+u+2*v)%13===0)return 0xc5fcff
        break
      case 'spark':
        if((u===3 || u===4) && (v===3 || v===4))return phase%31<5?glint:0xff933e
        if(key==='g' && (phase+u*3+v*7)%43<5)return light
        break
      case 'thorn':case 'spikes':
        if(key==='t' && Math.floor(phase%179/3)===u+v)return glint
        break
      case 'shard':case 'vine':
        if(Math.floor(phase%137/4)===v && key!=='r')return glint
        break
    }
    return rgb
  }
}
