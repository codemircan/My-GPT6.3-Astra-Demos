import * as T from 'three'
import {canvasTexture,seed,tau} from './utils.js'

function noise(c,w,h,rnd,s){
  const data=c.getImageData(0,0,w,h)
  for(let i=0;i<data.data.length;i+=4){
    const f=(rnd()+rnd()-1)*s
    for(let j=0;j<3;j++)data.data[i+j]+=f
  }
  c.putImageData(data,0,0)
}
function gradient(c,x1,y1,x2,y2,colors){
  const g=c.createLinearGradient(x1,y1,x2,y2)
  for(let i=0;i<colors.length;i++)g.addColorStop(i/(colors.length-1),colors[i])
  return g
}
function tile(n,draw){
  const t=canvasTexture(n,draw)
  t.wrapS=t.wrapT=T.RepeatWrapping;return t
}
export function roadSurface(track){
  const rand=seed(5703)
  return tile(1024,(c,n)=>{
    const data=c.createImageData(n,n)
    const streaks=Array.from({length:n},(_,i)=>{
      const lane=(i/n-.5)*18
      let darkness=0
      for(let k=-1;k<=1;k++)for(const x of [-1.12,1.12])darkness+=13*Math.exp(-((lane-k*5.67-x)**2)/.43)
      return track?darkness+29*Math.pow(Math.abs(lane)/9,8)+4*rand():0
    })
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const i=x+y*n
      const v=(track?103:94)+(rand()+rand()+rand()-1.5)*39+rand()**19*77-streaks[x]+3*Math.sin(x*tau*9/n)+4*Math.sin(y*tau*2/n)*Math.sin(x*tau*3/n)
      data.data.set([v+2,v-1,v+1,255],i*4)
    }
    c.putImageData(data,0,0)
    for(let i=0;i<14000;i++){
      c.fillStyle=rand()>.5?'#1f132319':'#efd3ba15'
      c.fillRect(rand()*n,rand()*n,rand()*2.4,1+rand()**6*53)
    }
    for(let i=0;i<85;i++){
      const x=rand()*n,y=rand()*n
      const grain=c.createRadialGradient(x,y,1,x,y,73)
      grain.addColorStop(0,i%2?'#18122216':'#fbc68010');grain.addColorStop(1,'#71594300')
      c.fillStyle=grain;c.fillRect(x-73,y-73,146,146)
    }
  })
}
export function barrier(farm){
  return tile(256,(c,n)=>{
    const r=seed(379)
    for(let k=0;k<2;k++){
      const x=k*n/2
      c.fillStyle=k?farm?'#f99b26':'#d5281d':'#f8efe5';c.fillRect(x,0,128,n)
      c.fillStyle=gradient(c,0,0,0,n,['#fff3','#50292111','#fff0','#43212133','#241d3180'])
      c.fillRect(x,0,128,n)
      c.fillStyle='#301e244d';c.fillRect(x,0,2,n)
      for(const y of [45,204])for(const dx of [11,117]){
        c.fillStyle='#4737339c';c.fillRect(x+dx,y,3,10)
        c.fillStyle='#fff6';c.fillRect(x+dx,y+10,3,4)
      }
    }
    for(let i=0;i<230;i++){c.fillStyle='#37212b26';c.fillRect(r()*n,38+r()*192,r()**5*72,r()*3)}
    noise(c,n,n,r,20)
  })
}
// One repeating window and shutter unit per storey, baked trim shading.
export function facade(levels,barn=false){
  const rnd=seed(81*levels)
  return canvasTexture(512,(c,w,h)=>{
    const rect=(color,...args)=>{c.fillStyle=color;c.fillRect(...args)}
    rect('#fffdf6',0,0,w,h)
    const unit=h/(levels*2.5+3.5)
    rect('#8f7774',0,h-2.32*unit,w,unit*2.32)
    for(let i=0;i<28;i++){
      rect('#54495433',0,h-i*17,w,1)
      rect('#fff9',0,h-i*17+1,w,1)
      if(barn)rect('#6020194d',i*w/28,0,2,h)
      for(let j=0;j<13;j++)rect('#75565a26',j*45+i%2*22,h-i*17,1,17)
    }
    for(const side of [0,1])for(let y=0;y<h;y+=27){
      const ww=y%2?19:27
      rect('#fff7e8',side?w-ww:0,y,ww,26)
      rect('#926d592e',side?w-ww-1:0,y+24,ww,3)
    }
    for(let j=0;j<levels;j++){
      const y=h-(4.56+j*2.5)*unit
      const hh=unit*1.6
      rect('#936e5644',0,y+hh+unit*.38,w,5)
      rect('#fffbea',0,y+hh+unit*.32,w,5)
      for(let k=0;k<3;k++){
        const x=66+k*156,door=j===0&&k===1
        c.shadowColor='#1e0c2299';c.shadowBlur=6;c.shadowOffsetX=-5;c.shadowOffsetY=9
        rect('#fffbe5',x-6,y-6,91,hh+13)
        c.shadowColor='transparent'
        if(door){
          rect('#492f2c',x,y,80,hh*1.85)
          for(let i=0;i<2;i++){
            rect('#835239',x+6+i*36,y+6,31,hh*1.7)
            rect('#413336',x+10+i*36,y+10,23,hh*.64)
            rect('#604239',x+10+i*36,y+hh*.82,23,hh*.82)
          }
          continue
        }
        rect('#232332',x,y,80,hh)
        rect(gradient(c,0,y,0,y+hh,['#0c1727','#3e576d','#6f90a0','#1a2738','#344151']),x+4,y+5,72,hh-9)
        rect('#d6bfa4',x+38,y+4,4,hh-8)
        rect('#d6bfa4',x+4,y+hh*.42,72,4)
        for(const off of [-31,84]){
          rect('#94634033',x+off-4,y+5,29,hh+3)
          rect(levels===2?'#39595a':'#245156',x+off,y,27,hh)
          for(let k=2;k<hh-3;k+=6)rect('#1e3235',x+off+3,y+k,21,3)
        }
        rect('#5c392e77',x-11,y+hh+5,99,9)
        rect('#fffbe5',x-9,y+hh,97,6)
        rect('#5342394d',x-8,y-1,96,9)
      }
    }
    rect(gradient(c,0,0,0,unit*.68,['#4c3744aa','#92594444','#ffe3c200']),0,0,w,unit*.68)
    noise(c,w,h,rnd,12)
  },levels*192+244)
}
export function terracotta(){
  const rand=seed(25)
  return tile(512,(c,n)=>{
    for(let x=0;x<n;x+=16)for(let y=0;y<n;y+=32){
      c.fillStyle=gradient(c,x,0,x+16,0,['#926c65','#ffe8cc','#fffdfa','#d2a888','#a78163'])
      c.fillRect(x,y,16,32)
      c.fillStyle='rgba(65,24,15,'+rand()*.18+')';c.fillRect(x,y,16,32)
      c.fillStyle='#5c383589';c.fillRect(x,y,16,3)
    }
    noise(c,n,n,rand,15)
  })
}
export function stone(){
  const rnd=seed(402)
  return tile(256,(c,n)=>{
    c.fillStyle='#eae4de';c.fillRect(0,0,n,n)
    for(let j=0;j<215;j++){
      const x=rnd()*n,y=rnd()*n
      c.fillStyle=rnd()<.32?'#fffbeb47':'#48354017'
      c.beginPath();c.moveTo(x,y);c.lineTo(x+65,y-4);c.lineTo(x+96,y-22);c.lineTo(x+35,y+2);c.lineTo(x-6,y+12);c.fill()
    }
    noise(c,n,n,rnd,31)
  })
}
export function leaves(){
  const rnd=seed(624)
  return tile(256,(c,n)=>{
    c.fillStyle='#989c78';c.fillRect(0,0,n,n)
    for(let i=0;i<4500;i++){
      const x=rnd()*n,y=rnd()*n
      c.fillStyle=['#5e655880','#c3c995bb','#ffffdddd','#89937599','#f4efc7bb'][i%5]
      c.beginPath();c.ellipse(x,y,3+rnd()*5,2+rnd()*4,rnd()*tau,0,tau);c.fill()
    }
  })
}
export function frond(){
  const r=seed(77)
  return canvasTexture(256,(c,n,h)=>{
    c.fillStyle='#f3efb2';c.fillRect(0,h/2-3,n,6)
    for(let i=0;i<38;i++)for(const sign of [-1,1]){
      const x=5.75*i
      c.fillStyle=['#faf6b8','#fffac8','#afc683','#cedb86'][Math.floor(r()*4)]
      c.beginPath();c.moveTo(x,128);c.lineTo(x+25+18*r(),128+sign*(100+28*r()));c.lineTo(x+10,128);c.fill()
    }
  })
}

