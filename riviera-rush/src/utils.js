import * as T from 'three'
export const V = (x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export const clamp=T.MathUtils.clamp, mix=T.MathUtils.lerp, tau=Math.PI*2
export const damp=(a,b,k,dt)=>mix(a,b,1-Math.exp(-k*dt))
export const mod=(n,m)=>(n%m+m)%m
export function seed(s){return ()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)}
export function canvasTexture(size,draw,h=size){
  const canvas=document.createElement('canvas')
  canvas.width=size; canvas.height=h
  draw(canvas.getContext('2d'),size,h)
  const tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace
  tex.anisotropy=4
  return tex
}
export const unitBox=new T.BoxGeometry()
export function mesh(parent,geo,material,x=0,y=0,z=0){
  const m=new T.Mesh(geo,material)
  m.position.set(x,y,z); m.castShadow=m.receiveShadow=true
  parent.add(m); return m
}
export function box(parent,material,x,y,z,w,h,d){
  const m=mesh(parent,unitBox,material,x,y,z); m.scale.set(w,h,d); return m
}
export function grid(rows,cols,fn){
  const pos=[], idx=[],uv=[]
  for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
    const a=i*(cols+1)+j,b=a+cols+1
    pos.push(...fn(i/rows,j/cols));uv.push(i/rows,j/cols)
    if(i<rows&&j<cols)idx.push(a,b,a+1,b,b+1,a+1)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx);g.computeVertexNormals()
  return g
}
export function dispose(group){
  const resources=new Set()
  group.traverse(o=>{
    if(o.geometry && o.geometry!==unitBox)resources.add(o.geometry)
    if(o.material){resources.add(o.material); if(o.material.map)resources.add(o.material.map)}
    if(o.isInstancedMesh)resources.add(o)
  })
  resources.forEach(r=>r.dispose())
  group.removeFromParent()
}
export function fadeTexture(){
  return canvasTexture(128,c=>{
    const grad=c.createRadialGradient(64,64,1,64,64,64)
    grad.addColorStop(0,'#fff');grad.addColorStop(.55,'#ffffffb0');grad.addColorStop(1,'#ffffff00')
    c.fillStyle=grad;c.fillRect(0,0,128,128)
  })
}

