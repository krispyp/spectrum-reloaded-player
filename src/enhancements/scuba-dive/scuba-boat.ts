import {sprite} from './scuba-art'

type Pen=CanvasRenderingContext2D
const shadow='#0b0c23',steel='#635882',ivory='#bcb2d9'

export function drawBoat(ctx:Pen,retro:boolean,x:number,y:number,w:number,h:number){
  sprite(ctx,retro,x,y,w,h,(fill,box,_shade,c)=>{
    c.scale(w/56,h/28)
    function metal(a:string,b:string,top:number,bottom:number){
      const g=c.createLinearGradient(0,top,0,bottom)
      g.addColorStop(0,a);g.addColorStop(1,b)
      return g
    }
    // Foremast, forestay and safety rail.
    fill(steel,'M6 0H6.6L7 11H5.9ZM6 1L1 10H.6ZM6 2L18 9L17 9Z')
    box(ivory,6.3,.3,.33,9)
    box(shadow,5.8,.2,1,.7)
    box('#b44329',6.7,1,2,.8)
    box(ivory,1,8,15,.32)
    for(const u of [1,6,10,14])box(shadow,u,8,.32,3)
    box(shadow,21,2,.52,4)
    box('#cc653d',20.7,2,1.2,1)
    box(ivory,21,2,.8,.33)
    box(shadow,28,3,2,3)
    box(steel,29,3,.67,3)
    // Sloping windscreen with a shaded roof overhang.
    fill(shadow,'M11 11L16 9L19.5 5H32L31 11L34 13H14Z')
    fill(metal('#15112d','#322d50',6,10),'M13 11L17 9L20 5.5H31L30.5 12H16Z')
    fill('#392f5b','M17 9.5L19.7 5.4H31V6H20L18 9.5ZM19 5H34L33 6H19Z')
    fill(ivory,'M18.3 4.7H32L34 5.3H18Z')
    for(const u of [20,24,28]){
      const slope=u===20?2: .4
      fill(metal('#a85b2b','#ffce75',6,9),'M'+u+' 6h2.8l-.3 3H'+(u-slope)+'Z')
      fill('#ffe7a5','M'+u+' 6h1.7l-1.6 1.4h-'+slope+'Z')
    }
    box('#52466a',15,9.65,16,.45)
    box(shadow,29,10,1.3,2)
    box('#ffda88',31.5,5.8,1.5,.6)
    // Brushed cylinders, retaining straps and ladder.
    for(const u of [38.4,43.3]){
      box(shadow,u+1,8,1,2)
      box('#b48749',u+.7,8,1.8,.5)
      fill(shadow,'M'+u+' 14v-4q1.6-2.2 3.2 0v4Z')
      box('#282241',u+.33,10,2.5,4)
      box('#796891',u+1.5,9.7,1,4)
      box('#805340',u+.3,10,2.5,.8)
      box(shadow,u,12,3.4,.66)
    }
    fill(shadow,'M49 15V11Q51 7 54 10L56 12V21H55V12.4L53 10.6Q50 9 50 12V15Z')
    for(const j of [14,17,19])box('#acaadd',52,j,3,.45)
    box(steel,55.5,12,.45,8)
    // Raised bow, rubbed timber, faded paint and a submerged copper keel.
    const hull='M0 10Q12 11 31 10L34 13H53V20L48 21H25Q7 18 0 10Z'
    fill(shadow,hull)
    c.save();c.clip(new Path2D(hull))
    fill(metal('#18344e','#0a1d34',10,15),'M1 10.6Q17 11.8 31 10.6L34 13.6H52.5V16H3Z')
    fill('#635982','M0 10Q15 11 31 10L34 13H53V13.6H34L31 10.6Q18 11.6 0 10.6Z')
    fill('#234759','M0 12L32 13V13.5L0 12.5Z')
    for(const u of [9,14,19,24]){
      box(steel,u,11.8,2,1.5)
      box(shadow,u+.33,12,1.5,1)
    }
    fill('#193d50','M3 13.4Q26 15 53 14V21H6Z')
    fill(metal('#40395d','#191635',14.5,19),'M4 14Q30 15.6 52 14.6V20H6Z')
    fill(metal('#32284d','#0e0d24',16,21),'M7 16Q31 17.5 52 16V20H15Z')
    fill('#a898d26e','M2 14L27 15.3L52 14.7V15.1L26 15.8Z')
    for(let i=0;i<27;i++)box(i%3?'#102e4444':'#b8d5dd33',4+i*13%47,13+i*7%17/3,.5+i%4*.5,.33)
    c.restore()
    for(const u of [12,27,46]){
      box(shadow,u,12.3,1.7,3.6)
      box('#312846',u+1,12.6,.4,2.5)
      box(steel,u+.7,11,.33,1.4)
    }
    for(const u of [28,32,51])box('#201c39',u,20,.8,u===32?8:4)
    fill('#211c42','M33 20L45 22H53V23H44Z')
    box('#9387bc',41,21.7,11,.4)
  })
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(w/56,h/28)
  const lamp=ctx.createRadialGradient(32,6,0,32,6,9)
  lamp.addColorStop(0,'#ffda8db0')
  lamp.addColorStop(.33,'#ffad4944')
  lamp.addColorStop(1,'#ff9b3900')
  ctx.fillStyle=lamp
  ctx.fillRect(23,-3,18,18)
  ctx.restore()
}

// Lean from the waist while watching the roll over the gunwale.
export function deckhand(c:Pen,lean:number){
  c.save()
  c.translate(49,13)
  function paint(colour:string,path:string){c.fillStyle=colour;c.fill(new Path2D(path))}
  paint(shadow,'M-1.4 0L-1.1-3H1L1.5 0Z')
  c.translate(0,-2)
  c.rotate(lean*.44)
  paint(shadow,'M-1.5.5L-1.7-3Q-1-5 .7-4L1.5-2L1 .5Z')
  paint('#613333','M-1.3 0L-1.4-3L-.8-4L.7-3.6L.3 0Z')
  paint('#d9905c','M-.4-4L.6-4L1-2L.3-1Z')
  paint('#30485a','M-.9-3L.1-3.4L1-1L2-.4L1.6.3L.2-.4Z')
  paint('#98644b','M1.6-.5L2.7-.3L2.3.4H1.5ZM-.5-4V-6L.8-6L1.5-5L1-4Z')
  paint('#ffcc8e','M.5-5.6H1.2L1.5-5H.6Z')
  paint(shadow,'M-.9-4.7L-1-6Q0-7.5 1-6L2-5.8V-5.5H-.3V-4.5Z')
  c.restore()
}
