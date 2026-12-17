import * as T from 'three'
import {V,damp,clamp} from './utils.js'
import {wrapAngle} from './track.js'
export class FollowCamera{
  constructor(){
    this.camera=new T.PerspectiveCamera(62,1,.055,1400)
    this.first=true
  }
  follow(car,model,dt,settings){
    const {camera:c}=this,hood=settings.hood
    const n=clamp(car.speed/60,0,1),p=model.position
    const direction=model.rotation.y
    if(this.first||hood!==this.hood){
      this.yaw=direction;this.tilt=model.rotation.x;this.fov=hood?settings.fov:61
    }
    this.hood=hood;this.first=false
    this.yaw+=wrapAngle(direction-this.yaw)*(hood?1:1-Math.exp(-9*dt))
    this.tilt=damp(this.tilt,model.rotation.x,hood?22:8,dt)
    // Leave space for the thumb controls on tall, narrow screens.
    const portrait=clamp((.98-innerWidth/innerHeight)*2,0,1)
    this.fov=damp(this.fov,(hood?settings.fov:59)+n*7+(car.boost?11:0),5,dt)
    c.fov=this.fov+portrait*(hood?9:15);c.aspect=innerWidth/innerHeight;c.updateProjectionMatrix()
    const forward=V(Math.sin(this.yaw),0,Math.cos(this.yaw))
    const shake=(Math.random()-.5)*(car.hit*.37+(car.boost?.052:.01)*n)
    if(hood){
      c.position.copy(p).addScaledVector(forward,.79)
      c.position.y+=1.285+shake-this.tilt*.8
      const target=c.position.clone().addScaledVector(forward,9)
      target.y-=.61+this.tilt*9+model.userData.shell.rotation.x*4
      c.lookAt(target)
    }else{
      let dist=settings.distance+portrait*1.65+n*.68+(car.boost?.31:0)
      const edge=car.road.side+Math.sin(car.road.yaw-this.yaw)*dist
      c.position.copy(p).addScaledVector(forward,-dist)
      const correction=clamp(edge,-7.7,7.7)-edge
      c.position.addScaledVector(V(Math.cos(car.road.yaw),0,-Math.sin(car.road.yaw)),correction)
      c.position.y+=2.94+(dist-6)*.19+shake+this.tilt*dist
      const target=p.clone().addScaledVector(forward,5.6)
      target.y+=1.19-this.tilt*5.6
      c.lookAt(target)
      c.rotateZ(.021*car.steer*n)
    }
    return c
  }
}
