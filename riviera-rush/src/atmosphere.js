import * as T from 'three'
import {canvasTexture,clamp,mix,seed,mesh} from './utils.js'

// Periodic noise is evaluated once, keeping sky and water to a few samples per frame.
function field(random){
  const samples=Float32Array.from({length:256*256},random)
  const at=(x,y)=>samples[(x&255)+256*(y&255)]
  return (x,y,mask=255)=>{
    const i=Math.floor(x),j=Math.floor(y),dx=x-i,dy=y-j,k=(i+1)&mask
    const t=dx*dx*(3-2*dx)
    return mix(mix(at(i&mask,j),at(k,j),t),mix(at(i&mask,j+1),at(k,j+1),t),dy*dy*(3-2*dy))
  }
}
function cloudMap(){
  const n=field(seed(6831))
  const w=4096,h=256,elev=new Float32Array(w*h)
  for(let y=0;y<h;y++){
    const v=y/h
    for(let x=0;x<w;x++){
      let d=0,f=32,a=.53
      for(let j=0;j<6;j++){
        d+=a*n(x*f/w,y*f/2600,Math.min(f-1,255));a*=.51;f*=2
      }
      elev[x+y*w]=d-.482-.26*Math.abs(v-.25)+.065*Math.sin(23*v)
    }
  }
  const t=canvasTexture(w,c=>{
    const pixels=c.createImageData(w,h)
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const i=x+y*w,v=elev[i],edge=elev[Math.min(h-1,y+8)*w+((x+7)%w)]
      const light=clamp(.46+(y/h-.27)*2.1+(v-edge)*3.5,0,1)
      pixels.data.set([202+light*53,200+light*52,222+light*29,255*clamp(v*14,0,1)*clamp(y/23,0,1)*clamp((h-y)/44,0,1)],4*i)
    }
    c.putImageData(pixels,0,0)
  },h)
  t.flipY=false;t.wrapS=T.RepeatWrapping
  return t
}
export function skyDome(scene){
  const clouds=cloudMap()
  const mat=new T.ShaderMaterial({
    uniforms:{clouds:{value:clouds}},side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 dir;
      void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 dir;uniform sampler2D clouds;
      void main(){
        vec3 d=normalize(dir);
        float y=max(d.y,0.);
        vec3 c=mix(vec3(.92,.84,.8),vec3(.10,.44,1.),smoothstep(-.025,.18,y));
        c=mix(c,vec3(.013,.129,.53),smoothstep(.12,.47,y));
        vec4 cl=textureLod(clouds,vec2(atan(d.x,-d.z)/6.2831853+.53,y*2.28),0.);
        c=mix(c,cl.rgb,.94*cl.a);
        c+=vec3(.38,.18,.06)*pow(max(0.,dot(d,normalize(vec3(.72,.31,-.6)))),6.);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  })
  mat.addEventListener('dispose',()=>clouds.dispose())
  const sky=mesh(scene,new T.SphereGeometry(900,20,12),mat)
  sky.castShadow=sky.receiveShadow=false
  return sky
}
export function seaSurface(scene,y){
  const noise=field(seed(605)),ripples=canvasTexture(512,(c,n)=>{
    const pixels=c.createImageData(n,n)
    for(let i=0;i<n*n;i++){
      const x=(i%n)/n,z=Math.floor(i/n)/n
      const v=noise(16*x,64*z,15)*.55+noise(32*x,128*z,31)*.3+noise(128*x,256*z,127)*.15
      pixels.data.set([255*v,255*v,255*v,255],4*i)
    }
    c.putImageData(pixels,0,0)
  })
  ripples.colorSpace=T.NoColorSpace;ripples.wrapS=ripples.wrapT=T.RepeatWrapping
  const mat=new T.ShaderMaterial({
    uniforms:{waves:{value:ripples},t:{value:0}},
    vertexShader:`varying vec3 world;
    void main(){world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
    fragmentShader:`uniform sampler2D waves;uniform float t;varying vec3 world;
    void main(){
      vec2 uv=world.xz*.026;
      float a=texture2D(waves,uv+vec2(t,-t*.31)).r;
      float b=texture2D(waves,uv.yx*vec2(.77,1.3)+vec2(-t,t)).r;
      float n=.74*a+.26*b;
      float dist=distance(world,cameraPosition);
      vec3 water=mix(vec3(.005,.46,.55),vec3(.019,.145,.4),smoothstep(9.,90.,dist));
      water*=.66+.78*n;
      water+=vec3(1.,.94,.74)*smoothstep(.66,.82,n);
      water=mix(water,vec3(.68,.77,.86),smoothstep(65.,410.,dist));
      gl_FragColor=vec4(water,1.);
      #include <colorspace_fragment>
    }`
  })
  mat.addEventListener('dispose',()=>ripples.dispose())
  const ocean=mesh(scene,new T.PlaneGeometry(1700,1700),mat,0,y,0)
  ocean.rotation.x=-Math.PI/2
  ocean.castShadow=ocean.receiveShadow=false
  scene.userData.sea=mat.uniforms.t
}
