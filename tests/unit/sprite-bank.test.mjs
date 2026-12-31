import assert from 'node:assert/strict'
import test from 'node:test'
import {spriteBank} from '../../src/enhancements/sprite-bank.ts'

test('first completed tile wins, disposal releases unused transfers and stops preparation',t=>{
  const original=globalThis.OffscreenCanvas
  t.after(()=>{if(original)globalThis.OffscreenCanvas=original;else delete globalThis.OffscreenCanvas})
  globalThis.OffscreenCanvas=class {}
  const bank=spriteBank()
  let stops=0,requests=0,closed=[]
  const worker={terminate(){stops++},postMessage(){requests++}}
  const deliver=key=>worker.onmessage({data:{key,bitmap:{close(){closed.push(key)}}}})
  bank.prepare(()=>worker,[])
  bank.prepare(()=>worker,[])
  assert.equal(requests,1)
  const fallback={}
  assert.equal(bank.get('first',()=>fallback),fallback)
  deliver('first')
  deliver('ready')
  assert.equal(bank.get('first',assert.fail),fallback)
  assert.ok(bank.get('ready',assert.fail))
  assert.deepEqual(closed,['first'])
  bank.dispose()
  deliver('late')
  bank.dispose()
  assert.deepEqual(closed,['first','ready','late'])
  assert.equal(stops,1)
})

test('synchronous drawing survives unavailable background preparation',()=>{
  const bank=spriteBank()
  bank.prepare(()=>{throw Error('unavailable')},[])
  const tile={}
  assert.equal(bank.get('pose',()=>tile),tile)
  assert.equal(bank.get('pose',assert.fail),tile)
  bank.dispose()
})
