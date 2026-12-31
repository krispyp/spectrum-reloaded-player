const black=0xff000000,white=0xffffffff,gold=0xff50e8ff
const dark=0xff27100e,edge=0xff784f54,ice=0xffffef85,cream=0xffd6faff
export function count(src:Uint32Array,x:number,y:number,w:number,h:number,color:number){
  let n=0
  for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(src[(j+y)*320+x+i]===color)n++
  return n
}

function rect(out:Uint32Array,x:number,y:number,w:number,h:number,c:number){
  for(let j=y;j<y+h;j++)out.fill(c,320*j+x,320*j+x+w)
}

// The second marker row shares scanlines with the first orbital wave.
// Match it against the corresponding first row in the same submission.
export function secondMarker(src:Uint32Array,x:number,y:number){
  return x>=132&&x<=283&&(x-132)%16<8&&y<63&&
    src[y*320+x]===white&&src[(y-8)*320+x]===white
}

export function instruments(src:Uint32Array,out:Uint32Array,stage:number){
  // Keep both target rows and copy score changes from the display.
  rect(out,0,0,320,27,dark)
  rect(out,0,26,320,1,edge)
  for(const x of [6,11,16,296,301,306,311,316]){
    for(let j=0;j<5;j++)rect(out,x-(j>>1),10+j,3,1,x>=296&&x<296+stage*5?ice:edge)
  }
  for(let y=31;y<=63;y++)for(let x=32;x<288;x++){
    const c=src[320*y+x]
    if(c===black)continue
    if(y<=40){
      if(x<63)out[320*(y-30)+x]=gold
      else if(x<=232){
        const frame=x===63||x===232||y===31||y===40
        out[(y-30)*320+x]=frame?edge:(x-63)%8===0?0xff3a386b:
          y<=33?cream:y<=36?0xff6ddaff:0xff4884ff
      }else out[(y-30)*320+x]=y<36?0xffb7ff8b:y<38?0xff8ed443:0xfffff6bb
    }else if(y>=48){
      if(y>=56&&(stage===5||!secondMarker(src,x,y)))continue
      const row=y-36-Number(y>=56)
      if(x<128)out[row*320+x]=x<72?ice:y<=51?cream:0xffedd5fd
      else out[row*320+x]=(y&7)<2?ice:0xffc57833
    }
  }
}

export function identify(src:Uint32Array){
  if(count(src,32,33,22,6,gold)===49&&count(src,32,48,33,7,white)===84)return 'flight'
  if(count(src,112,32,88,8,white)===237&&count(src,64,48,174,8,white)===424)return 'menu'
  if(count(src,112,32,88,8,gold)===348&&count(src,64,48,174,8,white)===395)return 'title'
}

export function menu(src:Uint32Array,out:Uint32Array){
  function lettering(a:number,b:number,y:number,ink:number,foreground:number,to:number){
    for(let x=a;x<b;x++)for(let j=0;j<8;j++){
      if(src[(y+j)*320+x]===ink)out[(to+j)*320+x]=foreground
    }
  }
  lettering(112,208,32,white,dark,14)
  lettering(112,208,32,white,gold,13)
  rect(out,42,83,236,126,edge)
  rect(out,43,84,234,124,dark)
  lettering(64,256,48,white,ice,90)
  for(let i=0;i<4;i++){
    const y=88+i*16,to=105+i*15
    const n=count(src,96,y,128,8,white),selected=n>0
    // FLASH swaps white paper and black ink on the highlighted line.
    const inverted=selected&&count(src,96,y,128,8,black)>n
    rect(out,82,to-3,156,13,selected?gold:0xff422325)
    if(selected)for(let j=0;j<7;j++)rect(out,89,to+j,5-Math.abs(3-j),1,dark)
    lettering(96,224,y,inverted?white:black,selected?dark:cream,to)
  }
  rect(out,55,168,210,1,edge)
  lettering(48,272,168,black,ice,176)
  lettering(80,240,184,black,gold,191)
}
