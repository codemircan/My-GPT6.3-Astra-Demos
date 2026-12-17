let R
import {V} from './utils.js'
export const dt=1/60
let ready
export const init=()=>ready??=import('@dimforge/rapier3d-compat').then(async m=>{
  R=m.default
  await R.init()
})
export function createWorld(track){
  const world=new R.World({x:0,y:-24,z:0})
  world.timestep=dt
  const vertices=[],indices=[]
  for(let i=0;i<=track.n;i++){
    for(const edge of track.edges){
      const p=edge[i]
      vertices.push(p.x,p.y,p.z)
      if(i===0)continue
      const prev=edge[i-1],c=prev.clone().lerp(p,.5),v=p.clone().sub(prev)
      const a=Math.atan2(v.x,v.z)/2
      world.createCollider(R.ColliderDesc.cuboid(.22,2.8,v.length()/2+.13)
        .setTranslation(c.x,c.y+.75,c.z)
        .setRotation({x:0,y:Math.sin(a),z:0,w:Math.cos(a)})
        .setFriction(0).setRestitution(.08))
    }
    const j=2*i
    if(i>0)indices.push(j-2,j,j-1,j-1,j,j+1)
  }
  world.createCollider(R.ColliderDesc.trimesh(new Float32Array(vertices),new Uint32Array(indices)).setFriction(.01))
  return world
}
export function vehicleBody(world){
  const b=world.createRigidBody(R.RigidBodyDesc.dynamic().setCanSleep(false).setCcdEnabled(true))
  b.setEnabledRotations(false,true,false,true)
  world.createCollider(R.ColliderDesc.roundCuboid(.895,.238,1.977,.117)
    .setMass(1000).setFriction(.04).setRestitution(.18),b)
  return b
}
export function place(body,road){
  const {p,yaw}=road
  body.setTranslation(V(p.x,p.y+.68,p.z),true)
  body.setRotation({x:0,y:Math.sin(yaw/2),z:0,w:Math.cos(yaw/2)},true)
  body.setLinvel(V(),true);body.setAngvel(V(),true)
}
