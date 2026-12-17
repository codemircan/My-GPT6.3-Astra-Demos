import * as T from 'three'
import {mesh,V,fadeTexture} from './utils.js'
export class Effects{
  constructor(scene){
    this.trails=[];this.puffs=[];this.fire=[];this.mi=0;this.pi=0
    const rubber=new T.MeshBasicMaterial({color:0x1c1723,opacity:.66,transparent:true,depthWrite:false})
    const streak=new T.PlaneGeometry(.255,1.27)
    for(let i=0;i<160;i++){
      const o=mesh(scene,streak,rubber)
      o.visible=o.castShadow=false;this.trails.push(o)
    }
    const tex=fadeTexture()
    for(let i=0;i<30;i++){
      const o=new T.Sprite(new T.SpriteMaterial({map:tex,depthWrite:false,transparent:true}))
      o.visible=false;scene.add(o);this.puffs.push(o)
    }
    for(const s of [-1,1]){
      const fire=mesh(scene,new T.ConeGeometry(.169,1.35,10),new T.MeshBasicMaterial({color:0x53eaff,transparent:true,opacity:.89}))
      fire.castShadow=false;this.fire.push(fire)
    }
  }
  update(car,model,dt){
    for(const o of this.puffs)if(o.visible){
      o.position.y+=dt*1.55;o.scale.addScalar(dt*1.48)
      o.material.opacity-=dt*.65
      if(o.material.opacity<=0)o.visible=false
    }
    for(let i=0;i<2;i++){
      const x=i?1:-1,o=this.fire[i]
      o.visible=car.boost
      if(o.visible){
        o.position.copy(model.localToWorld(V(.68*x,.267,-2.96)))
        o.rotation.copy(model.rotation);o.rotateX(-Math.PI/2);o.scale.y=.7+Math.random()*.69
      }
      if(car.drift){
        const m=this.trails[this.mi++%this.trails.length]
        m.visible=true;m.position.copy(model.localToWorld(V(.886*x,.039,-1.31)))
        m.rotation.copy(model.rotation);m.rotateX(-Math.PI/2)
        const f=this.puffs[this.pi++%this.puffs.length]
        f.visible=true;f.position.copy(m.position);f.scale.setScalar(.74);f.material.opacity=.51
      }
    }
  }
}

