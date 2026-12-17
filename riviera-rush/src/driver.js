import {cars} from './car.js'
import {vehicleBody,place,dt} from './physics.js'
import {V,damp,clamp} from './utils.js'
import {wrapAngle} from './track.js'
export class Driver{
  constructor(world,track,slot,id,name){
    this.track=track;this.slot=slot;this.id=id;this.name=name;this.body=vehicleBody(world)
    this.check=0;this.time=0;this.stuck=0;this.hit=0;this.nitro=100;this.steer=0;this.speed=0
    this.lane=slot%2?-3:3;this.d=-6-7*slot
    this.reset(this.lane)
  }
  reset(side=0){
    const r=this.track.sample(this.d,side)
    place(this.body,r)
    this.road=this.track.locate(this.body.translation(),this.d)
    this.prev=this.pos=V().copy(this.body.translation())
    this.lastYaw=this.yaw=r.yaw;this.steer=0;this.speed=0;this.stuck=0;this.acc=0
    this.grounded=true;this.drift=false;this.boost=false
  }
  drive(input){
    const {body,road}=this,spec=cars[this.id]
    this.prev=this.pos;this.lastYaw=this.yaw
    const v=body.linvel(),sn=Math.sin(this.yaw),cs=Math.cos(this.yaw)
    const speed=v.x*sn+v.z*cs,side=v.x*cs-v.z*sn,n=Math.abs(speed)
    const diff=wrapAngle(this.yaw-road.yaw)
    const gap=this.pos.y-road.p.y
    this.grounded=gap<.91 && Math.abs(road.side)<this.track.route.width+.4
    this.braking=input.brake && speed>1
    this.drift=!!(input.hand && speed>7 && this.grounded)
    this.boost=!!(input.boost && input.gas && speed>2 && this.nitro>.7)
    this.nitro=clamp(this.nitro+dt*(this.boost?-29:this.drift?17:input.boost?0:4.1),0,100)
    this.steer=damp(this.steer,input.turn,10,dt)
    let turn=this.steer*clamp(speed/7,-1,1)*(1.85-.012*Math.min(n,58))*(this.drift?1.28:1)
    // Gentle alignment near a guardrail lets a driver slide out of a collision.
    const edge=Math.abs(road.side)>this.track.route.width-2.4
    if(edge && speed>=-1 && Math.sign(diff)===Math.sign(road.side)){
      turn=turn*.28-clamp(diff*5,-2.65,2.65)
    }else if(!input.turn && n>4 && Math.abs(diff)<.16)turn-=diff*1.8
    const targetYaw=turn*(this.grounded?1:.22)
    body.setAngvel(V(0,damp(body.angvel().y,targetYaw,16,dt),0),true)
    const vmax=spec.top+(this.boost?19:0)
    let acc=input.gas?spec.power*(1-.54*clamp(speed/vmax,0,1)):0
    if(this.boost)acc+=21
    if(input.brake)acc=speed>0?-30:speed>-13?-10:0
    if(speed>vmax)acc=-(speed-vmax)*2
    if(!input.gas&&!input.brake)acc=-clamp(speed*4,-4.8,4.8)
    if(input.hand)acc-=clamp(speed*3,-10,10)
    // Scrubbing the wall bleeds speed until the driver steers off the rail.
    const rubbing=Math.abs(road.side)>this.track.route.width-1.62 && Math.abs(diff)<1.35
    if(rubbing && speed>17){
      acc-=Math.min(62,(speed-17)*3.4)
      if(Math.abs(side)>2.7 && this.hit===0)this.hit=.19
    }
    // Tire forces and a damped spring follow the same sampled road as the collision mesh.
    const surfaceVy=road.slope*(v.x*Math.sin(road.yaw)+v.z*Math.cos(road.yaw))
    const lift=this.grounded?clamp(24+(.68-gap)*315+(surfaceVy-v.y)*26,0,155):0
    let grip=-side*(this.drift?2.4:spec.grip)
    if(!this.grounded){grip=0;acc=0}
    this.lateral=side;this.acc=acc;this.prior=Math.hypot(v.x,v.z)
    const massStep=body.mass()*dt
    body.applyImpulse(V(acc*sn+grip*cs,lift,acc*cs-grip*sn).multiplyScalar(massStep),true)
  }
  update(){
    const q=this.body.rotation(),v=this.body.linvel()
    this.yaw=2*Math.atan2(q.y,q.w)
    this.pos=V().copy(this.body.translation())
    this.speed=v.x*Math.sin(this.yaw)+v.z*Math.cos(this.yaw)
    this.road=this.track.locate(this.pos,this.d);this.d=this.road.d
    this.hit=Math.max(0,this.hit-dt)
    if(this.prior-Math.hypot(v.x,v.z)>3.1)this.hit=.32
    if(Math.abs(this.road.side)>this.track.route.width+1||this.pos.y<this.road.p.y-1)this.reset()
  }
}
