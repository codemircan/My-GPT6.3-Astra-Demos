import * as T from 'three'
import {Landscape,asphalt,lighting} from './scenery.js'
import {V,mesh,grid,canvasTexture,box,seed} from './utils.js'
import {festival,bakedShade} from './trackside.js'
import {barrier} from './textures.js'
import {count} from './track.js'

function strip(scene,track,from,to,h1,h2,mat,start=0,end=track.length){
  const g=grid(Math.round((end-start)/track.step)||1,h1===0&&h2===0?6:1,(a,b)=>{
    const {p}=track.sample(start+(end-start)*a,from+(to-from)*b)
    return [p.x,p.y+h1+(h2-h1)*b,p.z]
  })
  mat.side=T.DoubleSide
  const o=mesh(scene,g,mat)
  o.castShadow=false
  return o
}
function surface(scene,t,l){
  const w=t.route.width,sz=t.length,road=asphalt(true)
  road.repeat.set(1,Math.round(sz/24));road.rotation=-Math.PI/2
  strip(scene,t,-w,w,0,0,new T.MeshLambertMaterial({map:road}))
  const white=new T.MeshLambertMaterial({color:0xfffadf})
  const curb=canvasTexture(128,(c,n)=>{
    c.fillStyle='#fff9ee';c.fillRect(0,0,n,n)
    c.fillStyle=t.index===2?'#ed9320':'#df2724';c.fillRect(0,0,n/2,n)
  })
  curb.wrapS=T.RepeatWrapping;curb.repeat.x=Math.round(sz/6)
  const blocks=barrier(t.index===2)
  blocks.repeat.x=curb.repeat.x
  const wall=new T.MeshLambertMaterial({map:blocks})
  const stripe=new T.MeshLambertMaterial({map:curb}),concrete=new T.MeshLambertMaterial({color:0xafa399})
  for(const sign of [-1,1]){
    const b=w*sign
    strip(scene,t,b-sign*1.21,b-sign*1.05,.04,.04,white)
    strip(scene,t,b-sign*.95,b,.043,.046,stripe)
    strip(scene,t,b-.19*sign,b-.19*sign,0,.67,wall)
    strip(scene,t,b-sign*.2,b+sign*.28,.67,.67,white)
    strip(scene,t,b+.28*sign,b+.28*sign,.67,-2.44,concrete)
  }
  for(let i=0;i<sz;i+=8){
    for(let x of [-2.85,2.85]){
      const {p,yaw,slope}=t.sample(i,x)
      l.add('cube',0xfff9ee,p.x,p.y+.016,p.z,.145,.018,3.7,yaw,0,-Math.atan(slope))
    }
  }
  const check=canvasTexture(256,(c,n)=>{
    for(let i=0;i<8;i++)for(let j=0;j<8;j++){
      c.fillStyle=(i+j)%2?'white':'#13162b';c.fillRect(i*32,j*32,32,32)
    }
  })
  check.wrapT=T.RepeatWrapping;check.repeat.y=4
  strip(scene,t,-w,w,.032,.032,new T.MeshBasicMaterial({map:check}),-2.15,1.98)
}
function gates(scene,t,l){
  const w=t.route.width
  for(let k=0;k<count;k++){
    const d=t.length*k/count,{p,yaw}=t.sample(d)
    for(const sign of [-1,1]){
      const pt=t.sample(d,sign*(w+.08)).p
      l.add('cube',0x1f293c,pt.x,p.y+3.65,pt.z,.61,7.3,.68,yaw)
      l.add('cube',0xffc500,pt.x,p.y+3.65,pt.z-.02,.68,5,.74,yaw)
    }
    const banner=canvasTexture(1024,(c,n,h)=>{
      c.fillStyle='#111c32';c.fillRect(0,0,n,h)
      c.fillStyle='#ffdc26'
      for(let i=0;i<32;i++)for(let j=0;j<4;j++)if((i+j)%2===0&&(i<6||i>25))c.fillRect(i*32,j*32,32,32)
      c.font='italic 900 76px Arial';c.textAlign='center';c.fillStyle='#fff'
      c.fillText(k?'CHECKPOINT  0'+k:'RIVIERA RUSH',512,91)
    },128)
    const bar=mesh(scene,new T.PlaneGeometry(2*w+1,2.17),new T.MeshBasicMaterial({map:banner}),p.x,p.y+7.05,p.z)
    bar.rotation.y=yaw+Math.PI
  }
  const turn=canvasTexture(256,(c,n)=>{
    c.fillStyle='#ffbf0a';c.fillRect(0,0,n,n)
    c.fillStyle='#141b24'
    for(const x of [4,128]){
      c.beginPath()
      for(const [a,b] of [[0,0],[56,0],[124,128],[56,256],[0,256],[68,128]])c.lineTo(a+x,b)
      c.fill()
    }
  })
  for(const s of [1,-1]){
    const candidates=[]
    for(let i=0;i<t.length;i+=14)if(t.curvature(i,15)*s>.011)candidates.push(i)
    const g=new T.InstancedMesh(new T.PlaneGeometry(4.1,2.3),new T.MeshBasicMaterial({map:turn,side:T.DoubleSide}),candidates.length)
    candidates.forEach((d,i)=>{
      const {p,yaw}=t.sample(d,-s*(w+.6))
      l.add('post',0x494e58,p.x,p.y+.85,p.z,.16,1.71,.16)
      const mat=new T.Matrix4().makeRotationY(yaw+Math.PI-s*.55)
      mat.scale(V(-s,1,1));mat.setPosition(p.x,p.y+2.58,p.z)
      g.setMatrixAt(i,mat)
    })
    scene.add(g)
  }
}
function mill(l,x,y,z,angle=0){
  l.add('tower',0xf5e2c1,x,y+4,z,5,11,5)
  l.add('cone',0xb74227,x,y+11,z,5,3,5)
  l.add('post',0x753423,x,y+9.41,z,4.4,.35,4.4)
  const base=new T.Group(),rotor=new T.Group()
  l.scene.add(base);base.position.set(x,y,z);base.rotation.y=angle
  const painted=new T.MeshLambertMaterial({color:0xffe4ad})
  const wood=new T.MeshLambertMaterial({color:0x653123})
  for(let j=0;j<4;j++){
    const a=j*Math.PI/2+.44
    box(rotor,painted,-3.12*Math.sin(a),3.12*Math.cos(a),0,1.02,5.1,.12).rotation.z=a
    box(rotor,wood,-2.88*Math.sin(a),2.88*Math.cos(a),.11,.17,5.83,.14).rotation.z=a
  }
  for(let j=0;j<2;j++)box(base,wood,0,1+j*4,2.22-j*.52,.87,1.59,.31)
  base.add(rotor);rotor.position.set(0,8.4,2.69)
  mesh(rotor,new T.SphereGeometry(.53,12,8),wood)
  ;(l.scene.userData.mills??=[]).push(rotor)
}
function tunnel(scene,t,l,start,len){
  const g=grid(40,20,(a,b)=>{
    const {p}=t.sample(start+a*len,10*Math.cos(b*Math.PI))
    return [p.x,p.y+10*Math.sin(b*Math.PI)-.5,p.z]
  })
  mesh(scene,g,new T.MeshLambertMaterial({side:T.DoubleSide,color:0x6c6270}))
  for(let d=0;d<=len;d+=8){
    const {p,yaw}=t.sample(start+d)
    const arch=mesh(scene,new T.TorusGeometry(10,d===0||d===len?.85:.26,6,22,Math.PI),new T.MeshLambertMaterial({color:0xa69686}),p.x,p.y-.5,p.z)
    arch.rotation.y=yaw
    for(const s of [-1,1]){
      const q=t.sample(start+d,6.4*s).p
      l.add('cube',0xffdf81,q.x,q.y+6.6,q.z,.36,.26,4.8,yaw)
      const r=t.sample(start+d,17*s).p
      l.add('rock',0x735d54,r.x,r.y+6,r.z,13,24,15)
    }
  }
}
function landscape(scene,t,l){
  const w=t.route.width,r=l.rand,hills=t.index===1,farm=t.index===2
  const nearest=(x,z)=>{
    let dist=Infinity,node
    for(const a of t.samples){
      const n=(a.p.x-x)**2+(a.p.z-z)**2
      if(n<dist){dist=n;node=a.p}
    }
    return {dist:Math.sqrt(dist),height:node.y}
  }
  l.ocean(0);l.balloons()
  const color=farm?0xb1b344:hills?0x668138:0x899e39
  const base=mesh(scene,new T.PlaneGeometry(1150,1250),new T.MeshLambertMaterial({color}),-247,.16,75)
  base.rotation.x=-Math.PI/2
  // Grass shoulders follow the grade exactly. Hills are set back from the racing line.
  const field=canvasTexture(256,(ctx,n)=>{
    const r=seed(632)
    ctx.fillStyle='#eee5ce';ctx.fillRect(0,0,n,n)
    for(let i=0;i<13000;i++){
      ctx.fillStyle=i%2?'#30241428':'#ffed8f59'
      ctx.fillRect(r()*n,r()*n,r()*2,r()*7)
    }
  })
  field.wrapS=field.wrapT=T.RepeatWrapping;field.repeat.set(Math.round(t.length/9),3)
  const verge=new T.MeshLambertMaterial({map:field,color})
  for(const s of [-1,1]){
    const width=!t.index&&s>0?23:36
    strip(scene,t,s*w,s*width,-.11,-2.2,verge)
    strip(scene,t,s*width,s*(width+26),-2.2,-29,verge)
  }
  for(let i=0;i<85;i++){
    const a=i*2.4,x=590*Math.cos(a),z=640*Math.sin(a)+80
    if(t.index===0&&x>335)continue
    const h=hills?105+r()*142:farm?32+r()*61:70+r()*97
    l.add('rock',0x566682,x,h*.08,z,180,h,180,a,r()*.6)
    if(h>197)l.add('rock',0xfffafa,x,h*.545,z,80,h*.224,84,a)
  }
  l.flush()
  for(let i=0;i<375;i++){
    const x=r()*940-532,z=r()*815-320
    if(!t.index&&x>328)continue
    const {dist,height}=nearest(x,z)
    if(dist<36)continue
    const s=Math.min(dist-13,r()*53+14)
    l.add('rock',hills?0x67744a:farm?0xa2a52c:0x7a9829,x,height-18,z,2*s,32+s*(hills?.78:.34),2*s)
    if(hills&&dist>60)l.add('rock',i%2?0x8f7566:0x766860,x,height+4,z,s*1.6,r()*85+32,s*1.54,i)
  }
  l.flush()
  if(t.index===0){
    l.add('rock',0x93735c,377,-2,118,71,51,79)
    l.add('bush',0x82952c,377,12,118,55,16,57)
    for(let j=0;j<33;j++){
      const a=j*2.4,x=377+Math.cos(a)*28,z=118+Math.sin(a)*29
      l.add('rock',j%3?0x926858:0xca9b75,x,2,z,14,18+8*Math.cos(3*a),15,a)
      l.add('bush',0x717d2e,x,10+3*Math.cos(3*a),z,11,5,10,a)
    }
    l.lighthouse(377,18,118,2)
    for(let i=0;i<10;i++)l.tree(378+r()*28-14,15,107+r()*18,1.4,3)
    for(let i=0;i<13;i++)l.boat(354+r()*91,0,-113+i*21,.9+r()*1.6)
    for(let i=0;i<7;i++)l.house(364+r()*27,5,91+r()*6,1)
    // Lift the harbor span above the water with paired piers and deck.
    strip(scene,t,-w-.1,w+.1,-.5,-.5,new T.MeshLambertMaterial({color:0x858489}),13,143)
    for(let i=13;i<143;i+=13)for(const s of [-1,1]){
      const {p}=t.sample(i,s*(w-.7));l.add('post',0xb19d8a,p.x,1,p.z,1.55,12,1.55)
    }
  }
  if(hills){tunnel(scene,t,l,252,96);tunnel(scene,t,l,1170,72)}
  // The same village and avenue mark the road where the three circuits meet.
  for(let i=-3;i<=4;i++)for(const s of [-1,1]){
    l.tree(s*11.5,10.72,14*i,1.26,3)
    l.house(s*20,10,14*i,1.25,-s*Math.PI/2)
  }
  mill(l,16,10,-58)
  l.flush()
  for(let d=0;d<t.length;d+=5){
    if(d%125===0)l.flush()
    for(let s of [-1,1]){
      const seaside=!t.index&&s===1&&(d<210||d>t.length-140)
      const {p,yaw}=t.sample(d,s*(w+.45))
      if(Math.abs(p.x)<14 && p.z>-65 && p.z<65)continue
      const town=!hills&&!farm&&((d<525||d>t.length-130)||Math.abs(p.x)<14)
      if(farm||seaside){
        l.add('cube',0x865533,p.x,p.y+.86,p.z,.22,1.78,.21,yaw)
        l.add('cube',0xac774c,p.x,p.y+1.22,p.z,.14,.145,5.83,yaw,0,-Math.atan(t.sample(d).slope))
      }
      if(seaside)continue
      const q=t.sample(d,s*(w+4+r()*4)).p
      const safe=nearest(q.x,q.z).dist>w+2
      if(!safe)continue
      if(town&&d%15===0){
        l.house(q.x,q.y-.65,q.z,1.13+r()*.52,yaw-s*Math.PI/2)
        if(d%30===0){
          l.add('post',0x363747,p.x,p.y+2.9,p.z,.16,6,.16)
          l.add('sphere',0xfff4cd,p.x,p.y+6,p.z,.68,.76,.68)
        }
      }else if(hills){
        if(s===1&&d%65<46)l.add('rock',d%15?0x8b7868:0x70645a,q.x,q.y,q.z,7,12+r()*21,8,yaw,r()*.2)
        else l.tree(q.x,q.y-1,q.z,1+r()*1.55,1)
      }else if(!farm||r()>.66)l.tree(q.x,q.y-1,q.z,.85+r()*.8,town?2:r()>.7?3:0)
      if(d%10===0)l.add('bush',d%30?0x819329:0x739431,p.x+s*Math.cos(yaw)*1.4,p.y+.11,p.z-s*Math.sin(yaw)*1.4,3,1.77,4)
      const b=t.sample(d,s*(w+13+r()*9)).p
      if(nearest(b.x,b.z).dist<w+9)continue
      if(farm){
        if(d%210===0)mill(l,b.x,b.y-1.9,b.z,yaw+Math.PI+s*.38)
        else if(d%80===0)l.house(b.x,b.y-1.4,b.z,1.65,yaw,true)
        else if(d%55===0){
          for(let i=0;i<3;i++){
            const v=t.sample(d+i*2.48,s*(w+11)).p
            l.add('post',0xd59e38,v.x,v.y-.04,v.z,2.21,2.29,2.21,yaw,Math.PI/2)
            for(const k of [-1,1]){
              const a=t.sample(d+i*2.48,s*(w+11+k*.68)).p
              l.add('post',0x815c31,a.x,v.y-.04,a.z,2.26,.08,2.26,yaw,Math.PI/2)
            }
          }
        }else for(let j=0;j<6;j++){
          const v=t.sample(d,s*(w+8+j*2.25)).p
          l.add('cube',j%2?0xd6aa2d:0xe6bd44,v.x,v.y-.9-.19*j,v.z,1.88,1.72,5.9,yaw)
        }
      }else if(town&&d%10===0)l.house(b.x,b.y-1.92,b.z,1.6+r()*.66,yaw-s*Math.PI/2)
      else l.tree(b.x,b.y-2,b.z,1.35+r(),hills?1:3)
    }
  }
  l.flush()
}
export function buildCourse(track,env){
  const scene=new T.Scene()
  scene.environment=env
  const {sun,sky}=lighting(scene,false)
  const l=new Landscape(scene,7+track.index)
  surface(scene,track,l);gates(scene,track,l);festival(track,l);l.flush()
  landscape(scene,track,l)
  return {scene,sun,sky,shade:bakedShade(scene,track)}
}
