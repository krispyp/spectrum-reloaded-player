// Colour the tape's actual title pixels. Keep line work, insignia and
// letter shapes intact. The surrounding space extends into the border.
const black=0xff000000
const gold=[0x9e451f,0xda6c24,0xffa32f,0xffce4b,0xffe983,0xfff7c8]
const silver=[0x544888,0x7778be,0x9db0e6,0xc8ddff,0xfff0e2,0xfffced]
const glass=[0x213274,0x2856a6,0x258aca,0x53c6ef,0x76f4fc,0xd8ffff]
const scarlet=[0x681838,0xaa1f3c,0xe5313a,0xff5535,0xff8755,0xffd48b]
const violet=[0x391948,0x6e2772,0x993e99,0xd65cac,0xff8dba,0xffd1cc]
const face=[0x872e35,0xb54535,0xe36840,0xfb9355,0xffbd74,0xffdda2]

type Pixel=(x:number,y:number,color:number,alpha?:number)=>void
export function title(src:Uint32Array,out:Uint32Array,stars:Uint32Array,tick:number,dot:Pixel){
  out.set(stars)
  // A dark upper sky behind the logo, with the original shooting star.
  for(let y=0;y<240;y++)for(let x=0;x<320;x++){
    const k=y*320+x,c=src[k]
    if(c===black){
      if(y<85&&x<130)dot(x,y,0x0d0b25,Math.min(.85,(130-x)/45,(85-y)/35))
      if(x>=32&&x<288&&y>=24&&y<216){
        if(src[k-1]!==black||src[k+1]!==black||src[k-320]!==black||src[k+320]!==black)
          out[k]=0xff1c0709
        else if(x>=208&&x<280&&y>=73&&y<146)dot(x,y,0x1b0e2f,.65)
      }
      continue
    }
    const top=src[k-320]!==c,left=src[k-1]!==c,bottom=src[k+320]!==c
    const rim=top?1:bottom?-1:left?1:0
    const sweep=Math.abs((tick*2)%460-70-x+y*.47)
    let tone=3+rim
    let ramp=silver
    if(c===0xff50e8ff||c===0xff10c0e0){
      ramp=gold
      if(y<46&&x>=120){
        tone=y<27?5:y<33?4:y<35?2:y<41?3:1
        if(top)tone=5
        else if(bottom)tone=1
      }else if(x>=208&&y>=72&&y<146){
        const r=Math.hypot(x-244,y-109)
        tone=(r>32?4:r>29?1:r>26?3:2)+rim+Math.round(Math.sin((x-y)/12))
      }else if(x>=210)tone=3+rim+Math.round(Math.sin(y/6))
      else tone=2+rim+Math.round(Math.sin((x+y)/10))
      if(sweep<7)tone+=2
    }else if(c===0xff3040ff||c===0xff1040c0){
      const skin=x>=80&&x<103&&y>=77&&y<91
      ramp=skin?face:scarlet
      const d=Math.hypot(x-(y<87?85:95),y-(y<87?68:94))
      tone=(d<7?4:d<14?3:d<21?2:1)+rim
      if(x>119)tone=3+rim
    }else if(c===0xffffe050||c===0xffb0c050){
      ramp=glass
      const radius=Math.hypot(x-115,y-109)
      tone=radius>59?5:radius>54?4:radius>46?3:radius>30?2:1
      if(c===0xffb0c050)tone=1
      if(top&&radius<54)tone++
    }else if(c===0xfff070ff||c===0xffc040c0){
      ramp=violet
      tone=(c===0xffc040c0?1:3)+rim+Math.round(Math.cos((x+y)/10))
    }else if(c===0xff10e050)ramp=glass
    else if(y<55||x<65)tone=5
    else tone=(c===0xffc0c0c0?1:3)+rim+Math.round(Math.sin((x+y)/9))
    dot(x,y,ramp[Math.max(0,Math.min(5,tone))])
  }
  // Lens glints on the star, coin and hull. Dim between passes.
  for(const [x,y,phase] of [[60,120,0],[265,82,61],[136,124,103],[223,29,35]]){
    const glow=Math.max(0,1-Math.abs((tick+phase)%140-70)/14)
    if(!glow)continue
    for(let i=-8;i<=8;i++){
      const a=glow*(1-Math.abs(i)/9)
      dot(x+i,y,0xfffdde,a)
      dot(x,y+i,0xfffdde,a)
      dot(x+i,y+i,0xffc867,a*.45)
    }
  }
}
