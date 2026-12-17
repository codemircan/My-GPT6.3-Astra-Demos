import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {canvasTexture,mesh,box,seed,grid,tau,fadeTexture} from './utils.js'

// Local HDR panorama for the clear coat. The skyline breaks up the reflection
// along the belt line and the bright arcs catch the curve of the fenders.
export function studio(renderer){
  const w=768,h=384,pixels=new Float32Array(w*h*4)
  const random=seed(539)
  let block=0,tone=0
  for(let x=0;x<w;x++){
    const a=x/w*tau
    if(!(x%13)){block=random()*.071;tone=random()*.08}
    for(let y=0;y<h;y++){
      const v=y/h-.5,k=(y*w+x)*4
      let r=.115,g=.091,b=.105
      if(v>-.06){r=.035+tone;g=.043+tone;b=.062+tone}
      if(v>block+.014){
        const haze=Math.exp(-6*v)
        r=.14+1.21*haze;g=.36+1.04*haze;b=.87+.64*haze
      }
      const light=Math.exp(-((v-.18-.077*Math.sin(3*a))**2)/.00038)*Math.max(0,Math.sin(a*4+.4))**2*4+
        Math.exp(-((v-.34)**2)/.00022)*Math.max(0,Math.cos(5*a))**2*6+
        Math.exp(-((v-.021)**2)/.00004)*(Math.sin(a*8)+1)*1.42
      pixels[k]=r+light;pixels[k+1]=g+light*.95;pixels[k+2]=b+light*.88;pixels[k+3]=1
    }
  }
  const env=new T.DataTexture(pixels,w,h,T.RGBAFormat,T.FloatType)
  env.mapping=T.EquirectangularReflectionMapping;env.needsUpdate=true
  const pm=new T.PMREMGenerator(renderer)
  const result=pm.fromEquirectangular(env).texture
  env.dispose();pm.dispose();return result
}

// A single shared wheel mesh for all four corners on each opponent.
function wheelBatch(axle){
  const geoms=axle.children.map(part=>{
    part.updateMatrix()
    const g=part.geometry.clone().applyMatrix4(part.matrix)
    g.deleteAttribute('uv')
    const colors=new Float32Array(g.attributes.position.count*3)
    for(let k=0;k<colors.length;k+=3)part.material.color.toArray(colors,k)
    g.setAttribute('color',new T.BufferAttribute(colors,3))
    return g
  })
  return mergeGeometries(geoms)
}

export function tireSet(root,id,detail,{rubber,black,chrome,rims}){
  const wheels=[]
  const brake=new T.MeshStandardMaterial({color:0xd32312,roughness:.37})
  const steel=new T.MeshStandardMaterial({color:0xb5a995,metalness:.58,roughness:.42})
  const disc=detail?canvasTexture(192,(c,n)=>{
    c.fillStyle='#bdbabc';c.fillRect(0,0,n,n)
    c.translate(96,96)
    for(let j=0;j<32;j++){
      c.rotate(tau/32)
      for(let i=0;i<3;i++){
        c.fillStyle='#201e23';c.beginPath();c.arc(13-i*6,61+i*13,3,0,tau);c.fill()
      }
    }
    c.fillStyle='#191b22';c.beginPath();c.arc(0,0,51,0,tau);c.fill()
  }):null
  steel.map=disc
  const ring=(r,q)=>new T.TorusGeometry(r,q,detail?6:4,detail?56:14)
  // A rounded shoulder and inset bead give the sidewall a continuous highlight.
  const sections=[[0,-.16],[.309,-.16],[.359,-.15],[.392,-.123],[.399,-.09],[.399,.094],[.39,.127],[.364,.152],[.337,.161],[.313,.158],[.303,.14],[0,.14]]
  if(!detail)sections.splice(0,sections.length,[0,-.142],[.388,-.142],[.396,.119],[.351,.16],[0,.14])
  const tire=grid(detail?52:14,sections.length-1,(a,b)=>{
    const [r,x]=sections[Math.round(b*(sections.length-1))]
    return [x,r*Math.sin(a*tau),r*Math.cos(a*tau)]
  })
  const outer=ring(.304,.009),lip=ring(.284,.012),ridge=ring(.347,.0035)
  const rotor=new T.CircleGeometry(.243,detail?36:16)
  const bolts=new T.CylinderGeometry(.012,.012,.02,7)
  const n=[5,7,6,5][id],split=id===0||id===3
  const spoke=new T.BufferGeometry()
  // Build all forked spokes in a single indexed buffer.
  const pos=[],idx=[]
  for(let j=0;j<n;j++)for(const offset of split?[-1,1]:[1]){
    const a=j*tau/n,start=pos.length/3
    for(const [x,r,bend,width] of [[.191,.054,0,.35],[.207,.117,.042,.148],[.177,.268,.164,.071],[.165,.303,.188,.088]]){
      for(const side of [-1,1]){
        const angle=a+offset*bend+side*width*(split?1:1.65)
        pos.push(x,r*Math.cos(angle),r*Math.sin(angle))
      }
    }
    for(let k=start;k<start+6;k+=2)idx.push(k,k+1,k+2,k+2,k+1,k+3)
  }
  spoke.setIndex(idx);spoke.setAttribute('position',new T.Float32BufferAttribute(pos,3));spoke.computeVertexNormals()
  const hub=new T.CylinderGeometry(.068,.068,.059,20)
  const batchMat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
  let merged
  for(const sign of [-1,1])for(const z of [-1.39,1.39]){
    const w=new T.Group();root.add(w);w.position.set(.913*sign,.398,z);wheels.push(w)
    const axle=new T.Group();axle.rotation.y=sign<0?Math.PI:0;w.add(axle)
    if(merged){mesh(axle,merged,batchMat);continue}
    mesh(axle,tire,rubber)
    mesh(axle,outer,black,.156).rotation.y=Math.PI/2
    mesh(axle,lip,chrome,.16).rotation.y=Math.PI/2
    mesh(axle,rotor,steel,.149).rotation.y=Math.PI/2
    mesh(axle,spoke,rims)
    mesh(axle,hub,rims,.192).rotation.z=Math.PI/2
    if(detail){
      mesh(axle,ridge,black,.159).rotation.y=Math.PI/2
      for(let j=0;j<5;j++)mesh(axle,bolts,chrome,.224,.043*Math.cos(j*tau/5),.043*Math.sin(j*tau/5)).rotation.z=Math.PI/2
      box(root,brake,1.073*sign,.406,z-.192,.019,.178,.069)
    }else{
      merged=wheelBatch(axle)
      axle.clear()
      mesh(axle,merged,batchMat)
    }
  }
  return wheels
}

export function optics(shell,id,detail,rear,light){
  const glow=fadeTexture()
  for(const s of [-1,1]){
    for(const front of [true,false]){
      const flare=new T.Sprite(new T.SpriteMaterial({map:glow,color:front?0x75caff:0xff3012,transparent:true,depthWrite:false,opacity:front?.42:.54,blending:T.AdditiveBlending}))
      flare.scale.set(.69,.265,1);flare.position.set(s*(front?.702:.67),front?(.674+(id===2?.06:id===0?0:-.077)):rear-.16,front?2.29:-2.368)
      shell.add(flare)
      if(!front)light.push(flare)
    }
  }
  if(!detail)return
  const honey=canvasTexture(512,(c,w,h)=>{
    c.fillStyle='#070912';c.fillRect(0,0,w,h)
    for(let j=0;j<14;j++)for(let i=0;i<32;i++){
      c.beginPath()
      for(let k=0;k<6;k++)c.lineTo(17*i+(j%2)*8.5+9*Math.sin(k*tau/6),j*14.5+9*Math.cos(k*tau/6))
      c.closePath();c.strokeStyle='#383a44';c.lineWidth=2.6;c.stroke()
    }
    const g=c.createLinearGradient(0,0,0,h)
    g.addColorStop(0,'#000f');g.addColorStop(.42,'#0002');g.addColorStop(.84,'#0006');g.addColorStop(1,'#000d')
    c.fillStyle=g;c.fillRect(0,0,w,h)
  },160)
  const grate=mesh(shell,grid(3,1,(a,b)=>[(a-.5)*(.97+.074*b),.212+b*(id%2?.251:.279),2.359]),new T.MeshBasicMaterial({map:honey,side:T.DoubleSide}))
  grate.castShadow=false
  const tag=canvasTexture(256,(c,w,h)=>{
    c.fillStyle='#121725';c.fillRect(0,0,w,h);c.strokeStyle='#959498';c.lineWidth=5;c.strokeRect(4,4,w-8,h-8)
    c.fillStyle='#ffe252';c.textAlign='center';c.font='italic 900 51px Arial';c.fillText('RUSH',128,57)
  },80)
  mesh(shell,new T.PlaneGeometry(.455,.145),new T.MeshBasicMaterial({map:tag}),0,.433,-2.35).rotation.y=Math.PI
}

export function contactShadow(){
  return canvasTexture(256,(c,w,h)=>{
    c.fillStyle='#fff'
    for(const [i,blur] of [18,7,2].entries()){
      c.filter='blur('+blur+'px)';c.globalAlpha=[.8,.69,.4][i]
      c.beginPath();c.roundRect(52,86,152,340,37);c.fill()
    }
    c.filter='blur(4px)';c.globalAlpha=1
    for(const x of [51,177])for(const y of [139,354])c.fillRect(x,y,28,23)
  },512)
}
