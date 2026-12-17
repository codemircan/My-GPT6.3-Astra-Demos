import test from 'node:test'
import assert from 'node:assert/strict'
import {stickValue,Input} from './src/input.js'

test('joystick has a neutral zone and progressive left/right steering',()=>{
  assert.equal(stickValue(.06,.8).turn,0)
  assert.equal(stickValue(-1,0).turn,1)
  assert.equal(stickValue(1,0).turn,-1)
  const left=stickValue(-.55,.2)
  assert.ok(left.turn>0&&left.turn<1)
  assert.equal(left.turn,-stickValue(.55,.2).turn)
  const out=stickValue(-4,3)
  assert.equal(out.turn,1)
  assert.equal(Math.hypot(out.x,out.y),1)
})

test('pedals release independently of steering and keyboard input',()=>{
  const input=Object.create(Input.prototype)
  const control={classList:{remove(){}},style:{removeProperty(){}}}
  input.keys=new Set(['Space'])
  input.stick={control,id:1}
  input.turn=.7
  input.pedals=new Map([[2,{...control,dataset:{key:'KeyW'}}],[3,{...control,dataset:{key:'TouchNitro'}}]])
  input.release(2)
  assert.deepEqual(input.read(),{gas:true,brake:false,turn:.7,hand:true,boost:true})
  input.release(1)
  assert.equal(input.read().turn,0)
  assert.equal(input.read().boost,true)
  input.clearTouch()
  assert.deepEqual(input.read(),{gas:false,brake:false,turn:0,hand:true,boost:false})
  input.clear()
  assert.equal(input.read().hand,false)
})
