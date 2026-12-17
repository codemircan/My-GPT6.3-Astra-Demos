import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {V,mesh,box,grid,mix} from './utils.js'

import {optics,tireSet,contactShadow} from './finish.js'

export const cars=[
  {name:'Veloce GT',color:'#ee1426',top:57,power:14,grip:10,height:1.34,tail:1,roof:0,wing:true},
  {name:'Strada R',color:'#ffab0c',top:61,power:12.8,grip:9,height:1.17,tail:1.08,roof:.23,wing:false},
  {name:'Corsa RS',color:'#1872ee',top:54,power:15.5,grip:12,height:1.47,tail:.91,roof:-.14,wing:true},
  {name:'Tempesta',color:'#21dcbb',top:59,power:13.6,grip:10.7,height:1.23,tail:1.04,roof:-.26,wing:false}
]
export function carModel(id,options={},detail=true){
  const spec=cars[id],root=new T.Group(),shell=new T.Group()
  root.add(shell)
  const std=(color,metalness=.15,roughness=.33)=>new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide})
  const bodyColor=options.color||spec.color
  const paint=detail?new T.MeshPhysicalMaterial({color:bodyColor,metalness:.42,roughness:.23,clearcoat:1,clearcoatRoughness:.115,side:T.DoubleSide}):std(bodyColor,.46,.21)
  const black=std(0x11121b,.32,.34),rubber=std(0x17151a,.02,.64)
  const chrome=std(0xbcc5d2,.85,.18), rims=std(options.rims||'#363645',.68,.23),glass=std(0x18263d,.64,.102)
  paint.envMapIntensity=.92;glass.envMapIntensity=1.4
  if(detail){
    glass.transparent=true;glass.opacity=.73;glass.depthWrite=false;glass.forceSinglePass=true
  }
  const stripe=std(options.color==='#f3f6ff'?0x1c2432:0xfaf9f3,.24,.26)
  const led=new T.MeshBasicMaterial({color:0xf1ffff,side:T.DoubleSide}),red=std(0xd0060a),light=std(0x96d8ff,.4,.1)
  red.emissive.set(0xff1005);red.emissiveIntensity=.9;light.emissive.set(0x559eff)
  const round=(mat,x,y,z,w,h,d,r=.03)=>{
    if(!detail)return box(shell,mat,x,y,z,w,h,d)
    return mesh(shell,new RoundedBoxGeometry(w,h,d,2,r),mat,x,y,z)
  }
  const panel=(mat,points)=>{
    const g=new T.BufferGeometry().setFromPoints(points.map(p=>V(...p)))
    const idx=[]
    for(let i=2;i<points.length;i++)idx.push(0,i-1,i)
    g.setIndex(idx);g.computeVertexNormals();return mesh(shell,g,mat)
  }
  const line=(mat,points,r=.012)=>{
    const curve=new T.CatmullRomCurve3(points.map(p=>V(...p)))
    return mesh(shell,new T.TubeGeometry(curve,detail?points.length*2:points.length,r,detail?7:3,false),mat)
  }
  const wheelZ=1.39
  // Continuous cross sections from the tail to the nose, with raised wheel arches.
  const curves=[
    [-2.30,.89,.84],[-2.24,.99,.92],[-2.08,1.045,.94],[-1.44,1.085,.965],[-.82,1.023,.9],
    [-.12,.994,.865],[.72,1.016,.84],[1.38,1.067,.812],[1.9,1.04,.754],[2.16,.972,.695],[2.3,.853,.616]
  ]
  if(id===1||id===3)curves.forEach(p=>{p[2]-=.044+.017*p[0]; p[1]*=1.02})
  if(id===2)curves.forEach(p=>{p[2]+=.06;p[1]*=.965})
  const profile=z=>{
    let i=1;while(i<curves.length-1&&curves[i][0]<z)i++
    const a=curves[i-1],b=curves[i],f=(z-a[0])/(b[0]-a[0])
    return [mix(a[1],b[1],f),mix(a[2],b[2],f)]
  }
  const top=(z,u)=>{
    const [w,h]=profile(z), bulge=Math.exp(-((Math.abs(z)-1.43)**2)/.31)
    return [w*u,h+.023-.046*u*u+.011*Math.exp(-((Math.abs(u)-.55)**2)/.0026)+Math.max(.052,.922-h)*bulge*Math.exp(-((Math.abs(u)-.8)**2)/.038),z]
  }
  const N=detail?108:42
  mesh(shell,grid(N,detail?36:10,(a,b)=>top(a*4.6-2.3,(b-.5)*1.79)),paint)
  const stripes=(fn,n=N)=>{
    if(options.stripes===false)return
    for(const s of [-1,1])mesh(shell,grid(n,3,(a,b)=>fn(a,s*(.028+b*(id===3?.11:.172)))),stripe)
  }
  for(const [from,to] of [[-2.3,id===2?-2.07:-1.73],[1.055+spec.roof,2.3]]){
    stripes((a,u)=>{const p=top(mix(from,to,a),u);p[1]+=.006;return p},detail?34:15)
  }
  round(black,0,.202,0,1.82,.195,4.45,.06)
  for(const s of [-1,1]){
    mesh(shell,grid(N,8,(a,b)=>{
      const z=a*4.6-2.3,[w]=profile(z),p=top(z,s*.895)
      const dist=Math.abs(Math.abs(z)-wheelZ)
      const base=dist<.452?.418+Math.sqrt(.452**2-dist**2):.154
      const section=[[.895,p[1]],[.96,p[1]-.018],[.997,p[1]-.074],[1,p[1]-.136],[.993,Math.min(.59,p[1]-.165)],[.962,Math.min(.45,p[1]-.198)],[.959,.275],[.977,.204],[.955,.154]][b*8]
      return [section[0]*w*s,Math.max(section[1],base-.022*b),z]
    }),paint)
    const arch=sign=>Array.from({length:17},(_,i)=>{
      const z=sign*wheelZ+.445*Math.cos(i*Math.PI/16)
      return [s*(profile(z)[0]-.025),.396+.445*Math.sin(i*Math.PI/16),z]
    })
    for(const sign of [-1,1])line(black,arch(sign),.028)
    round(black,s*.982,.143,0,.148,.088,1.99)
    round(paint,s*.99,.216,.03,.08,.092,1.91)
    if(detail){
      const seam=(z,y)=>[s*profile(z)[0]*(y>.58?1.001:y<.45?.971:.971+.03*(y-.45)/.13),y,z]
      line(black,[seam(-.705,.798),seam(-.68,.589),seam(-.53,.298),seam(.14,.288),seam(.603,.291),seam(.786,.592),seam(.792,.769)],.0037)
      line(paint,[seam(-.91,.266),seam(-.43,.249),seam(.33,.265),seam(.91,.359)],.022)
      round(black,s*1.008,.74,-.53,.027,.033,.176)
      for(let i=0;i<3;i++)box(shell,black,s*(profile(.65+i*.082)[0]-.004),.575,.65+i*.082,.035,.157,.042).rotation.x=.31
    }
    // Sculpted rocker air intake.
    if(id===1||id===3){
      const intake=(y,z)=>[s*profile(z)[0]*(y>.45?1.009:.979),y,z]
      panel(black,[intake(.62,-.88),intake(.536,id===1?-.2:-.55),intake(.285,-.685),intake(.282,-.89)])
    }
  }
  // Swept glasshouse, tinted panoramic glass between body-coloured pillars.
  const roofZ=spec.roof, H=spec.height, high=id===2
  const cabin=[
    [high?-2.07:-1.73,high?1:.94,.80], [high?-1.72:-1.16+roofZ,H-.188,.766],
    [-.77+roofZ,H-.046,.72],[-.55+roofZ,H,.7],[-.24+roofZ,H+.019,.69],
    [.19+roofZ,H-.002,.705],[.34+roofZ,H-.047,.715],[1.055+roofZ,.84,.85]
  ]
  if(id===1||id===3){cabin[0][1]=.913;cabin[7][1]=.774}
  if(high){cabin[2][0]=-1.49;cabin[3][0]=-1.17}
  const surface=(i,u,v)=>{
    const [z,h,w]=cabin[i].map((n,j)=>mix(n,cabin[i+1][j],u))
    return [v*w,h-.056*v*v+(i===6?.043*Math.sin(u*Math.PI)*(1-v*v):0),z-.12*v*v*(i===6?u:0)]
  }
  for(let i=0;i<7;i++){
    const solid=i>=2&&i<=5
    mesh(shell,grid(4,16,(a,b)=>surface(i,a,2*b-1)),solid?paint:glass)
    if(solid)stripes((a,u)=>{const p=surface(i,a,u*1.42);p[1]+=.005;return p},3)
  }
  for(const s of [-1,1]){
    const edge=cabin.map((_,i)=>surface(Math.min(6,i),i===7?1:0,s))
    const base=edge.map(([x,y,z])=>[s*.909,profile(z)[1]-.026,z])
    for(let i=0;i<7;i++)panel(i<=1?paint:glass,[base[i],edge[i],edge[i+1],base[i+1]])
    line(black,base,.022);line(paint,edge,.033)
    if(detail)line(black,[edge[6],edge[7],base[7]],.012)
    line(black,[edge[3],base[3]],.037)
    line(black,[[s*.862,.86,.46+roofZ],[s*1.11,.975,.61+roofZ]],.038)
    round(black,s*1.144,.983,.61+roofZ,.265,.123,.185,.055)
    round(paint,s*1.144,1.012,.625+roofZ,.27,.096,.18,.045)
    if(detail)round(chrome,s*1.14,.99,.519+roofZ,.215,.091,.014)
  }
  if(detail){
    // Cockpit details seen through the curved glass.
    const leather=std(0x1c1820,.04,.72)
    round(leather,0,.899,roofZ-.06,1.31,.071,.91,.031)
    round(leather,0,high?1.034:.96,roofZ-.748,1.33,.066,high?1.55:1.04,.033)
    for(const side of [-1,1]){
      round(leather,side*.37,H-.31,roofZ-.23,.417,.41,.158,.071).rotation.x=-.13
      round(leather,side*.37,H-.16,roofZ-.28,.273,.18,.132,.045)
      for(const off of [-1,1])line(paint,[[side*.37+off*.119,H-.245,roofZ-.153],[side*.37+off*.11,H-.307,roofZ-.129],[side*.37+off*.1,.938,roofZ-.095]],.019)
    }
    mesh(shell,new T.TorusGeometry(.146,.018,6,22),leather,.379,.943,roofZ+.285).rotation.x=-.26
    round(black,0,H-.125,roofZ+.394,.24,.066,.062)
    for(const side of [-1,1])line(black,[[side*.15,cabin[7][1]+.028,.963+roofZ],[side*.43,cabin[7][1]+.035,.906+roofZ],[side*.69,cabin[7][1]+.02,.84+roofZ]],.007)
  }
  const nose=profile(2.3)[1],rear=profile(-2.3)[1]
  round(paint,0,nose/2+.095,2.178,1.9,nose-.134,.27,.119)
  round(paint,0,rear/2+.085,-2.178,1.962,rear-.136,.275,.13)
  for(const s of [-1,1]){
    if(options.stripes!==false){
      box(shell,stripe,s*.115,nose-.049,2.315,.167,.109,.006)
      box(shell,stripe,s*.115,rear-.182,-2.317,.167,.374,.007)
    }
    // Headlight lenses follow the fender surface, including the swept outer edge.
    const lens=(a,b,raise=.012)=>{
      const u=.521+.372*a
      const z=2.298-.054*a-b*(id===2?.192:.138+.244*a)
      const p=top(z,u*s);p[1]+=raise
      return p
    }
    mesh(shell,grid(12,5,(a,b)=>lens(a,b)),black)
    const blade=(u,v,k0,k1,m,r)=>line(m,Array.from({length:8},(_,j)=>lens(mix(u,v,j/7),mix(k0,k1,j/7),.018)),r)
    blade(.054,.962,.118,.12,led,.014)
    blade(.13,.937,.44,.72,light,.021)
    if(id===0||id===2)for(let i=0;i<3;i++)blade(.23+i*.228,.34+i*.228,.31,.664,led,.011)
    if(id===3)blade(.07,.96,.75,.82,led,.013)
    round(black,s*.756,.346,2.286,.314,.253,.086,.042).rotation.z=-s*.135
    for(let i=0;i<3;i++)round(black,s*(.75+i*.009),.265+i*.071,2.334,.248,.012,.024)
    if(detail && id!==2){
      const vent=(x,z)=>{const p=top(z,s*x);p[1]+=.009;return p}
      panel(black,[vent(.32,1.31),vent(.53,1.35),vent(.54,1.765),vent(.357,1.725)])
      for(let i=0;i<4;i++)line(rims,[vent(.36,1.36+i*.081),vent(.535,1.4+i*.081)],.008)
    }
    round(black,s*.665,rear-.162,-2.308,.611,.225,.061,.074)
    round(red,s*.695,rear-.064,-2.345,.47,.017,.016,.007)
    if(id%2===0){
      for(const x of [.536,.79]){
        const l=mesh(shell,new T.TorusGeometry(.077,.018,6,20),red,s*x,rear-.161,-2.347)
        l.scale.set(1.22,.82,1)
      }
    }else for(const dy of [0,.071])round(red,s*.66,rear-.198+dy,-2.352,.559,.03,.018)
    round(black,s*.698,.267,-2.289,.48,.267,.17,.082)
    for(let i=0;i<2;i++){
      const x=s*(.596+i*.191)
      mesh(shell,new T.CylinderGeometry(.081,.081,.156,20),chrome,x,.25,-2.36).rotation.x=Math.PI/2
      mesh(shell,new T.CylinderGeometry(.066,.066,.157,20),black,x,.25,-2.365).rotation.x=Math.PI/2
    }
    if(options.wing??spec.wing){
      box(shell,black,s*.616,rear+.185,-1.94,.049,.373,.137).rotation.x=-.28
      round(black,s*1.054,rear+.374,-2.027,.046,.172,.41)
    }
  }
  round(black,0,rear-.163,-2.32,1.44,.123,.026)
  round(chrome,0,rear-.161,-2.346,.092,.046,.017)
  round(red,0,rear-.038,-2.324,.448,.021,.017)
  if(options.wing??spec.wing)round(black,0,rear+.354,-2.028,2.12,.072,.322).rotation.x=.12
  round(black,0,.128,2.152,2.04,.069,.477,.033)
  round(paint,0,.18,2.148,1.99,.048,.411,.02)
  round(black,0,.266,-2.292,1.86,.244,.113,.06)
  if(detail)for(const side of [-1,1]){
    line(black,[[side*.28,.399,-2.329],[side*.4,.441,-2.326],[side*.788,.448,-2.326],[side*.944,.419,-2.298]],.024)
    line(red,[[side*.523,.456,-2.331],[side*.883,.458,-2.318]],.01)

  }
  round(black,0,.136,-2.156,1.998,.112,.413)
  round(black,0,.347,2.314,1.15,id%2?.29:.349,.084,.054)
  if(detail){
    for(const s of [-1,1]){
      round(black,s*.554,.344,2.347,.074,.321,.05,.016).rotation.z=-s*.161
      round(black,s*.786,.205,2.314,.393,.044,.071,.012)
    }
    round(black,0,.31,2.361,1.08,.038,.037,.012)
    if(id===2)round(chrome,0,.502,2.359,1.013,.024,.029,.01)
  }
  round(chrome,0,.526,2.36,.093,.048,.026,.012)
  round(black,0,.433,-2.329,.493,.158,.033)
  for(let i=-2;i<=2;i++)box(shell,rubber,i*.173,.199,-2.345,.028,.205,.216)
  // Batch body parts so the number of draws is independent of trim complexity.
  const batches=new Map()
  for(const m of [...shell.children]){
    m.updateMatrix()
    const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()
    g.deleteAttribute('uv');g.applyMatrix4(m.matrix)
    if(!batches.has(m.material))batches.set(m.material,[])
    batches.get(m.material).push(g);shell.remove(m)
  }
  const trim=[]
  for(const [mat,gs] of batches){
    const group=mergeGeometries(gs)
    if(detail||mat===red||mat===glass||mat===paint){
      mesh(shell,group,mat)
    }else{
      const colors=new Float32Array(group.attributes.position.count*3)
      for(let i=0;i<colors.length;i+=3)mat.color.toArray(colors,i)
      group.setAttribute('color',new T.BufferAttribute(colors,3))
      trim.push(group)
    }
  }
  if(trim.length)mesh(shell,mergeGeometries(trim),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
  const lamps=[]
  optics(shell,id,detail,rear,lamps)
  const wheels=tireSet(root,id,detail,{rubber,black,chrome,rims})
  const shadow=mesh(root,new T.PlaneGeometry(3.97,7.61),new T.MeshBasicMaterial({map:contactShadow(),color:0x110d1a,transparent:true,opacity:.99,depthWrite:false}),0,.024,0)
  shadow.rotation.x=-Math.PI/2;shadow.castShadow=false
  root.scale.set(id===1?1.062:id===2?.96:1,1,id===2?.885:id===3?1.044:1)
  root.userData={wheels,shell,red,shadow,lamps}
  return root
}
