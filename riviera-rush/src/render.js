import * as T from 'three'
import {lighting,environment,vista} from './scenery.js'
import {carModel} from './car.js'
import {dispose,canvasTexture} from './utils.js'

export class Display {
  constructor(){
    const canvas=document.getElementById('world')
    this.renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
    const gl=this.renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info')
    this.software=debug&&/swiftshader|llvmpipe|software/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
    this.renderer.shadowMap.enabled=true
    this.renderer.shadowMap.type=T.PCFShadowMap
    this.env=environment(this.renderer)
    this.scene=new T.Scene()
    this.scene.environment=this.env
    const {sun}=lighting(this.scene,true,false)
    sun.shadow.mapSize.set(1024,1024)
    this.coast=new T.Scene()
    lighting(this.coast,true).sun.castShadow=false
    vista(this.coast,this.scene)
    this.camera=new T.PerspectiveCamera(30,1,.05,1000)
  }
  resize(quality,race=false){
    this.quality=quality
    const r=this.renderer
    const scale=quality==='Low'?.72:Math.min(devicePixelRatio,quality==='High'?1.6:1)
    const fallback=Math.min(scale,Math.sqrt(290000/(innerWidth*innerHeight)))
    r.setPixelRatio(race?(this.software?fallback:scale):Math.min(devicePixelRatio,1.5))
    r.setSize(innerWidth,innerHeight,false)
    if(this.model&&!race)this.preview()
  }
  showCar(id,options){
    if(this.model)dispose(this.model)
    this.model=carModel(id,options)
    this.scene.add(this.model)
    this.model.rotation.y=-.751
    this.preview()
  }
  preview(){
    const w=innerWidth,h=innerHeight,a=w/h,mobile=a<.91,c=this.camera
    c.position.set(0,1.36,Math.max(mobile?7.2:8.8,(mobile?5.48:8.92)/a*1.78))
    c.lookAt(0,.7,0)
    c.setViewOffset(w,h,(mobile?0:-.17)*w,(mobile?.06:-.102)*h,w,h)
    if(this.size!==w+'x'+h){
      this.size=w+'x'+h
      this.renderer.render(this.coast,c)
      const source=this.renderer.domElement
      this.scene.background?.dispose()
      this.scene.background=canvasTexture(source.width,ctx=>{
        ctx.filter='blur('+Math.max(1,source.width*.00115)+'px) saturate(118%)'
        ctx.drawImage(source,-5,-5,source.width+10,source.height+10)
      },source.height)
    }
    this.renderer.render(this.scene,c)
  }
}
