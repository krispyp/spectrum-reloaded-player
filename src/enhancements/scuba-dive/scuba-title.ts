// Coordinates follow the player's illustrated title in the 256 x 192 display.
type Pen=CanvasRenderingContext2D
export function diveTitle(c:Pen,retro:boolean){
  const shade=(top:number,bottom:number,...colours:string[])=>{
    const g=c.createLinearGradient(0,top,0,bottom)
    colours.forEach((colour,i)=>g.addColorStop(i/(colours.length-1),colour))
    return g
  }
  const fill=(colour:string|CanvasGradient,path:string)=>{
    c.fillStyle=colour;c.fill(new Path2D(path))
  }
  const line=(colour:string|CanvasGradient,width:number,path:string)=>{
    c.lineWidth=width;c.strokeStyle=colour;c.stroke(new Path2D(path))
  }
  const dot=(colour:string,x:number,y:number,r:number,h=r)=>{
    c.fillStyle=colour;c.beginPath();c.ellipse(x,y,r,h,0,0,Math.PI*2);c.fill()
  }
  c.save()
  c.lineCap=c.lineJoin='round'
  c.fillStyle='black';c.fillRect(0,0,256,192)
  // Broad, worn gold capitals, spaced to the original eight letter positions.
  const letters=[
    'M16 3Q10 -1 4 1Q-2 4 2 9L12 13Q8 15 1 11L0 16Q10 20 15 16Q20 10 12 8L5 5Q9 3 15 7Z',
    'M16 2C-5 -8 -6 26 16 16L15 11C2 18 2 0 15 7Z',
    'M0 1L5 0V11Q8 16 11 11V1L16 0V12C15 20 1 20 0 12Z',
    'M0 1Q21 -3 14 8Q23 19 0 17ZM5 4V7Q15 5 5 4ZM5 10V14Q17 13 5 10Z',
    'M0 17L5 1L11 0L17 17L12 18L11 14H6L5 17ZM7 10H10L8 5Z',
    'M0 1C22 -4 22 21 0 17ZM5 5V13C13 13 13 4 5 5Z',
    'M3 1L14 0V4L11 5V13L14 14V17H3V14L6 13V5L3 4Z',
    'M0 1L5 0L9 12L12 1L17 0L12 17L6 18Z',
    'M1 1L16 0V4L6 5V7H14V10L6 11V14L16 13V17L1 18Z'
  ]
  c.save()
  c.translate(28,7)
  const gold=shade(0,18,'#fffac1','#ffc641','#fff090','#ffbf26','#cd6517')
  for(const [i,d] of letters.entries()){
    const p=new Path2D(d)
    c.save()
    c.translate(i*23+(i>=5?8:0),0)
    c.translate(.5,1);c.fillStyle='#813617';c.fill(p,'evenodd')
    c.translate(-.5,-1);c.fillStyle=gold;c.fill(p,'evenodd')
    c.clip(p,'evenodd')
    c.translate(.35,.5);c.lineWidth=.68;c.strokeStyle='#fff9af';c.stroke(p)
    for(let j=0;j<50;j++){
      const x=(j*7.71+i*3)%17,y=(j*j*3.35+i*5.67)%18
      dot(j%3?'#fff6bb88':'#7c361d99',x,y,.16+j%4*.08,.19)
    }
    c.restore()
  }
  c.restore()

  // The shark banks back towards the diver. The tail recedes behind
  // the broad shoulders, with a thin reflected rim along the leading edge.
  fill(shade(43,86,'#667fab','#2a466d','#10203f','#020714'),
    'M12 82Q18 54 53 51L71 50L80 46L81 49L90 49Q99 44 112 42Q97 49 94 56L92 71L86 58Q84 54 76 56C45 63 48 74 60 80L32 92Z')
  line('#8aabd0',.65,'M23 64Q34 52 70 50L80 46M90 49L108 43')
  fill('#101e36','M85 53L100 46L90 53L92 66Z')
  fill(shade(47,77,'#7f9abe','#324e77','#14253f'),'M22 73C35 64 39 54 52 48Q47 59 51 70Z')
  line('#bed5e6',.66,'M23 73C35 64 39 54 52 48')
  fill('#172843','M38 81L0 82Q15 76 23 77Z M52 97Q65 108 76 111L64 95Z')
  fill(shade(69,105,'#7593ad','#395b81','#1a3355','#0d1d33','#40566c'),
    'M13 82C22 73 40 67 57 69C72 70 88 79 89 85Q91 91 81 93Q78 100 65 103Q48 108 31 94Z')
  fill(shade(86,106,'#a1b5c2','#e0e3db','#859bab','#263e5b'),
    'M23 89Q37 94 51 91C67 86 73 92 89 88Q88 92 81 93Q78 101 65 103C45 107 37 96 23 89Z')
  fill(shade(84,107,'#425e7c','#142843','#030a18'),'M36 85C30 89 18 91 0 106Q12 103 24 99Q36 96 39 90Z')
  line('#7999b7',.65,'M1 105Q19 91 32 87')
  line('#a8c9de',.65,'M18 78Q39 65 62 70Q76 74 85 82')
  for(let i=0;i<5;i++){
    const x=38+i*2.6,y=80-i*.43
    fill('#06101e',`M${x} ${y}q-4 6 -.3 11q-1.7 -5 .3 -11`)
    line('#71879d',.34,`M${x-.9} ${y+.6}q-2.6 6 -.2 10`)
  }
  fill('#131424','M54 96Q65 90 82 93Q75 94 69 97Q61 96 54 96')
  line('#f1e8da',.64,'M55 95Q66 90 81 93M59 97Q65 98 72 96')
  for(let i=0;i<9;i++){
    const x=59+i*2,y=92.6+(x-70)**2*.014
    fill('#c2c7c6',`M${x} ${y}l1.2 -.1l-.4 ${.7+i%3*.3}Z`)
  }
  fill(shade(79,85,'#21344b','#496689'),'M60 82Q68 78 75 83L68 84Z')
  line('#7892ad',.4,'M62 81Q68 79 73 82')
  dot('#1b2b44',68,82,2,1.6)
  dot('#060b15',68.2,82,1.32,1.27);dot('#e4f5fd',68.6,81.6,.35)
  line('#0a162a',.8,'M81 86Q82 85 83 86')
  for(let i=0;i<48;i++)dot('#94bbd448',46+i*23%28,74+i*7%9,.2)

  // Tentacles taper into curls. The mantle remains beyond the right edge.
  function arm(path:string,w:number){
    const skin=shade(42,158,'#e379b7','#892a68','#b44480','#511e52')
    line('#330e3e',w+1,path);line(skin,w,path)
    c.save()
    c.translate(0,-w*.14);line('#dc659755',w*.69,path)
    c.translate(0,-w*.18);line('#f38abd88',w*.25,path)
    c.translate(0,-w*.08);line('#fc9abb',w*.08,path)
    c.restore()
  }
  arm('M263 51C239 62 237 79 207 71Q190 66 195 55',10)
  arm('M197 63C182 52 216 40 202 36',4)
  line('#ffafe5',1.4,'M203 38Q203 35 198 34')
  arm('M261 66C242 79 235 95 209 87Q191 80 183 71',9)
  arm('M260 77C238 78 229 90 231 112S244 145 227 151',7)
  arm('M228 151Q214 156 218 163',3)
  arm('M260 82C238 100 258 112 224 130Q207 139 214 144',6)
  line('#ff86ea',2,'M214 144C221 150 224 140 218 140')
  for(const [x,y] of [[193,59],[198,68],[205,72],[213,74],[221,74],[229,73],[238,69],[246,63],
    [202,87],[210,90],[218,91],[226,91],[235,88],[242,83],[232,99],[233,106],[234,113],
    [238,121],[239,129],[239,137],[236,144],[231,149],[246,108],[241,115],[232,123]]){
    dot('#441039',x,y,2,1.5);dot('#f299b8',x,y-.45,1.64,1.2);dot('#731739',x,y-.5,1,.7)
    dot('#ffcfba',x+.9,y-1,.42)
  }

  // White shell behind the trapped fin.
  const pearl=shade(148,168,'#ffffff','#aecdea','#48689c')
  fill(pearl,'M119 168Q136 140 150 150Q156 155 169 150Q185 144 207 168Z')
  line('#385784',1.1,'M125 166Q138 149 148 153M139 166Q131 157 151 156M185 165Q178 150 171 153M194 166L181 154')

  const red='#d92c29',edge='#380c25',shine='#ffb364',suit=shade(85,146,'#e75c39','#a31f26','#400c25')
  // Folded legs, one flipper extended towards the shark.
  fill(red,'M111 127Q93 119 86 108L90 103L108 117L92 102L100 103Q109 117 113 118L124 120L122 128Z')
  line(shine,1,'M87 107L105 121M94 103L108 117')
  line(edge,1,'M91 103L110 123L112 127')
  fill(suit,'M121 119Q141 108 156 111L178 116L201 123Q208 151 182 142Q171 139 162 132L151 129L160 124L139 130L121 128Z')
  line(edge,1.2,'M133 116L135 128M152 119L177 119M180 127Q188 140 198 133')
  line('#ff8253',1.6,'M124 120L147 113L165 116')
  fill(red,'M171 127L153 125L170 143L176 151L156 153L162 145Q131 121 155 119L178 120Z')
  line(edge,1.4,'M166 144L151 129L163 133M145 125Q151 116 170 119')
  line(shine,.9,'M147 127L162 143')
  fill(suit,'M174 80Q192 78 196 95Q213 116 206 132Q196 147 175 126Q157 113 156 91Z')
  fill('#941a30','M167 89L180 82L197 115L188 122L174 118Z')
  fill('#25203b','M177 113L199 109L210 102L214 108L198 118L178 122Z')
  line('#ffc55f',1.2,'M183 115L196 113L193 119L185 120Z')
  // Backpack and hose.
  fill(shade(78,117,'#ffb465','#ff5034','#ac172c'),'M183 83Q183 75 190 77Q198 79 202 91L216 113Q216 118 209 121Z')
  line(shine,1.6,'M189 79Q196 80 203 97L212 112')
  line(edge,2,'M191 94L200 88M202 111L211 105M210 118L215 115')
  line('#151431',3.7,'M189 80C182 76 185 58 174 66L163 77')
  line('#f2573e',1.5,'M190 79C183 72 185 59 174 65L163 77')
  // Hood, mask, regulator and bent arm.
  fill(shade(60,93,'#ff8548',red,'#8a1432'),'M147 82Q141 63 158 60Q172 59 173 74L169 92L161 95L157 88Z')
  line(shine,1,'M149 66Q158 58 168 64')
  fill('#f19162','M147 69L160 74L151 86L145 81Z')
  fill('#161535','M145 68L154 71L168 69L167 73L156 76L150 81L145 77Z')
  fill(shade(69,78,'#9ceaff','#277cad','#082343'),'M146 69L153 73L150 78L146 76Z')
  line('#b7ecff',.68,'M146.6 70.3L151.9 73M146.8 72L148.2 76')
  dot('#171933',149,84,4);dot('#68889d',149,84,2.7);dot('#102646',149,84,1.7)
  line(edge,5,'M151 84L168 69L176 66')
  line(red,3,'M151 84L168 69L176 66')
  line(edge,2,'M164 93Q176 77 183 96L179 119L163 145')
  fill(shade(86,145,'#ff6f46',red,'#a31835'),'M165 110C163 94 169 84 178 87C191 91 182 115 179 124Q177 133 162 146L158 141Q168 126 169 119L169 104Z')
  line(shine,1.2,'M177 89Q186 91 181 111L174 130L162 143')
  fill('#1a1930','M158 140L166 146L162 150L155 144Z')
  fill(shade(145,158,'#f77a47','#b13430','#47122b'),'M157 145L164 150L163 155L161 157L160 155L158 158L157 156L154 156L155 149Z')
  // Creases in the neoprene and reflected light on the mask and air cylinder.
  fill('#540e25','M158 89L169 82L164 92L169 94L162 104L160 95Z M180 110L177 122L166 137L176 113Z M185 120L196 127L201 123L199 132L192 130Z M138 115L145 115L136 120L141 128L135 126Z')
  fill('#75182b','M146 124L153 121L168 121L165 126L151 124L155 132Z M167 101L170 92L177 89L171 96Z M181 84L189 97L186 97Z')
  line('#370f25',1.1,'M156 149L160 152M155 151L159 154M155 153L158 156M148 118L162 115M160 104L166 109M152 66L160 64L165 66M192 85L199 92L205 106')
  line('#ff9862',.87,'M168 102L171 92L176 90M153 62L161 61L165 63M192 81L197 86M202 96L207 105M173 129L164 139M143 113L149 112L156 113M115 120L121 121')
  line('#ffc79b',.6,'M147 70L151 72M145 74L146 77M160 145L164 141')
  for(let i=0;i<6;i++)line('#344863',.75,`M${153+i*2} ${80-i*1.7}l2 2.4`)
  // Scalloped lip closes across the foot.
  fill(pearl,'M120 168L135 161Q140 155 145 162Q151 157 156 165Q163 152 170 160Q177 155 182 162Q187 155 194 163L207 168Z')
  line('#fff7e3',1.2,'M122 167L135 161Q140 155 145 162Q151 157 156 165Q163 152 170 160Q177 155 182 162Q187 155 194 163')
  if(retro){c.restore();return}
  c.fillStyle='#69e5ff'
  c.font='bold 7.8px monospace';c.textBaseline='top';c.textAlign='left'
  function write(word:string,x:number,y:number,spacing:number){
    for(const [i,letter] of [...word].entries())c.fillText(letter,x+spacing*i,y)
  }
  write('© DURELL',24,120,8);write('SOFTWARE 1983',1,128,8)
  write('BY',49,144,8);write('MIKE RICHARDSON',1,152,8)
  c.fillStyle='#f2f4fa';write('1-4 SELECT SKILL    K REDEFINE KEYS',7,168,7)
  c.restore()
}

// Deliberate bands of blue, scarlet and violet, with shared cool shadows.
// Sample the middle of each design pixel to keep thin contours sharp.
const inks=[
  0x000000,0x09091e,0x17132f,0x351033,0x59102e,0x75182b,0x99172d,0xc4272e,0xe84032,
  0xff6642,0xff9155,0xffbd7e,0xffe8bc,0xfffbc0,0xffe456,0xff9f21,
  0x46174f,0x801f69,0xb43887,0xe55da5,0xff96bf,0xffc5da,
  0x152941,0x2b4569,0x55749a,0x8eacc5,0x16152f,0x262042,0x403264,0x59478d,0x7767b2,0xacaadd,0xdbcfff,
  0x38335b,0x615683,0x968fba,0xcfc7de,0xe9f5f7,0xffffff
].map(n=>[n>>16,(n>>8)&255,n&255])

const glyphs:Record<string,number[]>={
  '1':[4,12,4,4,4,4,14],'-':[0,0,0,31,0,0,0],'4':[2,6,10,18,31,2,2],
  S:[15,16,16,14,1,1,30],E:[31,16,16,30,16,16,31],L:[16,16,16,16,16,16,31],
  C:[15,16,16,16,16,16,15],T:[31,4,4,4,4,4,4],K:[17,18,20,24,20,18,17],
  I:[14,4,4,4,4,4,14],R:[30,17,17,30,20,18,17],D:[30,17,17,17,17,17,30],
  F:[31,16,16,30,16,16,16],N:[17,25,21,21,19,17,17],Y:[17,17,10,4,4,4,4]
}

export function pixelTitle(frame:ImageData){
  const canvas=document.createElement('canvas')
  canvas.width=768;canvas.height=576
  const p=canvas.getContext('2d')!
  p.scale(3,3)
  diveTitle(p,true)
  const source=p.getImageData(0,0,768,576).data
  canvas.width=256;canvas.height=192
  const image=p.createImageData(256,192)
  for(let y=0;y<192;y++)for(let x=0;x<256;x++){
    const to=4*(y*256+x),i=4*((3*y+1)*768+3*x+1)
    image.data[to+3]=255
    // Keep the credits aligned to the actual character cells on the tape.
    const n=4*((y+24)*320+x+32)
    if(y>=120&&y<160&&frame.data[n]===80&&frame.data[n+1]===224){
      image.data.set([196,182,236],to)
      continue
    }
    if(!(source[i]|source[i+1]|source[i+2]))continue
    let best=Infinity
    const bias=y>30?((x+y)%2?6:-6):0
    for(const ink of inks){
      const error=(source[i]+bias-ink[0])**2+(source[i+1]+bias-ink[1])**2+(source[i+2]+bias-ink[2])**2
      if(error<best){image.data.set(ink,to);best=error}
    }
  }
  p.putImageData(image,0,0)
  for(const [i,ch] of [...'1-4 SELECT SKILL    K REDEFINE KEYS'].entries()){
    p.fillStyle=i<3||i===20?'#ffe456':'#e9f5f7'
    glyphs[ch]?.forEach((bits,y)=>{
      for(let x=0;x<5;x++)if(bits&(16>>x))p.fillRect(7+i*7+x,169+y,1,1)
    })
  }
  return canvas
}
