import test from 'node:test'
import assert from 'node:assert/strict'
import {configuration,signals,label,pressed} from '../../src/controls/gamepad.ts'

const standard={id:'8BitDo Ultimate',standard:true,buttons:17,axes:4,index:0}
test('layout labels stay independent of the assigned physical positions',()=>{
  const guide={b0:'X',b1:'M',up:'1'}
  for(const [id,name] of [['Xbox','A'],['Nintendo','B'],['DualSense','×'],[standard.id,'South']]){
    const {layout,map}=configuration({...standard,id},guide)
    assert.equal(label('b0',layout),name)
    assert.deepEqual(map,{...guide,b9:'Pause'})
  }
  const config=configuration(standard,guide,{layout:'Xbox',preset:'Custom',custom:{b0:'M'}})
  assert.equal(label('b0',config.layout),'A')
  assert.deepEqual(config.map,{b0:'M'})
})
test('short raw pads get numbered buttons and only available inputs',()=>{
  const raw={...standard,standard:false,buttons:2,axes:2}
  const {map,layout,available}=configuration(raw,{left:'Z',right:'X',b0:'Space',b1:'Ctrl',b2:'1'})
  assert.deepEqual(available,['left','right','up','down','b0','b1'])
  assert.deepEqual(map,{left:'Z',right:'X',b0:'Space',b1:'Ctrl'})
  assert.equal(label('b0',layout),'Button 1')
  assert.deepEqual(configuration({...raw,axes:0}).available,['b0','b1'])
})
test('Kempston diagonals and fire, D-pad overlap and stick hysteresis',()=>{
  const {map,preset}=configuration(standard)
  assert.equal(preset,'Kempston')
  const buttons=Array.from({length:17},()=>({pressed:false,value:0}))
  buttons[0].pressed=buttons[12].pressed=true
  const pad={buttons,axes:[1,-1],mapping:'standard'}
  const active=pressed(pad,[])
  assert.equal(active.length,3)
  assert.equal(signals(active.map(k=>map[k])).stick,25)
  buttons[12].pressed=false
  pad.axes=[0.4,0]
  assert.deepEqual(pressed(pad,active),['b0','right'])
  assert.deepEqual(pressed(pad,[]),['b0'])
  assert.deepEqual([...signals(['Space','Ctrl','1','O','P']).rows],[0,0,0,1,0,3,0,3])
})
