import test from 'node:test'
import assert from 'node:assert/strict'
import {growth,diveLight,stoneOffset} from '../../src/enhancements/scuba-dive/scuba-reef.ts'

test('stone markings follow the world through horizontal wrap, descent and ascent',()=>{
  const grain=(cell,x)=>(x-stoneOffset(cell)+256)%256
  for(const cell of [0,1,3,21,31])for(const delta of [-1,1]){
    const next=(cell+delta+32)%32
    for(let x=64;x<128;x++)assert.equal(grain(cell,x),grain(next,x-delta*64))
  }
})

test('light follows the diver through the octopus passage and back without a gauge jump',()=>{
  const light=diveLight()
  const swim=y=>({slot:32,y:y-8,h:16})
  let tick=0,prior=light(1,2,swim(176),tick++)
  assert.equal(prior,3)
  assert.equal(light(1,3,swim(112),tick++),prior)
  assert.equal(light(2,3,swim(112),tick++),prior)
  for(const direction of [1,-1]){
    for(let i=1;i<=200;i++){
      const row=direction===1?3:4
      const next=light(2,row,i===80?undefined:swim(112+direction*64*i/200),tick++)
      assert.ok(Math.abs(next-prior)<=.01251)
      prior=next
    }
    assert.ok(Math.abs(prior-(direction===1?4:3))<.1)
  }
  assert.equal(light(0,0,undefined,tick++),0)
  assert.equal(light(1,1,undefined,tick++),1)
})

test('Scuba growth stays on the same ledge across camera steps and world wrap',()=>{
  const bed=y=>new Uint8Array(192*192).fill(1,y*192)
  const roots=growth(bed(153),31,2).filter(a=>a.x>=64)
  assert.ok(roots.length>=2)
  const shifted=growth(bed(89),0,3).filter(a=>a.x<128)
  assert.deepEqual(shifted,roots.map(({x,y,...rest})=>({x:x-64,y:y-64,...rest})))
  const total=row=>Array.from({length:32},(_,col)=>growth(bed(89),col,row).length).reduce((a,b)=>a+b)
  assert.ok(total(18)<total(10)&&total(10)<total(1))
  assert.deepEqual(growth(new Uint8Array(192*192),0,0),[])
  const cave=bed(89)
  cave.fill(1,0,80*192)
  assert.deepEqual(growth(cave,0,3),[])
})
