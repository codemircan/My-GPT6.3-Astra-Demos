import * as T from 'three'
import {V,mod,clamp,mix} from './utils.js'

// The festival road through the valley is common to all three courses.
// Race barriers route traffic onto the selected loop.
const valley=[[0,11,-90],[0,11,-48],[0,11,8],[0,11,64],[0,11,105]]
export const routes=[
  {name:'Coastal Circuit',region:'Porto Sole',level:'Easy',laps:3,width:9,points:[
    [325,6,-80],[325,6,32],[317,7,117],[252,11,174],[155,16,157],[66,15,181],[9,12,153],
    ...[...valley].reverse(),[37,14,-167],[140,21,-197],[216,15,-162],[293,8,-197],[325,6,-162],[325,6,-120]
  ]},
  {name:'Mountain Run',region:'Monte Alto',level:'Hard',laps:2,width:8.4,points:[
    [-377,28,80],[-384,32,-16],[-342,47,-100],[-390,55,-202],[-305,61,-252],[-207,56,-205],[-240,46,-118],[-176,39,-82],[-105,33,-172],[-33,21,-161],...valley,
    [-40,16,171],[-142,24,147],[-204,36,222],[-281,40,191],[-248,32,105],[-280,24,58],[-347,24,126]
  ]},
  {name:'Countryside Sprint',region:'Valle Verde',level:'Medium',laps:1,width:8.8,points:[
    [73,12,412],[186,9,412],[285,15,374],[287,18,278],[196,13,237],[114,10,274],[40,12,207],
    ...[...valley].reverse(),[-62,9,-137],[-143,14,-66],[-113,19,46],[-207,12,154],[-184,9,252],[-91,14,297],[-34,17,386]
  ]}
]
export const count=8
export const wrapAngle=a=>Math.atan2(Math.sin(a),Math.cos(a))
export class Track{
  constructor(index){
    this.index=index;this.route=routes[index]
    const curve=new T.CatmullRomCurve3(this.route.points.map(p=>V(...p)),true)
    curve.arcLengthDivisions=2400
    this.length=curve.getLength()
    this.n=Math.ceil(this.length/3.3)
    this.step=this.length/this.n
    this.path=curve.getSpacedPoints(this.n)
    this.samples=this.path.map((p,i)=>{
      const v=this.path[(i+1)%this.n].clone().sub(this.path[mod(i-1,this.n)])
      const yaw=Math.atan2(v.x,v.z)
      return {p,yaw,slope:v.y/Math.hypot(v.x,v.z),normal:V(Math.cos(yaw),0,-Math.sin(yaw))}
    })
    this.edges=[-1,1].map(s=>this.samples.map(t=>t.p.clone().addScaledVector(t.normal,this.route.width*s)))
  }
  sample(d,offset=0){
    const n=mod(d,this.length)/this.step,i=Math.min(this.n-1,Math.floor(n)),t=n-i
    const a=this.samples[i],b=this.samples[i+1]
    const yaw=a.yaw+wrapAngle(b.yaw-a.yaw)*t,p=a.p.clone().lerp(b.p,t)
    p.x+=Math.cos(yaw)*offset;p.z-=Math.sin(yaw)*offset
    return {p,yaw,slope:mix(a.slope,b.slope,t)}
  }
  locate(p,near){
    let best=Infinity,d=near
    const center=Math.floor(near/this.step)
    for(let k=center-6;k<=center+6;k++){
      const i=mod(k,this.n),a=this.path[i],b=this.path[i+1]
      const dx=b.x-a.x,dz=b.z-a.z,x=p.x-a.x,z=p.z-a.z
      const t=clamp((x*dx+z*dz)/(dx*dx+dz*dz),0,1)
      const dist=(x-t*dx)**2+(z-t*dz)**2
      if(dist<best){best=dist;d=(k+t)*this.step}
    }
    const s=this.sample(d)
    s.d=d;s.side=(p.x-s.p.x)*Math.cos(s.yaw)-(p.z-s.p.z)*Math.sin(s.yaw)
    return s
  }
  curvature(d,span=12){
    return wrapAngle(this.sample(d+span).yaw-this.sample(d).yaw)/span
  }
}
