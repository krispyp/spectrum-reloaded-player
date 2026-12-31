import type { Animal } from './scuba-marine'
import type { DiveLight } from './scuba-reef'
import type { LocalLight } from './scuba-loot-art'
import type { Match } from './scuba-tracker'
import type {spriteBank} from '../sprite-bank'

// Use visible diver pixels rather than padding around a swimming pose.
export function sharkJaw(a: Animal, pose?: Match) {
  if (a.kind !== 'shark' || !pose || pose.slot >= 64) return 0
  const x = a.x + (a.left ? a.x0 : a.x1), y = a.y + Math.floor(a.h * .56)
  let distance = 64 ** 2
  for (let j = 0; j < (pose.visibleRows ?? pose.h); j++) {
    for (let i = 0; i < pose.w; i++) {
      if (pose.rows[j] & (1 << (pose.w - 1 - i)))
        distance = Math.min(distance, (pose.x + i - x) ** 2 + (pose.y + j - y) ** 2)
    }
  }
  // The open mouth should be readable before contact. Ignore a diver
  // passing behind the tail, even when the smaller shark is turning.
  const ahead=a.left ? x-pose.x : pose.x+pose.w-1-x
  if(ahead < -a.w*.7)return 0
  return Math.min(1,(64-Math.sqrt(distance))/38)
}

// Match each shark once per submission. Keep only local motion history,
// separate from the reusable artwork and from the game's collision state.
export function jawMotion(){
  type Track={a:Animal,open:number,hold:number,target:number,extended:boolean}
  let previous:Track[]=[],last=-1
  return (animals:Animal[],tick:number,pose?:Match)=>{
    const elapsed=tick-last
    if(elapsed<0||elapsed>8)previous=[]
    last=tick
    const next:Track[]=[],steps=new Map<Animal,number>()
    for(const a of animals){
      if(a.kind!=='shark')continue
      let index=-1,best=12**2
      for(const [i,{a:b}] of previous.entries()){
        if(a.w!==b.w||a.left!==b.left&&!a.turning&&!b.turning)continue
        const delta=(a.x-b.x)**2+(a.y-b.y)**2
        if(delta<best){index=i;best=delta}
      }
      const prior=index<0?undefined:previous.splice(index,1)[0]
      const dt=prior?elapsed:1
      const distanceCue=sharkJaw(a,pose)
      // The tips of a diver's fins change distance during each kick.
      // Ignore small reversals while still allowing full open and shut.
      const target=prior&&distanceCue>0&&distanceCue<1&&
        Math.abs(distanceCue-prior.target)<.09?prior.target:distanceCue
      const hold=target===1?22:Math.max(0,(prior?.hold??0)-dt)
      const old=prior?.open??0
      const open=Math.max(old-dt/48,Math.min(old+dt/36,hold?1:target))
      const extended=open===1||!!(prior?.extended&&open>0&&open<=old)
      next.push({a,open,hold,target,extended})
      // Keep the six broad beats. Split only the beat next to rest,
      // in both directions, so the first lip movement is visible.
      const t=open<1/6?Math.round(open*12)/12:Math.round(open*6)/6
      const step=2*t*t*(3-2*t)
      // Negative steps distinguish the return stroke, when the upper
      // tooth row comes forward before the snout settles.
      steps.set(a,step&&step<2&&extended&&!a.turning?-step:step)
    }
    previous=next
    return steps
  }
}

// Flatten the short absolute paths below once per centreline. Repeated
// SVG getPointAtLength calls during a new pose can stall a whole frame.
const curves = new Map<string, ReturnType<typeof sampleCurve>>()
function sampleCurve(path: string) {
  const points = [{x: 0, y: 0, length: 0}]
  let length = 0, cx = 0, cy = 0, previous = ''
  for (const [, op, args] of path.matchAll(/([MLCQST])([^MLCQST]+)/g)) {
    const v = args.trim().split(/\s+/).map(Number)
    const {x, y} = points[points.length - 1]
    if (op === 'M') {
      points[0] = {x: v[0], y: v[1], length}
      continue
    }
    if (op === 'S' || op === 'T') {
      const reflect = (op === 'S' ? 'CS' : 'QT').includes(previous)
      v.unshift(reflect ? 2*x-cx : x, reflect ? 2*y-cy : y)
    }
    const end = v.length-2
    if (end) { cx = v[end-2]; cy = v[end-1] }
    previous = op
    const steps = end ? 32 : 1
    for (let i = 1; i <= steps; i++) {
      const t = i/steps, u = 1-t
      const axis = (a: number, j: number) => end === 4
        ? u*u*u*a + 3*u*u*t*v[j] + 3*u*t*t*v[j+2] + t*t*t*v[j+4]
        : end === 2 ? u*u*a + 2*u*t*v[j] + t*t*v[j+2] : v[j]
      const px = axis(x,0), py = axis(y,1), last = points[points.length-1]
      const delta = Math.hypot(px-last.x,py-last.y)
      length += delta
      if (delta) points.push({x:px,y:py,length})
    }
  }
  return {length, at(distance: number) {
    let lo = 0, hi = points.length-1
    while (hi-lo>1) {
      const mid = (lo+hi)>>1
      if (points[mid].length<distance) lo = mid
      else hi = mid
    }
    const a = points[lo], b = points[hi], f = (distance-a.length)/(b.length-a.length)
    return {x:a.x+f*(b.x-a.x), y:a.y+f*(b.y-a.y)}
  }}
}
function centreline(path: string) {
  if (!curves.has(path)) curves.set(path, sampleCurve(path))
  return curves.get(path)!
}

// Always rasterise the complete tape cell. A cropped match only affects
// removal of original ink, never the artwork, scale or cache identity.
export type MarinePose=Pick<Animal,'kind'|'w'|'h'|'phase'|'left'|'vertical'|'outline'|'turning'>

// Chromium rasterises the swimming shark's clipped shading differently
// on OffscreenCanvas. Keep those poses on the original canvas path.
export function canPrepare(pose:MarinePose){
  return pose.kind!=='shark'||pose.turning
}

export function motionVariants(pose:MarinePose){
  if(pose.turning||pose.kind==='eel')return [0]
  if(pose.kind==='ray')return Array.from({length:12},(_,i)=>i)
  return [0,1,-1]
}

export function marineKey(a:MarinePose,breath:number,jaw:number){
  return [a.kind,a.phase,a.left,a.vertical,a.w,a.turning,breath,jaw].join('/')
}

function surface(w:number,h:number){
  if(typeof document==='undefined')return new OffscreenCanvas(w,h)
  return Object.assign(document.createElement('canvas'),{width:w,height:h})
}

export function marineTile(a: MarinePose, scale: number, breath: number, stroke: number) {
  const alert=Math.abs(stroke)
  const { kind: k, w, h, phase, left, vertical, outline, turning } = a
  const canvas = surface(w*scale,h*scale)
  const hi = surface(w*8,h*8)
  const c = hi.getContext('2d',{willReadFrequently:true})!
  c.scale(8, 8)
  c.lineJoin = c.lineCap = 'round'
  const f = (v: string, p: string, r = 0) => {
    c.fillStyle = c.strokeStyle = '#' + v
    const path = new Path2D(p)
    if (r) { c.lineWidth = r; c.stroke(path) } else c.fill(path)
  }
  const d = (v: string, x: number, y: number, r: number, t = r) => {
    c.fillStyle = '#' + v
    c.beginPath()
    c.ellipse(x, y, r, t, 0, 0, 7)
    c.fill()
  }
  const dark = '0e2132', white = 'f8f1d5', sea = '659da6', peach = 'ecb482', rust = '99594a', wine = '653d40'
  function eye(x: number, y: number, r = .6) { d(dark, x, y, r * .76, r * .63) }
  const length = vertical ? h : w
  // Vertical banks transpose the scanlines. Normalise them before
  // decorating the arms, so the same drawing also works on a descent.
  if (vertical) c.transform(0, 1, 1, 0, 0, 0)
  if (left && k !== 'shoal') { c.translate(length, 0); c.scale(-1, 1) }
  const points = outline.map(n => {
    const u = n % 320, v = Math.floor(n / 320), x = vertical ? v : u
    return [left ? length - 1 - x : x, vertical ? u : v]
  })
  function strand(x: number, y: number, skin: string, light: string) {
    const u = x + .5 + breath * .18 * Math.sin(y * .3 + x * .22)
    d(skin, u, y + .5, .72)
    d(light, u, y + .27, .5, .14)
  }
  function strands(end: number, skin: string, light: string) {
    for (const [x, y] of points) if (x < end) strand(x, y, skin, light)
  }
  if (turning && k === 'shark') {
    // The caudal fin folds behind the head in the middle of a turn.
    // Landmarks are in cell coordinates, independent of the screen crop.
    const big = w === 56
    const [back, side, rim] = big ? ['344656', '586975', 'a6bdc2'] : ['133e61', '226088', '86c6ce']
    const belly = 'd4ded9'
    const [tail, fin, nose, wing] = (big ?
      [[10, 37, 56, 39], [24, 43, 56, 40], [32, 44, 56, 35], [12, 9, 22, 14], [1, 21, 39, 22], [0, 23, 48, 23]] :
      [[8, 32, 46, 27], [16, 36, 48, 35], [31, 38, 47, 29], [11, 7, 18, 11], [0, 13, 31, 19]])[phase]
    if (!big) c.scale(1, .64)
    // Anchor each far fin inside the painted shoulder. The source belly
    // sits lower than the shaded body, especially as the tail unfolds.
    if (big) {
      const farFin = [
        'M39 13Q49 17 43 23L47 20L49 14Z',
        'M42 13Q46 21 53 24L49 17L46 13Z',
        'M40 13Q36 16 32 24L42 17ZM48 13Q52 16 56 24L46 17Z',
        'M9 13Q12 20 19 24L16 17L13 13Z',
        'M22 13Q32 17 26 23L30 20L32 14Z',
        'M24 13L34 20L33 15Z'
      ][phase]
      f(back, farFin)
      if (phase === 5) f(side, 'M7 12Q13 20 39 18L43 14L32 10Z')
    }
    const frontal = phase === 2
    if (phase === 3) {
      // The tail is still behind the shoulders as the snout emerges.
      f(back, 'M0 12Q8 9 9 1L11 8L16 2L14 10L8 17L3 23L5 17Z')
      f(side, 'M0 12Q6 6 13 8L22 12L17 15L12 17L4 16Z')
      f(rim, 'M1 11Q9 3 22 12Q11 7 1 11')
      f(belly, 'M3 14Q11 16 21 12L17 17L9 19Z')
      f(back, 'M9 14L13 15L5 23H3ZM13 17L19 23L17 19Z')
      for (let i=0;i<3;i++) f(back,'M'+(12+i)+' 10q-1 2 0 4',.48)
      eye(17,11.4,.7)
      f(dark,'M15 14L20 13L17 '+(14+alert)+'Z',.42)
    } else if (frontal) {
      c.translate(fin, 0)
      f(back, 'M-2 10Q0 6 0 1L2 9ZM-4 11Q-9 10 -11.6 5L-9 12L-12 18L-5 13Z')
      if (!big) f(back, 'M-4 14L-12 23L-2 16M4 14L10 23L6 15Z')
      f(side, 'M-7 14Q-6 6 0 6Q6 6 7 14L4 17H-4Z')
      f(rim, 'M-6 12Q0 3 6 12Q0 7 -6 12')
      f(back, 'M-7 14Q0 9 7 14L4 17H-4Z')
      f(belly, 'M-7 14Q0 12 7 14Q0 25 -7 14')
      const gape = alert / 2
      const mouth = `M-5 16Q0 ${12 - gape * 3} 5 16Q0 ${13.5 + gape * 7} -5 16Z`
      f(gape ? '401e27' : dark, mouth)
      if (gape) {
        c.save()
        c.clip(new Path2D(mouth))
        f('a65051', 'M-4 19Q0 15 4 19Z')
        for (let i = -3; i <= 3; i++) {
          const y = 16 - (2 + gape * 1.5) * (1 - i * i / 25)
          f('fff6de', `M${i-.54} ${y-.3}l.54 ${1.6*gape} .54 ${-1.6*gape}Z`)
        }
        c.restore()
      }
      for (const x of [-5, 5]) {
        eye(x, 12, .75)
        d(dark, x * .55, 13.4, .29, .16)
      }
    } else {
      const base = Math.min(tail + 5, nose - 10)
      c.save()
      c.translate(tail, 0)
      f(back, 'M9 11Q3 9 0 2L2 12L0 19L8 13Z')
      f(side, 'M0 2L8 11L3 10Z')
      c.restore()
      c.save()
      c.translate(fin, 0)
      f(back, 'M-6 9Q0 6 0 1Q3 3 5 8Z')
      f(side, 'M0 1L5 8L2 7Z')
      c.restore()
      c.translate(nose, 0)
      const root = base - nose
      f(back, 'M' + root + ' 11Q-12 2 0 12L-5 15Q-10 20 ' + root + ' 13Z')
      f(side, 'M' + root + ' 12Q-12 4 0 12L-5 15Q-10 18 ' + root + ' 13Z')
      f(rim, 'M' + root + ' 11Q-10 2 0 12Q-10 5 ' + root + ' 11')
      f(belly, 'M' + root + ' 13Q-12 15 0 12L-5 16Q-10 19 ' + root + ' 13')
      f(dark, 'M-8 14L-3 13.5L-5 ' + (14 + alert) + 'Z')
      eye(-4, 11.6, .7)
      for (let i = 0; i < 4; i++)f(back, 'M' + (-9 - i) + ' 10q-1 2 0 4', .4)
      c.translate(wing - nose, 0)
      f(back, 'M0 13L6 14Q3 20 -4 23Z')
      f(side, 'M0 13L4 14L-4 23Z')
    }
  } else if (turning && k === 'shoal') {
    // The fish face the viewer together for a single pose.
    const ink = new Set(outline)
    for (const n of outline) {
      const shade = !ink.has(n - 320) ? 'cae2dc' : ink.has(n + 320) ? '87afaf' : '51869a'
      d(shade, n % 320 + .5, Math.floor(n / 320) + .5, .68)
    }
  } else if (turning) {
    // Foreshortening and folded tails have dedicated poses. Shade the
    // local contour instead of shrinking a broadside into the turn.
    const [back, side, belly] = k === 'eel' ? ['41472c', '94984e', 'd3bc86'] : k === 'needle' ? ['247389', '72b6bb', 'd2f0e8'] :
      k === 'ray' ? ['243e35', '788651', 'd8cb86'] :
      k === 'fish' ? ['53463d', 'aa9675', 'efe2b8'] : ['643940', 'b06c60', 'e9beaa']
    const mid = (vertical ? w : h) / 2
    const pixels = new Set(points.map(([x, y]) => y * 64 + x))
    const lo = Math.min(...points.map(p => p[0])), hi = Math.max(...points.map(p => p[0]))
    const front = k === 'fish' || k === 'squid' ? lo : hi
    for (const [x, y] of points) {
      const upper = !pixels.has((y - 1) * 64 + x)
      d(y > mid * 1.12 ? belly : y < mid * .8 ? back : side, x + .5, y + .5, .79)
      if (upper) d(side, x + .5, y + .33, .62, .32)
    }
    eye(front === lo ? lo + 2 : hi - 2, mid - .5, .58)
  } else {
    if (k === 'shark') {
      const big = w === 56
      const back = big ? '344656' : '133e61', flank = big ? '586975' : '226088', sheen = big ? '7d9099' : '438ba5', rim = big ? 'a6bdc2' : '86c6ce', belly = 'd4ded9', shade = '909fa3'
      if (!big) c.transform(.845, 0, 0, .56, 1, .65)
      // Far pectoral, pelvic and anal fins
      f(back, 'M32 14L42 15L52 19Q46 19 37 16M21 14L20 17L26 15M15 13L13 15L19 14')
      f(sheen, 'M38 16L41 15L52 19Z')

      // The tail sweeps about the peduncle. The nose and trunk never move with it.
      c.save()
      const swing = [0, 1, 0, -1][phase]
      c.translate(11, 12)
      c.rotate(-swing * .38 + breath * .035)
      c.translate(-11, -12)
      f(back, big ? 'M12 11Q7 10 0 4Q2 9 3 12L1 20Q5 18 8 14L13 13Z' : 'M12 11Q7 10 1 1Q3 9 3 12L2 20Q6 18 10 13L12 13Z')
      f(flank, big ? 'M0 4Q5 10 10 11L7 13L2 18Q6 11 0 4' : 'M1 1Q5 9 9 11L8 13L3 18Q5 11 1 1')
      f(sheen, big ? 'M0 4L8 10L12 11L7 11Z' : 'M1 1Q5 9 12 11L8 11Z')
      f(rim, big ? 'M1 20L6 15L4 18Z' : 'M2 20L6 16L4 19Z')
      c.restore()
      f(back, big ? 'M26 9Q32 6 31 1Q35 2 39 8Z' : 'M28 9Q32 7 30 1Q33 1 36 8Z')
      if (!big) { c.save(); c.translate(-1, 0) }
      f(flank, 'M31 1Q34 3 37 8L33 8Z')
      f(sheen, 'M31 1Q35 3 38 8L36 7Z')
      if (!big) c.restore()
      if (!big) f(back, 'M14 11L15 8L19 10Z')

      // Separate the overhanging rostrum from the recessed lower jaw.
      const profile = big ? 'M5 12C16 9 23 5 36 6C44 6.6 52 9.5 55.85 12.35Q55 14 52.1 14L51.2 14.05L51.1 14.6Q49 17.4 41 18.1Q28 19.5 16 15.1L6 13Z' : 'M5 12Q24 6 36 7Q44 7.3 56 10.7L51.9 13L51.55 13.8Q47 16.2 37 16.5Q23 16.6 6 13Z'
      f(flank, profile)
      c.save(); c.clip(new Path2D(profile))
      f(back, 'M5 12Q36 3 56 12L55 13Q46 11 41 12L31 11Z')
      f(sheen, 'M6 12Q26 5 35 5Q48 6 57 12Q47 9 42 10Q35 9 30 10L18 11Z')
      f(rim, 'M13 11Q30 3 47 8L54 11Q38 5 21 10Z')
      f(big ? '91a4ae' : '5698b4', big ? 'M9 11Q24 4 37 6L46 8Q29 6 9 11' : 'M12 10Q30 5 46 8L42 9L29 8Z')
      for (const [x, y] of [[16, 10], [21, 8.5], [26, 8], [33, 7], [41, 8], [44, 8.5]]) {
        f(big ? 'aebfc2' : '82bed0', 'M' + x + ' ' + y + 'l1 -1 -.45 1.3 .5 1.45Z')
      }
      f(shade, big ? 'M6 12.6L20 13.5L22 13L27 14L30 13.7L34 14.5L39 14L42 13.8L45 13L46 13.4L49 12.7L52 13L56 12L56 19H6Z' : 'M6 12.6L26 13.4L38 13L45 11.5L50 11.8L52 11L56 10.8L56 18H6Z')
      f(belly, big ? 'M11 13L24 14.3L29 14.1L35 15.2L42 14.7L45 14L49 13.8L52 15L51 18H12Z' : 'M10 13L34 14L45 12.4L50 12.3L54 14L50 17H11Z')
      c.restore()
      for (let i = 0; i < 5; i++) {
        const x = 39 + i * 1.39 + breath * .08 * i
        f('25343e', 'M' + x + ' 10.6q-1.6 2.3 -.15 ' + (4.9 - i * .34), .38)
        f('94a4a6', 'M' + (x + .4) + ' 11q-1.3 2 -.1 ' + (4 - i * .32), .22)
      }
      c.save()
      c.translate(36, 14)
      c.rotate(breath * .045)
      c.translate(-36, -14)
      f(back, big ? 'M32 13Q36 12 39 14Q34 22 28 23Q32 18 32 13' : 'M35 13L41 13Q40 18 34 25Z')
      f(flank, big ? 'M32 13L38 14L28 23Q32 18 32 13' : 'M36 13L40 14L34 25Z')
      f(sheen, big ? 'M29 22L33 14L37 14Z' : 'M35 13Q37 12 41 14L38 14Z')
      c.restore()
      {
        // Lift the rostrum first. Keep the hinge behind the eye and
        // slide the upper arcade forward independently on the return.
        c.save()
        const gape=alert/2, thrust=stroke<0?Math.sin(Math.PI*gape):0
        const lift=2.1*gape*(1.55-.55*gape)+.45*thrust
        const reach=9.7+1.5*thrust, drop=4.7*gape
        c.translate(42,big?13.3:12.4)
        c.clearRect(3,-7,12,16)
        const brow=big?-5.8:-4.5
        f(flank,`M1 ${brow}Q7 ${brow+.5} 13.9 ${-1-lift}Q13.6 ${.2-lift} 9 ${.5-lift}L2 1Z`)
        f(sheen,`M1 ${brow}Q7 ${brow+.5} 13.9 ${-1-lift}Q7 ${brow+1.7-lift*.5} 1 ${brow+1}Z`)
        f(back,`M3 -2Q8 ${-1.5-lift} 13.8 ${-1-lift}L12 ${-.1-lift}L3 1Z`)
        f(belly,`M1 -.1Q7 ${-1-lift} 13.8 ${-.9-lift}Q13.7 ${.1-lift} 9 ${.6-lift}L2 1Z`)
        d('0b1a23',7.35,-2.2-lift*.65,.66,.6)
        d('8498a1',7.14,-2.42-lift*.65,.15)
        d('283742',11.72,-1.25-lift,.32,.15)
        // Keep drawing the same head at rest. Fade the recessed gum
        // into the lip line as the jaws meet instead of swapping sprites.
        c.globalAlpha=Math.min(1,gape*5)
        f('933e44',`M0 .1Q3 -1 ${reach} ${-lift}Q5 1 8 ${drop}Q1 4 0 .1`)
        f('2a1321',`M.7 .35Q3 -.5 ${reach} ${.3-lift}Q4 1 8 ${drop}Q2 ${drop*.67} .7 .35`)
        f('dc8374',`M0 0Q4 ${-.6-lift} ${reach} ${-lift-.25}L${reach} ${.4-lift}Q4 ${.5-lift} 0 .3`)
        if(gape>0)for(let i=0;i<5;i++){
          const u=2.1+i*1.57+1.4*thrust
          f('fff6de',`M${u} ${.1-lift*u/reach}l.7 ${Math.min(1.6,gape*3)} .65 ${-Math.min(1.6,gape*3)-.2}Z`)
        }
        c.globalAlpha=1
        c.rotate(Math.atan2(drop,9))
        f('9eafb3','M0 0H10.5Q11 1.4 8 2.3Q4 3.6 -2 4Z')
        f('edece0','M0 0H10.5Q10.2 1.1 8 1.5Q4 2.2 0 3Z')
        f('273743','M.5 0Q6 -.6 10 -.25L10 .35L2 .4Z')
        c.globalAlpha=Math.min(1,gape*4)
        f('ad514c','M.5 0Q6 -.6 10 -.25L10 .35L2 .4Z')
        const tooth=Math.min(1.13,gape*3)
        if(gape>0)for(let i=0;i<4;i++)
          f('fff4d8',`M${4+i*1.38} .1l.48 ${-tooth} .62 ${tooth}Z`)
        c.restore()
      }

    }
    if (k === 'lobster') {
      const skin = '955654', light = 'c38678', under = '643940', cream = 'e9beaa'
      if (!phase) {
        c.save()
        c.transform(1, -breath * .021, 0, 1, 0, breath * .5)
        for (const [i, p] of ['C24 0 15 0 8 9', 'Q14 4 10 13', 'Q19 12 20 15', 'Q27 5 28 1Q31 4 32 6', 'Q13 8 12 12', 'Q17 5 16 9Q14 14 11 14', 'Q16 13 25 11', 'Q17 8 19 3', 'Q12 3 6 9L3 11', 'Q11 7 8 12L3 14'].entries()) {
          const path = 'M24 6' + p
          f(i % 2 ? skin : light, path, i > 7 ? .71 : 1)
          f(cream, path, .27)
        }
        f(skin, 'M2 12L4 9L8 7L5 11Z M1 15L5 13L9 13L5 15Z')
        f(light, 'M2 14L8 13L4 14.5Z M3 11L7 8L5 10Z')
        f(under, 'M43 5Q50 2 55 7L49 10L43 8Z')
        c.restore()
      } else strands(26, skin, cream)
      c.translate(0, [0, 1, 3, 2][phase])
      const squeeze = [1, .94, .82, .93][phase]
      c.transform(1, 0, 0, squeeze, 0, 6 * (1 - squeeze))
      f(skin, 'M44 5L50 4L55 7L47 7Z')
      f(skin, 'M17 7Q22 2 29 5Q40 1 55 7Q44 10 29 9L21 9Z')
      f(under, 'M21 8Q38 8 54 7Q42 10 22 9Z')
      f(light, 'M18 6Q23 3 30 5Q38 1 54 7Q45 5 38 6L26 7Z')
      f(cream, 'M28 5Q37 2 48 5Q37 4 30 6Z')
      f(under, 'M29 4Q26 6 29 9L27 9L26 5Z')
      for (let i = 0; i < 44; i++)d(i % 2 ? skin : light, 30 + i * 17 % 19, 5 + (i * 13 % 11) * .29, .18 + i % 3 * .08, .18)
      d(under, 22, 6.25, 1.76, 1.58); d('baa58f', 22, 6.15, 1.38, 1.15); d(dark, 21.8, 6.14, 1.08, .94)
      d('798887', 21.3, 5.7, .29, .18)
    }
    if (k === 'eel') {
      const curve = centreline([
        'M0 3Q2 -2 4 3C6 8.4 8 8.4 10 4C12 .9 14 .8 16 4Q18 8.1 21 5.6Q25 2 28 3',
        'M0 2Q3 12 7 4T13 4T19 4Q22 -1 25 3L28 4',
        'M0 6Q3 9 5 4T10 4T16 4Q20 -2 22 4T28 4',
        'M0 6Q4 -3 6 4T12 4T18 4T24 4L28 4'
      ][phase])
      const len = curve.length
      let seed = 137
      const rand = () => ((seed = seed * 16807 % 2147483647) / 2147483647)
      for (let i = 0; i < len; i += .08) {
        const { x, y } = curve.at(i), t = i / len, r = .22 + 1.44 * Math.pow(t, .68)
        d('394e39', x, y - .2, r * 1.12, r * 1.42)
        d('849050', x, y - .48, r * 1.03, r * 1.2)
        d('403e30', x, y, r)
        d('59663c', x, y - r * .18, r * .89)
        d('94984e', x, y - r * .38, r * .62)
        d('c1b27b', x, y - r * .69, r * .24)
      }
      f('747a40', 'M24 3Q28 -1 32 3.4L28 4L31.9 5.4Q29 7 24 5Z')
      f('b9a876', 'M24 3Q28 -.8 32 3.4L30 3L27 2Z')
      f('d3bc86', 'M27 4L32 5.3Q29 6.4 27 5Z')
      f('281e16', 'M27 3.5L32 3.3L29 4L31 5Z')
      for (let i = 0; i < 280; i++) {
        const t = rand(), { x, y } = curve.at(t * len), r = .22 + 1.4 * Math.pow(t, .68)
        d(i % 4 ? '4f492c' : 'd4bd83', x, y + (rand() * 2 - 1) * r, .08 + rand() * .23, .1 + rand() * .18)
      }
      d('211e18', 29, 2.42, .42, .33)
      d('2a251d', 31.4, 2.93, .18)
    }
    if (k === 'fish') {
      // Left-facing mantle, constant eye on right. Arms arch back into the trailing loop.
      // Draw the gathered arms independently of the mantle.
      if (phase === 2) {
        f('c19c76', 'M6 1C14 -1 14 9 6 7', .75)
        f('875e49', 'M7 2L11 3L9 4L11 5L7 6Z')
        c.translate(2.5, 0)
      } else {
        c.translate(phase, 0)
        c.save()
        c.transform(1, breath * .033, 0, 1, -phase * 3, -breath * .25)
        f('875e49', 'M6 4Q12 ' + [1, -1, -2][phase] + ' 15 3Q16 6 12 6Q9 6 6 4', .48)
        f('c19c76', 'M6 4Q13 ' + [1, -1, -2][phase] + ' 15 3Q16 6 12 6Q9 6 6 4', .21)
        f('806552', 'M7 3L13 2L11 3L14 4L9 4L12 5L7 5Z')
        c.restore()
      }
      f('aa9675', 'M0 4Q2 -2 6 1L9 4Q3 12 0 4')
      f('efe2b8', 'M0 4Q3 -1 7 2L4 1L1 4L3 6L5 6.7L4 7Z')
      f('53463d', 'M0 4Q3 0 8 2L10 3L9 5Q3 8 0 4')
      f('80654a', 'M0 4Q3 0 8 2L10 3L7 4Z')
      f('c9b087', 'M1 4L3 4.6L5 4L8 4L9 5L6 5.4L3 5Z')
      for (let i = 0; i < 8; i++)f('e4cfad', 'M' + (1.5 + i * .75) + ' ' + (3.1 - Math.sin(.43 * i) * 1.33) + 'q-.25 .56 .53 ' + (.91 + i % 3 * .32), .28)
      d('ccae82', 8.6, 3.24, .98, .77); d('2a2721', 8.7, 3.26, .78, .29)
    }
    if (k === 'octopus') {
      // The octopus is fixed in place. Trace the active pose, including
      // diagonal connections at the ends of the arms. Only the light on
      // the suckers changes between Spectrum updates.
      const rise = [0, 1, 2, 4, 5][phase]
      const ink = new Set(outline)
      const limbs = new Path2D()
      for (const n of outline) {
        const x = n % 320 + .5, y = Math.floor(n / 320) + .5
        for (const delta of [1, 319, 320, 321]) {
          if (!ink.has(n + delta)) continue
          limbs.moveTo(x, y)
          limbs.lineTo((n + delta) % 320 + .5, Math.floor((n + delta) / 320) + .5)
        }
      }
      c.strokeStyle = '#' + wine
      c.lineWidth = 1.38
      c.stroke(limbs)
      c.strokeStyle = '#' + rust
      c.lineWidth = .96
      c.stroke(limbs)
      c.save()
      c.translate(-.18, -.24)
      c.strokeStyle = '#c77a54'
      c.lineWidth = .34
      c.stroke(limbs)
      c.restore()
      for (const n of outline) {
        const x = n % 320, y = Math.floor(n / 320)
        if (!ink.has(n + 320) && (x + y) % 3 === 0)
          d(peach, x + .5, y + .72, .25 + breath * .08 * (x % 2 ? 1 : -1), .23)
      }
      c.translate(0, -rise)
      f(wine, 'M1 17Q5 7 12 17L19 18L24 22L18 25L13 23Q8 30 2 23Z')
      f(rust, 'M0 19Q4 6 12 17Q17 15 21 21L15 23L11 22Q4 27 0 19')
      f('b77554', 'M1 18Q5 7 12 18L15 17L12 21Q5 17 1 20')
      f(peach, 'M2 17Q5 10 10 16L6 14.5Z')
      for (let i = 0; i < 25; i++)d(i % 3 ? wine : peach, 6 + Math.sin(i * 2.4) * 3.8, 18.6 + Math.cos(i * 3.7) * 2.8, .25 + i % 4 * .11, .35)
      d(wine, 15, 18.6, 2.4, 2.1); d(peach, 15, 18, 1.7, 1.25); d(dark, 15.3, 18, 1.36, .53); d(white, 14.6, 17.7, .35)
    }

    if (k === 'needle') {
      c.save()
      c.translate(6, 4)
      c.rotate([0, -.45, 0, .4][phase] + breath * .08)
      c.translate(-6, -4)
      f('38718a', 'M6 4L2 1L3 4L2 7L7 5')
      c.restore()
      f('38718a', 'M9 4V1L14 3L9 6M15 3L20 0V4L18 7Z')
      f('72b6bb', 'M3 2L6 4L3 6L4 4M10 2L13 3L10 4M17 3L19 1V3Z')
      f('247389', 'M4 4L12 2.5L22 2Q26 2 27 3L32 3.8L25 4L29 6L23 5L5 5Z')
      f('a4cace', 'M4 4L17 3.4L25 3.6L32 3.8L26 4L29 6L23 5L6 5Z')
      f('d2f0e8', 'M5 4L24 3L24 3.7L14 4Z M23 4L26 4L29 5.5Z')
      f('579aa3', 'M18 4L21 3.5L17 5Z')
      d('89b6b2', 25, 3, .72); d(dark, 25, 3, .43)
    }
    if (k === 'squid') {
      if (phase === 1 || phase === 2) {
        for (const [x, y] of points) if (x >= 10) strand(x, y, 'af8880', 'd4b09d')
        c.translate(-2, .6)
      } else {
        c.save()
        c.transform(1, breath * .04, 0, 1, 0, -breath * .52)
        for (const [i, path] of ['Q14 0 18 0T23 4', 'Q17 6 23 1', 'Q17 8 21 6T22 6', 'Q18 3 22 4', 'Q16 10 19 6'].entries()) f(i % 2 ? 'd4b09d' : 'af8880', 'M13 4' + path, .65)
        c.restore()
      }
      const squeeze = [1, .86, .78, .95][phase]
      c.transform(1, 0, 0, squeeze, 0, 3.5 * (1 - squeeze))
      f('805661', 'M3 4Q6 -1 10 2L14 3L14 5L8 6Q6 6 3 4')
      f('ba8972', 'M3 4Q6 0 10 3L12 4L8 5Z')
      f('806052', 'M3 4Q8 1 13 3L14 4L9 5Z')
      f('dbb79c', 'M4 4L12 3L10 4.7L7 4.7Z')
      for (let i = 0; i < 7; i++)d('efd6c3', 6 + i, 2.6 + i % 3 * .3, .19)
      d('bdab96', 13.3, 3.5, 1.1, 1); d('33282a', 13.5, 3.6, .7, .58)
    }
    if (k === 'ray') {
      const p = ['M2 2Q6 8 10 4T19 3L22 4', 'M1 4Q6 1 10 4T18 4L21 3', 'M1 5Q5 6 9 4T17 4L21 5'][phase]
      const rise=[4,3,5][phase]
      c.save()
      c.translate(21,rise)
      c.transform(1,Math.sin(breath*Math.PI/6)*.016,0,1,0,0)
      c.translate(-21,-rise)
      f('273e33',p,1.95)
      c.translate(0,.32);f('d2c78a',p,1.1)
      c.translate(0,-.54);f('677d45',p,1.25)
      f('bfac51',p,.34)
      // The pulse is a stroke along the spine. Its highlight never
      // leaves the skin, including on the vertical and mirrored banks.
      const pulse=22-2.5*breath
      const light=c.createLinearGradient(pulse-6,0,pulse+7,0)
      light.addColorStop(0,'#46ddf000')
      light.addColorStop(.35,'#52e9ff')
      light.addColorStop(.5,'#efffff')
      light.addColorStop(.72,'#6adce9b0')
      light.addColorStop(1,'#55e5f400')
      c.strokeStyle=light
      c.lineWidth=.9
      c.stroke(new Path2D(p))
      c.restore()
      c.translate(21,rise)
      f('374e32','M-3 -.8Q1 -2.2 2.4 -.15Q2.3 1.6 -2 1Z')
      f('92a15a','M-3 -.7Q.4 -2 2.3 -.2L-1 .2Z')
      f('e0d195','M-2 .65L2.15 .22Q1 1.7 -2 1Z')
      d('192d25',.46,-.42,.56);d('ffdf77',.52,-.49,.29)
    }
    if (k === 'shoal') {
      for (const [x, y, w, h] of [[2, 1, 7, 3], [8, 5, 4, 1], [10, 8, 6, 3], [18, 8, 5, 1.4], [0, 10, 2, 1], [3, 11, 9, 4], [19, 12, 3, 1], [15, 15, 9, 5], [8, 16, 3, 2], [6, 19, 5, 1.5], [2, 21, 6, 3], [13, 22, 2, 1]]) {
        // The shoal reverses individual fish in place.
        const beat = (phase + x + y) % 3
        c.save(); c.translate(x, y + [0, .5, -.25][beat]); c.scale(w / 8, h / 3)
        if (left) { c.translate(8, 0); c.scale(-1, 1) }
        c.save()
        c.translate(5.5, 1.5)
        c.rotate([-.36, .04, .36][beat] + breath * .1)
        f('99b6b5', 'M0 0L2.5 -1.5L1.6 0L2.5 1.5Z')
        c.restore()
        f('51869a', 'M0 1.5Q2 -1 6 1V2Q2 4 0 1.5')
        f('99b6b5', 'M0 1.5L6 1V2Q2 3 0 1.5')
        f('e3e9df', 'M0 1.5L6 1.3L3 2.2L1 2Z')
        d(dark, 1.25, 1.22, .37)
        c.restore()
      }
    }
    if (k === 'jelly') {
      c.save()
      c.transform(1, 0, breath * .018, 1, -.054 * breath, 0)
      const trailing = [
        'M1.5 3Q1.5 6 .5 8Q.4 10 1.5 11.5M3.5 3Q4 7 2.5 8Q4.5 10 4.5 13L5.5 15.5M5.5 3Q5 7 5.5 10M7.5 3Q8 8 6.5 10',
        'M.7 3Q0 8 1.5 11.5M2.5 3Q4 6 2.5 8L3.5 11M5.5 3Q6 10 4.5 13V16M7.5 3Q8 9 6.5 11',
        'M1.5 3Q0 7 .5 12M3.5 3Q4 7 1.5 10M5.5 3Q5 12 3.5 16M7.5 3Q8 8 6.5 11'
      ][phase]
      f('76a9bd', trailing, .68)
      f('c0e0df', trailing, .26)
      c.restore()
      const width = [1, .88, .95][phase], height = [1, 1.27, 1.12][phase]
      c.transform(width, 0, 0, height, 4 * (1 - width), 0)
      f('6795aa', 'M0 3Q4 -3 8 3Q4 4 0 3')
      f('a1c8d7', 'M0 3Q4 -3 8 3Q5 1 0 3')
      f('dce8ea', 'M0 3Q4 -3 8 3', .32)
      for (let i = 0; i < 4; i++)d('dbdddb', 1 + i * 1.85, 2.55 + breath * .25, .52, .32)
    }
  }
  const out = canvas.getContext('2d',{willReadFrequently:true})!
  out.drawImage(hi, 0, 0, canvas.width, canvas.height)
  const img = out.getImageData(0, 0, canvas.width, canvas.height)
  // Allow a one-pixel rim for the softer contours. Never use the
  // surviving fraction of a split frame as a stencil.
  // Round diagonal arm joints by one enhanced pixel. At 3x every
  // Spectrum pixel centre, including gaps, retains its original state.
  const rim = k === 'octopus' ? 0 : 1
  const near = new Set<number>()
  for (const n of outline) for (let y = -rim; y <= rim; y++)for (let x = -rim; x <= rim; x++)near.add(n + y * 320 + x)
  if (k === 'shark' && turning && phase === 2) {
    // The frontal mouth is negative space on tape. Keep the painted
    // jaw and throat inside the face instead of punching through them.
    const centre = w === 56 ? 44 : 38
    for (let y = Math.floor(h * .5); y < h * .8; y++) {
      for (let x = centre - 6; x < centre + 6; x++) near.add(y * 320 + (left ? w - 1 - x : x))
    }
  }
  const broadside = k === 'shark' && w === 56 && !turning
  if (broadside) {
    // All four tail beats share one painted trunk. The fourth source
    // pose cuts into the back by nearly two pixels. Keep its stencil
    // around the moving extremities but let the flank follow the curve.
    for (let y = 4; y < 18; y++) for (let x = 9; x < 39; x++)
      near.add(y * 320 + (left ? w - 1 - x : x))
  }
  for (let y = 0; y < canvas.height; y++)for (let x = 0; x < canvas.width; x++) {
    const i = 4 * (y * canvas.width + x) + 3
    const n = Math.floor(y / scale) * 320 + Math.floor(x / scale)
    if (!near.has(n) && !(k === 'octopus' && scale === 3 &&
      (near.has(n + x % 3 - 1) || near.has(n + (y % 3 - 1) * 320)))) img.data[i] = 0
    else if (scale === 3 && !broadside) img.data[i] = img.data[i] >= 100 ? 255 : 0
  }
  out.putImageData(img, 0, 0)
  return canvas
}

// A small, opaque colour map for the water haze. Downsample once per
// pose, then let bilinear sampling diffuse the remaining broad shapes.
// The original tile supplies the exact outline at middle and close range.
function distantColours(tile:CanvasImageSource,w:number,h:number){
  const canvas=document.createElement('canvas')
  canvas.width=w/2
  canvas.height=h/2
  const c=canvas.getContext('2d')!
  const ambient=c.createLinearGradient(0,0,0,canvas.height)
  ambient.addColorStop(0,'#494978')
  ambient.addColorStop(1,'#23203f')
  c.fillStyle=ambient
  c.fillRect(0,0,canvas.width,canvas.height)
  c.imageSmoothingQuality='high'
  c.globalAlpha=.55
  c.drawImage(tile,0,0,canvas.width,canvas.height)
  return canvas
}

// Cache the diffuse outline at twice Spectrum resolution, independent of
// output scale. Leave three source pixels around it for the soft edge.
const margin=3
function distantPose(tile:CanvasImageSource,{w,h,kind}:Animal){
  const thin=Math.min(w,h)<=8||kind==='octopus'||kind==='shoal'||kind==='jelly'
  const canvas=document.createElement('canvas')
  canvas.width=(w+2*margin)*2
  canvas.height=(h+2*margin)*2
  const c=canvas.getContext('2d')!
  c.filter=thin?'blur(1.05px)':'blur(1.85px)'
  c.drawImage(tile,margin*2,margin*2,w*2,h*2)
  c.filter='none'
  c.globalCompositeOperation='source-atop'
  c.fillStyle='#37386178'
  c.fillRect(0,0,canvas.width,canvas.height)
  c.fillStyle='#141329bf'
  c.fillRect(0,0,canvas.width,canvas.height)
  return canvas
}

function separation(a:Animal,x:number,y:number){
  return Math.hypot(Math.max(a.x-x,x-a.x-a.w,0),Math.max(a.y-y,y-a.y-a.h,0))
}

// A second, smaller image for long diagonals. It is only needed when
// the creature is beyond the normal diffusion range.
function remotePose(soft:CanvasImageSource,{w,h}:Animal){
  const canvas=document.createElement('canvas')
  canvas.width=w+2*margin
  canvas.height=h+2*margin
  const c=canvas.getContext('2d')!
  c.filter='blur(1.1px)'
  c.drawImage(soft,0,0,canvas.width,canvas.height)
  return canvas
}

function falloff(distance:number,start:number,end:number){
  const t=Math.max(0,Math.min(1,(distance-start)/(end-start)))
  return t*t*(3-2*t)
}

export function marinePainter(ctx: CanvasRenderingContext2D, scale: number, cache:ReturnType<typeof spriteBank>) {
  const jaws=jawMotion()
  const mask=document.createElement('canvas').getContext('2d')!
  const pad=margin*scale
  return (animals: Animal[], tick: number, pose?: Match, light?:DiveLight, lights:LocalLight[]=[]) => {
    const openings=jaws(animals,tick,pose)
    if (!animals.length) return
    // One world-space gradient per frame. Tint only the opaque parts of
    // each cached pose, so even overlapping silhouettes keep their edges.
    let shade:CanvasGradient|undefined
    if(light){
      const {x,y,lit}=light
      shade=mask.createRadialGradient(x,y,9,x,y,105)
      for(const [stop,alpha] of [[0,0],[.17,.075],[.4,.44],[.68,.69],[1,.74]]){
        shade.addColorStop(stop,`rgba(25,24,50,${lit*alpha+(1-lit)*.74})`)
      }
    }
    ctx.save()
    ctx.beginPath()
    ctx.rect(32 * scale, 24 * scale, 192 * scale, 192 * scale)
    ctx.clip()
    // Recognition confidence changes on every overlap. Keep the larger
    // species behind smaller swimmers throughout the crossing.
    const ordered = [...animals].sort((a,b) => b.w*b.h-a.w*a.h || a.kind.localeCompare(b.kind) || a.y-b.y)
    for (const a of ordered) {
      const { x, y, kind, turning } = a
      const jaw = openings.get(a)??0
      const breath = turning || kind === 'eel' || jaw ? 0 : kind==='ray' ?
        Math.floor(tick/4)%12 : [0, 1, 0, -1][Math.floor(tick / 9) % 4]
      const key=marineKey(a,breath,jaw)
      const tile=cache.get(key,()=>marineTile(a,scale,breath,jaw))
      if(light&&shade){
        const w=a.w*scale,h=a.h*scale
        const width=w+2*pad,height=h+2*pad,left=x*scale-pad,top=y*scale-pad
        // Judge clarity once for the whole animal. Resolve the outline
        // first, then markings. Only brightness varies across its body.
        const distance=separation(a,light.x,light.y)
        const {lit}=light
        let amount=1-lit*(1-falloff(distance,43,94))
        for(const l of lights){
          amount*=1-l.power*Math.max(0,1-separation(a,l.x,l.y)/l.r)
        }
        const soft=amount>0?cache.get('soft/'+key,()=>distantPose(tile,a)):undefined
        const remote=lit*falloff(distance,105,195)*amount
        const faint=soft&&remote>0?cache.get('remote/'+key,()=>remotePose(soft,a)):undefined
        if(soft&&amount===1){
          ctx.globalAlpha=1-remote
          ctx.drawImage(soft,left,top,width,height)
          if(faint){
            ctx.globalAlpha=.3*remote
            ctx.drawImage(faint,left,top,width,height)
          }
          ctx.globalAlpha=1
          continue
        }
        if(mask.canvas.width<width)mask.canvas.width=width
        if(mask.canvas.height<height)mask.canvas.height=height
        mask.setTransform(scale,0,0,scale,-left,-top)
        const veil=.94*(1-lit*(1-falloff(distance,25,77)))
        mask.fillStyle=`rgba(0,0,0,${veil})`
        mask.globalCompositeOperation='copy'
        mask.fillRect(x,y,a.w,a.h)
        // Remove haze inside nearby pools before clipping to the pose.
        // The matching coloured glow is painted over the scene later.
        for(const {x:u,y:v,r,power} of lights){
          if(u+r<=x||u-r>=x+a.w||v+r<=y||v-r>=y+a.h)continue
          const pool=mask.createRadialGradient(u,v,r*.22,u,v,r)
          pool.addColorStop(0,`rgba(0,0,0,${power})`)
          pool.addColorStop(1,'transparent')
          mask.save()
          mask.globalCompositeOperation='destination-out'
          mask.fillStyle=pool
          mask.fillRect(x,y,a.w,a.h)
          mask.restore()
        }
        mask.resetTransform()
        if(veil>0){
          const colours=cache.get('haze/'+key,()=>distantColours(tile,a.w,a.h))
          mask.globalCompositeOperation='source-atop'
          mask.drawImage(colours,pad,pad,w,h)
        }
        mask.globalCompositeOperation='destination-atop'
        mask.drawImage(tile,pad,pad)
        mask.globalCompositeOperation='source-atop'
        mask.setTransform(scale,0,0,scale,-left,-top)
        mask.fillStyle=shade
        mask.fillRect(x,y,a.w,a.h)
        mask.resetTransform()
        if(soft){
          // Blend premultiplied colours without doubling edge opacity.
          mask.globalCompositeOperation='destination-out'
          mask.globalAlpha=amount
          mask.fillStyle='#000'
          mask.fillRect(0,0,width,height)
          mask.globalCompositeOperation='lighter'
          mask.globalAlpha=amount*(1-remote)
          mask.drawImage(soft,0,0,width,height)
          if(faint){
            mask.globalAlpha=.3*amount*remote
            mask.drawImage(faint,0,0,width,height)
          }
          mask.globalAlpha=1
        }
        ctx.drawImage(mask.canvas,0,0,width,height,left,top,width,height)
      }else ctx.drawImage(tile, x * scale, y * scale)
    }
    ctx.restore()
  }
}
