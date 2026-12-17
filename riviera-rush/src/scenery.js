import * as T from 'three'
import {skyDome,seaSurface} from './atmosphere.js'
import {V,mesh,seed,canvasTexture,tau,grid} from './utils.js'

import {facade,stone,terracotta,leaves,frond,roadSurface} from './textures.js'
export {roadSurface as asphalt} from './textures.js'

export function lighting(scene,menu,background=true){
  scene.fog=new T.FogExp2(menu?0xdae5fd:0xbacfed,menu?.0043:.0039)
  scene.add(new T.HemisphereLight(0xe5efff,0xb48774,1.2))
  const sun=new T.DirectionalLight(0xffe1bb,2.68)
  sun.position.set(21,18,7);sun.castShadow=true
  const r=menu?12:48
  Object.assign(sun.shadow.camera,{left:-r,right:r,top:r,bottom:-r,near:.5,far:135})
  sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0002;sun.shadow.normalBias=.028
  scene.add(sun,sun.target)
  return {sun,sky:background?skyDome(scene):null}
}
export {studio as environment} from './finish.js'

const roof=grid(1,2,(a,b)=>[a-.5,b===.5?1:0,b-.5])
const sail=grid(1,1,(a,b)=>[a*(1-b),b,0])
const palmLeaf=grid(9,2,(a,b)=>[a,.26*Math.sin(a*3.5)-.035*Math.abs(2*b-1),Math.sin(a*Math.PI)**.55*(b-.5)*.25])
// Vary individual facets and bake the darker underside into each instance.
function weathered(shape,amount){
  const pos=shape.attributes.position,colors=[]
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
    const f=Math.sin(x*74+y*21)*Math.cos(y*53-z*42)
    const v=1+f*amount
    pos.setXYZ(i,x*v,y*v,z*v)
    const lum=.82+y*.6+f*.15
    colors.push(lum,lum*.985,lum*.955)
  }
  shape.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  return shape
}
const pine=grid(4,13,(a,b)=>{
  const r=.52*(1-a)**1.35*(.92+.11*Math.sin(b*7*Math.PI*2+a*6))
  return [r*Math.sin(tau*b),a-.5+.102*Math.sin(tau*b*5)*(1-a),r*Math.cos(tau*b)]
})
const shapes={
  pennant:grid(1,1,(a,b)=>[(a-.5)*(1-b),-b,.18*b]),
  blade:grid(4,2,(a,b)=>[(b-.5)*(1-.24*a),a-.5-.13*b*b*a**5,.38*Math.sin(tau*a)]),
  cube:new T.BoxGeometry(),sphere:new T.SphereGeometry(.5,8,5),
  rock:weathered(new T.DodecahedronGeometry(.5,0),.17),bush:weathered(new T.IcosahedronGeometry(.5,1),.174),pine,
  cone:new T.ConeGeometry(.5,1,10),post:new T.CylinderGeometry(.5,.5,1,12),
  tower:new T.CylinderGeometry(.33,.5,1,24),roof,sail,palmLeaf,gable:grid(1,1,(a,b)=>[0,b,(a-.5)*(1-b)])
}
export class Landscape{
  constructor(scene,s=7){
    this.scene=scene;this.rand=seed(s);this.groups={}
    this.mat=new T.MeshLambertMaterial({side:T.DoubleSide})
    const paint=(map,params={})=>new T.MeshLambertMaterial({side:T.DoubleSide,map,...params})
    this.materials={
      rock:paint(stone(),{vertexColors:true}),bush:paint(leaves(),{vertexColors:true}),
      roof:paint(terracotta()),palmLeaf:paint(frond(),{alphaTest:.47}),
      pine:paint(leaves())
    }
    for(let i=1;i<=3;i++)this.materials['villa'+i]=paint(facade(i))
    this.materials.barn=paint(facade(1,true))
  }
  add(type,col,x,y,z,w,h,d,ry=0,rz=0,rx=0){
    const m=new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),V(w,h,d))
    ;(this.groups[type]??=[]).push([m,new T.Color(col)])
  }
  flush(){
    for(const [key,items] of Object.entries(this.groups)){
      const obj=new T.InstancedMesh(shapes[key]||shapes.cube,this.materials[key]||this.mat,items.length)
      items.forEach(([m,c],i)=>{obj.setMatrixAt(i,m);obj.setColorAt(i,c)})
      obj.castShadow=obj.receiveShadow=true
      this.scene.add(obj)
    }
    this.groups={}
  }
  tree(x,y,z,size=1,type=0){
    const rnd=this.rand
    const add=(t,c,u,v,w,a,b,d,r=0,k=0)=>this.add(t,c,x+u*size,y+v*size,z+w*size,a*size,b*size,d*size,r,k)
    add('post',0x714430,0,1.9,0,.38,4,.38)
    if(type===1){
      for(let j=0;j<4;j++)add('pine',[0x234738,0x2d5a40,0x376447,0x507938][j],0,2+j*.84,0,3.6-j*.55,3.15,3.6-j*.55)
    }else if(type===2){
      for(let j=0;j<7;j++)add("tower",0x987150,0,.5*j,0,.49,.44,.49)
      for(let j=0;j<16;j++)add('palmLeaf',[0x488628,0x7ea531,0x2f751f,0x79aa38][j%4],0,3.88,0,2.4+rnd(),2.94,3,j*2.4,rnd()*.87-.35)
    }else if(type===3)add('bush',0x295533,0,3.3,0,1.26,6.22,1.26)
    else for(let j=0;j<6;j++)add('bush',[0x527926,0x88a326,0x628c21,0x87a52c,0x769326,0xacc633][j],Math.sin(j*2.4),2.95+j*.36,Math.cos(j*2.4),2.84,2.78,2.64,j)
  }
  house(x,y,z,s=1,angle=0,farm=false){
    const rnd=this.rand,h=farm?4:4+Math.floor(rnd()*3)*2.5
    const add=(t,c,u,v,w,a,b,d)=>this.add(t,c,x+(u*Math.cos(angle)+w*Math.sin(angle))*s,y+v*s,z+(w*Math.cos(angle)-u*Math.sin(angle))*s,a*s,b*s,d*s,angle)
    const col=farm?0xae4934:[0xf2b575,0xffdcab,0xffedcd,0xd97a52,0xffbf55,0x96d3c7,0xefa388][Math.floor(rnd()*7)]
    add(farm?'barn':'villa'+(1+(h-4)/2.5),col,0,h*.5-1,0,6,h+2,5)
    add('cube',0xffefd7,0,h-.09,0,6.4,.32,5.43)
    add('roof',rnd()<.5?0xbb4422:0xdc6131,0,h,0,6.72,1.54,5.86)
    add('cube',0xe8cead,1.78,h+1.22,.3,.61,2.2,.73)
    add('cube',0x8c3728,1.78,h+2.32,.3,.86,.22,.9)
    for(let sign of [-1,1]){
      this.add('gable',col,x+3*sign*s*Math.cos(angle),y+h*s,z-3*sign*s*Math.sin(angle),s,1.42*s,5.4*s,angle)
    }
    if(!farm&&h>4){
      const level=h-3.41
      add('cube',0xffe8cb,0,level,2.8,5.42,.18,.91)
      add('cube',0x333039,0,level+.77,3.2,5.21,.069,.067)
      add('cube',0x333039,0,level+.28,3.2,5.21,.046,.046)
      for(let k=-7;k<=7;k++)add('cube',0x443337,k*.366,level+.39,3.2,.053,.77,.05)
      for(const sign of [-1,1]){
        add('cube',0x8b3d24,sign*1.72,level+.24,3.31,1.14,.32,.31)
        add('bush',0x789626,sign*1.72,level+.44,3.31,1.42,.48,.52)
        for(let i=-1;i<=1;i++)add('sphere',0xfa4556,sign*1.72+i*.36,level+.52,3.46,.32,.27,.24)
      }
    }
    if(farm){
      add('cube',0x833423,0,1.25,2.53,3.8,3.12,.1)
      for(let j=-1;j<=1;j++)add('cube',0xffebc8,j*1.86,1.27,2.63,.105,3.12,.12)
      for(const k of [-1,1])this.add('cube',0xffecd5,x+2.64*s*Math.sin(angle),y+s*1.32,z+2.64*s*Math.cos(angle),.13*s,4.5*s,.09*s,angle,.92*k)
    }
    add('cube',0xfff0ce,0,2.94,2.94,6,.24,1.02)
    for(let i=0;i<6;i++)add('cube',0xd8452a,i-2.52,2.95,2.97,.5,.28,1.02)
  }
  lighthouse(x,y,z,s=1){
    const add=(t,c,a,b,d,w,h,l=w)=>this.add(t,c,x+s*a,y+s*b,z+s*d,w*s,h*s,l*s)
    add('tower',0xfff1d7,0,5.5,0,4.45,13)
    add('post',0xcc3021,0,9.46,0,3.59,1.54)
    add('post',0x372e32,0,12,0,4.36,.47)
    add('post',0x472f29,0,12.43,0,4.36,.089)
    for(let i=0;i<18;i++)add('post',0x472f29,2.1*Math.sin(i*tau/18),12.47,2.1*Math.cos(i*tau/18),.071,.92)
    add('post',0xffc341,0,13.25,0,2.35,2.19)
    for(let j=0;j<10;j++)add('post',0x3b3031,1.26*Math.sin(j*tau/10),13.24,1.26*Math.cos(j*tau/10),.125,2.44)
    for(let j=0;j<4;j++)add('cube',0x344054,0,2.2+j*2.42,2.06-j*.143,.53,.91,.22)
    add('cone',0xe4351e,0,15.15,0,3.9,2.16)
    add('post',0x2f3844,0,16.44,0,.114,1.74)
  }
  boat(x,y,z,s){
    this.add('sphere',0x234769,x,y,z,4.45*s,.92*s,1.85*s)
    this.add('sphere',0xf8efe8,x,y+.22*s,z,4.29*s,.54*s,1.77*s)
    this.add('cube',0x3e4d57,x,y+.54*s,z,1.47*s,.32*s,.9*s)
    this.add('cube',0xf7f2e4,x,y+.74*s,z,1.56*s,.12*s,1.05*s)
    this.add('post',0x453337,x,y+2.6*s,z,.082*s,5.13*s,.082*s)
    for(const k of [-1,1])this.add('sail',k>0?0xffffff:0xffe4d1,x+k*.12*s,y+.78*s,z,k*1.63*s,(k>0?4.7:3.52)*s,s)
  }
  balloons(){
    balloon(this.scene,265,53,150,8);balloon(this.scene,-220,88,-35,9);balloon(this.scene,229,47,390,7)
  }
  ocean(y){seaSurface(this.scene,y)}
}

function balloon(scene,x,y,z,s){
  const paint=canvasTexture(512,(c,n)=>{
    const p=['#ff684a','#d01d4b','#ffb014','#ffdf6a','#1a759d','#3254b4']
    for(let i=0;i<18;i++){
      c.fillStyle=p[i%6];c.fillRect(i*n/18,0,n/18+1,n)
    }
  })
  const canopy=grid(60,22,(a,b)=>{
    const r=Math.sin(b*Math.PI)**.75*(.54+b*.52)*(.996-.027*Math.cos(a*tau*18))
    return [s*r*Math.sin(a*tau),s*(b-.5)*2.09,s*r*Math.cos(a*tau)]
  })
  mesh(scene,canopy,new T.MeshLambertMaterial({map:paint,side:T.DoubleSide}),x,y,z)
  mesh(scene,new T.BoxGeometry(.3*s,.23*s,.3*s),new T.MeshLambertMaterial({color:0x603321}),x,y-1.21*s,z)
}
export function vista(scene,front){
  const l=new Landscape(scene,42),rnd=l.rand,add=l.add.bind(l)
  l.ocean(-2.4)
  balloon(scene,-11.5,16.6,-76,1.94)
  const road=roadSurface();road.repeat.set(8,5)
  const ground=mesh(front,new T.PlaneGeometry(80,50),new T.MeshStandardMaterial({map:road,roughness:.73}),0,0,16.5)
  ground.name="asphalt";ground.rotation.x=-Math.PI/2
  l.flush();l.scene=front
  for(let j=-13;j<=13;j++){
    add('cube',0xe2c19b,j*2,.108,-8.3,1.99,.25,.56)
    add('cube',0x79503a,j*2,.41,-8.3,.194,.82,.21)
    add('cube',0x533e33,j*2,.827,-8.3,.22,.08,.231)
  }
  for(let y of [.39,.708])add('cube',0xb68150,0,y,-8.29,55,.12,.13)
  add('cube',0xffedbb,0,.007,-4.7,60,.012,.165)
  add('cube',0xf9f4e5,0,.008,2.17,58,.012,.121,-.09)
  l.flush();l.scene=scene
  for(let i=0;i<19;i++){
    const x=i*15-109
    add('rock',i%2?0x617499:0x7583a1,x,-12,-212-rnd()*24,49,31+rnd()*19,56,rnd(),rnd()*.32)
  }
  for(let i=0;i<165;i++){
    const x=rnd()*82-4,z=-78-rnd()*36
    const y=Math.max(-3,5-(x-5)**2*.015)-.264*(z+96)
    add('rock',[0x997762,0xb59070,0x967566,0xcb9e7c][i%4],x,y-9,z,8+rnd()*7,17,12,rnd(),rnd()*.24)
    add('bush',i%2?0x50752a:0x7a9025,x,y-1.6,z,8.5,4.15,9)
    if(i%3===0&&Math.abs(x-5)>2)l.tree(x,y-1,z,.58+rnd()*.6,3)
  }
  l.lighthouse(5,7.2,-104,.82)
  for(let j=0;j<4;j++)for(let i=0;i<9;i++){
    const x=9+i*4.8+rnd()*2-j*1.1,z=-63-j*7+rnd()*2
    const y=-3+j*2.44+Math.cos(i*.9)*1.82
    add('rock',0xb98e6e,x,y-6,z,9,14,9)
    l.house(x,y,z,.64+rnd()*.16,-.6+rnd()*.64)
    if(i%2===0)l.tree(x-2,y,z+2,1,3)
  }
  for(const x of [-9.9,6.48])l.tree(x,-.5,-6.8,1.11,2)
  for(let j=0;j<42;j++){
    const x=rnd()*20-10
    if(Math.abs(x)<5.6)continue
    add('bush',j%3?0x699228:0x95b524,x,.43,-6.9,1.65,rnd()*2,1.6)
    add('sphere',0xff5367,x,.91,-6.45,.32,.3,.45)
  }
  l.boat(-6,-2.4,-43,1.1);l.boat(-19,-2.4,-53,1.2);l.boat(-1.3,-2.4,-63,.65)
  l.flush()
}
