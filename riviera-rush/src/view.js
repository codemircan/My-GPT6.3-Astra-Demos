
import {V,damp,dispose} from './utils.js'
import {carModel} from './car.js'
import {buildCourse} from './course.js'
import {wrapAngle} from './track.js'
import {FollowCamera} from './camera.js'
import {Effects} from './effects.js'

const colors=['#e72b95','#22b769','#ff6e0a','#5939bd','#0ab4ed','#f4c319','#2c50eb']
export class RaceView{
  constructor(race,display,options){
    this.race=race;this.display=display
    Object.assign(this,buildCourse(race.track,display.env))
    this.effects=new Effects(this.scene)
    this.camera=new FollowCamera()
    this.blocks=[]
    this.scene.traverse(obj=>{
      if(!obj.isInstancedMesh)return
      obj.computeBoundingSphere()
      const sphere=obj.boundingSphere
      if(sphere.radius<200)this.blocks.push(obj)
    })
    this.models=race.drivers.map((car,i)=>{
      const model=carModel(car.id,car===race.player?options:{color:colors[i],stripes:i%3!==0},car===race.player)
      this.scene.add(model)
      return model
    })
  }
  draw(alpha,dt,settings){
    const {player,drivers}=this.race,renderer=this.display.renderer
    drivers.forEach((car,i)=>{
      const o=this.models[i],{shell,wheels,red,shadow}=o.userData
      o.visible=player.pos.distanceToSquared(car.pos)<260**2
      if(!o.visible)return
      o.position.lerpVectors(car.prev,car.pos,alpha)
      o.position.y=Math.max(o.position.y-.68,car.road.p.y+.003)
      const yaw=car.lastYaw+wrapAngle(car.yaw-car.lastYaw)*alpha
      const pitch=-Math.atan(car.road.slope*Math.cos(yaw-car.road.yaw))
      o.rotation.set(pitch,yaw,0,'YXZ')
      shell.rotation.z=damp(shell.rotation.z,car.steer*car.speed*.00096,11,dt)
      shell.rotation.x=damp(shell.rotation.x,-(car.acc||0)*.00135,8,dt)
      shell.position.y=damp(shell.position.y,Math.min(0,car.pos.y-car.road.p.y-.68)*.55,16,dt)
      shadow.visible=car.grounded
      red.emissiveIntensity=car.braking?4.8:.86
      for(const lamp of o.userData.lamps)lamp.material.opacity=car.braking?.94:.49
      for(const w of wheels){
        w.rotation.order='YXZ';w.rotation.x+=car.speed*dt*2.5
        if(w.position.z>0)w.rotation.y=car.steer*.33
      }
    })
    const own=this.models.at(-1)
    this.effects.update(player,own,dt)
    const c=this.camera.follow(player,own,dt,settings)
    for(const mill of this.scene.userData.mills??[])mill.rotation.z=this.race.elapsed*.53
    this.scene.userData.sea.value=this.race.elapsed*.003
    this.sky.position.copy(c.position)
    this.sun.target.position.copy(own.position)
    this.sun.position.copy(own.position).add(V(-58,61,31))
    const low=settings.quality==='Low'||this.display.software
    for(const obj of this.blocks){
      const sphere=obj.boundingSphere
      const dist=sphere.center.distanceTo(own.position)-sphere.radius
      obj.visible=dist<(low?145:355)
      obj.castShadow=dist<65
    }
    this.shade.opacity=low?.41:.16
    this.sun.castShadow=!low
    if(this.sun.castShadow){
      const size=settings.quality==='High'?2048:1024
      if(this.sun.shadow.mapSize.x!==size){
        this.sun.shadow.map?.dispose()
        this.sun.shadow.map=null
        this.sun.shadow.mapSize.set(size,size)
      }
    }
    renderer.render(this.scene,c)
  }
  dispose(){
    this.sun.shadow.dispose();dispose(this.scene)
  }
}
