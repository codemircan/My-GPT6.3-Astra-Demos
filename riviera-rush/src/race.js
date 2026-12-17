import {Driver} from './driver.js'
import {createWorld,dt} from './physics.js'
import {pilot} from './ai.js'
import {count} from './track.js'
export class Race{
  constructor(track,car){
    this.track=track;this.world=createWorld(track)
    this.drivers=['Mila','Cruz','Nico','Skye','Kai','Luca','Zara','You'].map((name,i)=>new Driver(this.world,track,i,i===7?car:(i+1)%4,name))
    this.player=this.drivers.at(-1)
    this.elapsed=0;this.countdown=3;this.order=[...this.drivers];this.flash=0
  }
  get lap(){return Math.min(this.track.route.laps,Math.floor(this.player.check/count)+1)}
  step(input){
    if(this.player.time)return
    if(this.countdown>0){this.countdown=Math.max(0,this.countdown-dt);return}
    this.elapsed+=dt
    this.flash=Math.max(0,this.flash-dt)
    for(const r of this.drivers)r.drive(r===this.player?input:pilot(r,this.drivers,this.elapsed))
    this.world.step()
    for(const r of this.drivers){
      r.update()
      if(!r.time&&r.d>=this.track.length*(r.check+1)/count){
        r.check++
        if(r===this.player)this.flash=.95
        if(r.check===this.track.route.laps*count)r.time=this.elapsed
      }
    }
    this.order.sort((a,b)=>a.time&&b.time?a.time-b.time:a.time?-1:b.time?1:b.d-a.d)
  }
  dispose(){this.world.free()}
}

