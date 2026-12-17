import test from 'node:test'
import assert from 'node:assert/strict'
import {init,createWorld,dt} from './src/physics.js'
import {Track,count,routes} from './src/track.js'
import {Race} from './src/race.js'
import {Driver} from './src/driver.js'
import {pilot} from './src/ai.js'
import {V} from './src/utils.js'
await init()

for(const [index,route] of routes.entries()){
  test(route.name+' passes all gates in order with a full grid',()=>{
    const track=new Track(index),race=new Race(track,index)
    try{
      const p=race.player
      for(let i=0;i<120;i++)race.step({turn:0,gas:true})
      assert.equal(p.speed,0)
      let gates=0
      for(let i=0;i<11500 && !p.time;i++){
        race.step(pilot(p,race.drivers,race.elapsed))
        if(p.check!==gates){
          assert.equal(p.check,++gates)
          assert.ok(p.d>=gates*track.length/count-.01)
        }
        assert.equal(race.order.length,8)
        assert.ok(Math.abs(p.road.side)<track.route.width)
      }
      assert.ok(p.time>0)
      assert.equal(race.lap,route.laps)
      assert.equal(p.check,route.laps*count)
      assert.ok(race.drivers.every(r=>r.d>track.length*route.laps*.72))
    }finally{race.dispose()}
  })
}
test('engine, nitro, drift, braking, reverse, reset and landing',()=>{
  const t=new Track(0),world=createWorld(t),p=new Driver(world,t,0,0,'Test')
  const drive=(inputs,n)=>{
    for(let i=0;i<n;i++){
      p.drive({turn:0,...inputs});world.step();p.update()
    }
  }
  try{
    drive({gas:true},80)
    const base=p.speed
    assert.ok(base>11)
    drive({gas:true,boost:true},30)
    assert.ok(p.speed>base+11 && p.nitro<90)
    drive({hand:true,turn:1},13)
    assert.ok(p.drift && Math.abs(p.lateral)>1)
    drive({brake:true},120)
    assert.ok(p.speed<0)
    p.reset();assert.equal(p.speed,0)
    p.body.setLinvel(V(0,8,0),true)
    drive({},16);assert.ok(!p.grounded)
    drive({},80);assert.ok(p.grounded)
    assert.ok(Math.abs(p.pos.y-p.road.p.y-.68)<.05)
  }finally{world.free()}
})
test('vehicle contact transfers momentum and rails contain a side impact',()=>{
  const t=new Track(0),world=createWorld(t),a=new Driver(world,t,0,0,'A'),b=new Driver(world,t,1,2,'B')
  try{
    a.reset(0);b.reset(0);b.body.setLinvel(V(0,0,26),true)
    for(let i=0;i<17;i++)world.step()
    assert.ok(a.body.linvel().z>5)
    b.reset(5)
    b.body.setLinvel(V(33,0,0),true)
    for(let i=0;i<15;i++)world.step()
    assert.ok(b.body.linvel().x<4)
    assert.ok(t.locate(b.body.translation(),b.d).side<9)
  }finally{world.free()}
})

