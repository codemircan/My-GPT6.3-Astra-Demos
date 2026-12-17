import * as T from 'three'
import {canvasTexture,seed,tau,mesh,grid} from './utils.js'

// Directional silhouettes on the road stay visible even without shadow maps.
// Coordinates in the texture are distance along the lap and lateral offset.
export function bakedShade(scene,track){
  const span=track.route.width,random=seed(420)
  const texture=canvasTexture(4096,(c,w,h)=>{
    c.translate(0,h/2);c.scale(w/track.length,-h/(2*span))
    c.fillStyle='#000';c.strokeStyle='#000'
    function project(d,side,height,style){
      const {yaw}=track.sample(d)
      const dx=height*(.95*Math.sin(yaw)-.5*Math.cos(yaw))
      const dy=height*(.95*Math.cos(yaw)+.5*Math.sin(yaw))
      if(Math.abs(side+dy)>span+3)return
      const len=Math.hypot(dx,dy)
      c.save()
      c.translate(d,side)
      c.rotate(Math.atan2(dy,dx))
      if(style==='house'){
        c.fillRect(-4,-5,len+4,10)
        c.fillRect(len-1,-3,2,1)
      }else{
        c.fillRect(0,-.23,len,.46)
        c.translate(len,0)
        if(style==='pine'){
          c.moveTo(0,0)
          for(let i=0;i<3;i++){
            c.beginPath();c.moveTo(-3*i,0);c.lineTo(-4-3*i,1.2+i*.29)
            c.lineTo(-4-3*i,-1.2-i*.29);c.fill()
          }
        }else if(style==='palm'){
          for(let j=0;j<11;j++){
            c.rotate(2.38)
            c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(2,-1,4,0)
            c.quadraticCurveTo(2,.32,0,0);c.fill()
          }
        }else for(let j=0;j<13;j++){
          c.beginPath();c.arc(random()*3-1.5,random()*3-1.5,.8+random(),0,tau);c.fill()
        }
      }
      c.restore()
    }
    for(let d=0;d<track.length;d+=5){
      const nearTown=!track.index&&(d<525||d>track.length-130)
      for(const s of [-1,1]){
        if(!track.index&&s===1&&(d<210||d>track.length-140))continue
        const type=nearTown?(d%15===0?'house':'palm'):track.index===1?'pine':'oak'
        if(type==='oak'&&random()<.59)continue
        const height=type==='house'?8+random()*5:type==='pine'?12:type==='palm'?6.9:6.7
        project(d,s*(span+(type==='house'?4:3)),height,type)
      }
    }
    if(track.index===1){
      c.fillRect(252,-span,96,span*2)
      c.fillRect(1170,-span,72,span*2)
    }
    for(let k=0;k<8;k++){
      const d=track.length*k/8
      c.fillRect(d-4,-span,1.8,2*span)
    }
    c.resetTransform()
    c.globalCompositeOperation='source-in';c.fillStyle='#ffffff';c.fillRect(0,0,w,h)
  },160)
  const g=grid(track.n,6,(a,b)=>{
    const p=track.sample(a*track.length,span*(2*b-1)).p
    return [p.x,p.y+.009,p.z]
  })
  const mat=new T.MeshBasicMaterial({map:texture,side:T.DoubleSide,transparent:true,depthWrite:false,color:0x0b163e,opacity:.39,polygonOffset:true,polygonOffsetFactor:-1})
  mat.forceSinglePass=true
  const shade=mesh(scene,g,mat)
  shade.castShadow=shade.receiveShadow=false
  shade.renderOrder=-3
  return mat
}

export function festival(track,l){
  const {width}=track.route
  const colors=[0xe13826,0xffcf31,0xfff2d7,0x197da7,0xfc7640]
  // Grid stalls align to the physical car spawn positions.
  for(let i=0;i<8;i++){
    const d=-6-7*i,side=i%2?-3:3
    const {p,yaw,slope}=track.sample(d+2.62,side)
    l.add('cube',0xf8e4bb,p.x,p.y+.043,p.z,3.45,.016,.162,yaw,0,-Math.atan(slope))
    for(const s of [-1,1]){
      const q=track.sample(d+2.13,side+1.65*s).p
      l.add('cube',0xf8e4bb,q.x,q.y+.043,q.z,.14,.016,1,yaw,0,-Math.atan(slope))
    }
  }
  for(const d of [-32,22,71,116]){
    const {p,yaw}=track.sample(d),w=width+.88
    for(const s of [-1,1]){
      const q=track.sample(d,s*w).p
      l.add('post',0x283242,q.x,q.y+4.05,q.z,.19,8.1,.19)
      l.add('post',0xd3b56a,q.x,q.y+7.91,q.z,.25,.34,.25)
      l.add('sphere',0xffefc7,q.x,q.y+8.3,q.z,.55,.69,.55)
    }
    const cable=x=>p.y+6.31+1.48*(x/w)**2
    for(let i=0;i<24;i++){
      const x=(i-11.5)*w/12,q=track.sample(d,x).p
      const tilt=Math.atan(2.96*x/(w*w))
      l.add('cube',0x353339,q.x,cable(x),q.z,w/12+.08,.042,.046,yaw,tilt)
      l.add('pennant',colors[(i+Math.abs(d))%5],q.x,cable(x)-.03,q.z,.62,.69,.33,yaw,tilt,.21*Math.sin(i*.82))
    }
  }
  // Tapered race flags at each braking zone.
  for(let d=5;d<track.length;d+=12){
    if(Math.abs(track.curvature(d+8,15))<.012&&d>70)continue
    for(const s of [-1,1]){
      const {p,yaw}=track.sample(d,s*(width+1.04))
      l.add('post',0x344056,p.x,p.y+2.22,p.z,.085,4.44,.085)
      const q=track.sample(d,s*(width+1.43)).p
      l.add('blade',d%24===5?0xf3b518:0x172c4c,q.x,q.y+3.1,q.z,.79,2.72,.29,yaw)
    }
  }
}
