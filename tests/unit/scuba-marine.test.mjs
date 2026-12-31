import test from 'node:test'
import assert from 'node:assert/strict'

import {boatOrigin,cameraRedraw,tracker} from '../../src/enhancements/scuba-dive/scuba-tracker.ts'
import {jawMotion} from '../../src/enhancements/scuba-dive/scuba-marine-art.ts'

test('camera waits only through a bounded redraw after visible swimming',()=>{
  const wait=cameraRedraw()
  assert.equal(wait(133,0,false),false)
  assert.equal(wait(129,1,true),false)
  for(let i=2;i<=11;i++)assert.ok(wait(133,i,i<5))
  assert.ok(wait(129,12,false))
  assert.equal(wait(129,13,true),false)
  assert.ok(wait(133,14,false))
  assert.equal(wait(168,15,false),false)
  assert.equal(wait(133,16,false),false)
  wait(129,17,true)
  assert.ok(wait(133,29,false))
  assert.equal(wait(133,30,false),false)
  assert.equal(wait(undefined,31,false),false)
  // During a tentacle crossing the compositor can recover the diver
  // after the primary tracker. The complete panel still permits a hold.
  assert.equal(wait(129,32,false,true),false)
  assert.ok(wait(133,33,false,true))
  assert.equal(wait(129,34,true,true),false)
  assert.equal(wait(1,35,true),false)
  assert.ok(wait(5,36,false))
  assert.ok(wait(1,37,false))
  assert.equal(wait(1,38,true),false)
})

test('each shark opens gradually, holds through a close pass and releases independently',()=>{
  const motion=jawMotion()
  const diver={slot:4,x:140,y:100,w:1,h:1,rows:[1]}
  const first={kind:'shark',x:83,y:87,x0:0,x1:55,w:56,h:24,left:false}
  const second={...first,y:166}
  const cycle=[]
  for(let tick=0;tick<115;tick++){
    const a={...first,phase:tick%4,x:first.x+Math.floor(tick/10)}
    const jaws=motion(tick%2?[a,second]:[second,a],tick,tick<40?diver:undefined)
    assert.equal(jaws.get(second),0)
    cycle.push(jaws.get(a))
  }
  assert.equal(cycle[0],0)
  assert.equal(cycle[17],1)
  const opening=[...new Set(cycle.slice(0,36))]
  assert.equal(opening.length,8)
  assert.ok(opening[1]>0&&opening[1]<.05)
  const closing=[...new Set(cycle.slice(60).map(Math.abs))]
  assert.deepEqual(closing,opening.slice().reverse())
  assert.deepEqual(closing,[...closing].sort((a,b)=>b-a))
  assert.ok(closing.at(-2)<.05)
  assert.ok(cycle.slice(61).some(step=>step<0))
  assert.ok(cycle.slice(35,61).every(v=>v===2))
  assert.equal(cycle.at(-1),0)
  for(let tick=115;tick<155;tick++)motion([first],tick,diver)
  motion([],155)
  assert.equal(motion([first],156,diver).get(first),0)
})
test('a moving boat can cross the raster between the mast and cabin',()=>{
  for(const cut of [75*320,76*320+100]){
    const ink=(x,y)=>{
      const u=x-(320*y+x<cut?87:88)
      return u===6&&y>=73&&y<=77||u===21&&y===76||y===78&&u>=20&&u<=33?0x2030c0:0
    }
    assert.equal(boatOrigin(ink),88)
    assert.equal(boatOrigin((x,y)=>y===78?0:ink(x,y)),undefined)
  }
})
