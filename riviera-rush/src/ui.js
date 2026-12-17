import {cars} from './car.js'
const paths={
  wheel:'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="2"/><path d="M2 10l8 1m4 0 8-1M12 14v8"/>',
  nitro:'<path fill="currentColor" d="M14 2 4 14h7l-1 8 10-13h-7z"/>',
  drift:'<path d="m6 5 2-3h8l2 3 2 2v5H4V7zM5 7h14m-12 8c6 3-8 3-2 7m12-7c6 3-8 3-2 7"/>',
  gas:'<path stroke-width="3" d="m5 12 7-7 7 7M5 20l7-7 7 7"/>',
  brake:'<path stroke-width="3" d="M5 6h14M5 12h14M5 18h14"/>',
  sound:'<path d="M11 4 5 9H2v6h3l6 5zM15 8q4 4 0 8M18 5q7 7 0 14"/>',
  muted:'<path d="M11 4 5 9H2v6h3l6 5zM16 9l6 6m0-6-6 6"/>',
  full:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
  play:'<path d="M6 3v18l15-9z" fill="currentColor"/>',
  garage:'<path d="M2 10l10-6 10 6v10h-3v-9H5v9H2z" fill="currentColor"/><path d="M8 14h8m-8 3h8m-8 3h8"/>',
  settings:'<path d="M10 2h4l.65 2.65 2.05 1.19 2.68-.7 2 3.46-2 2v2.8l2 2-2 3.46-2.68-.7-2.05 1.19L14 22h-4l-.65-2.65-2.05-1.19-2.68.7-2-3.46 2-2v-2.8l-2-2 2-3.46 2.68.7 2.05-1.19z"/><circle cx="12" cy="12" r="3.5"/>',
  next:'<path d="m9 5 7 7-7 7"/>',prev:'<path d="m15 5-7 7 7 7"/>',
  keys:'<rect x="1" y="5" width="22" height="14" rx="2"/><path d="M5 9h.3m4 0h.3m4 0h.3m4 0h.3M5 12h.3m4 0h.3m4 0h.3m4 0h.3M8 15.5h8"/>',
  back:'<path d="M21 12H3m8-8-8 8 8 8"/>',pause:'<path stroke-width="5" d="M8 4v16m8-16v16"/>',
  camera:'<path d="M3 7h4l2-3h6l2 3h4v13H3Z"/><circle cx="12" cy="13" r="4"/>',
  restart:'<path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/>'
}
export const icon=name=>`<svg viewBox="0 0 24 24" aria-hidden="true">${paths[name]}</svg>`
export const btn=(act,label,i=act,cls='')=>`<button class="bar ${cls}" data-act="${act}">${icon(i)}<b>${label}</b>${icon('next')}</button>`
export const circle=(act,label,i=act)=>`<button class="circle" data-act="${act}" aria-label="${label}">${icon(i)}</button>`
export const tools=mute=>`<aside>${circle('sound',mute?'Unmute':'Mute',mute?'muted':'sound')}${circle('full','Toggle fullscreen')}</aside>`
export const switcher=id=>`<div class="switch">${circle('prev','Previous car')}<div><strong>${cars[id].name}</strong><div class="dots">${cars.map((_,i)=>`<i class="${i===id?'active':''}"></i>`).join('')}</div></div>${circle('next','Next car')}</div>`
export const home=(id,mute)=>`<div class="scrim"></div>${tools(mute)}
<section class="home">
<h1><span>Riviera</span><span>Rush<i></i></span></h1>
<nav>${btn('play','Play','play','primary')}${btn('garage','Garage')}${btn('settings','Settings')}</nav>
</section>
<button class="controls" data-act="controls">${icon('keys')}Controls</button>
${switcher(id)}`


import {Track,routes,count} from './track.js'

export const tracks=routes.map((_,i)=>new Track(i))
const paint=['#ee1426','#ffab0c','#1872ee','#21dcbb','#f3f6ff','#252433','#9b43ec']
const metals=['#363645','#cad4df','#ce9045','#141418']
export const back=(label='Back')=>`<button class="back" data-act="back">${icon('back')}${label}</button>`
const panel=(title,content,cl='')=>`<div class="veil"></div>${back()}<section class="panel ${cl}"><h2>${title}</h2>${content}</section>`
const mapPoints=tracks.map(track=>{
  const path=track.path
  const xs=path.map(p=>p.x),zs=path.map(p=>p.z)
  const x0=Math.min(...xs),z0=Math.min(...zs),w=Math.max(...xs)-x0,h=Math.max(...zs)-z0
  const s=159/Math.max(w,h)
  const project=p=>[100-(p.x-x0-w/2)*s,100-(p.z-z0-h/2)*s]
  return {project,line:path.filter((_,i)=>!(i%3)).map(p=>project(p).map(n=>n.toFixed(1)).join(',')).join(' ')}
})
function map(i,racing=false){
  const {project,line}=mapPoints[i],start=project(tracks[i].path[0])
  return `<svg viewBox="0 0 200 200" class="map">
    <polygon points="${line}" stroke-width="11" stroke="#0b1939aa"/>
    <polygon points="${line}" stroke-width="6" stroke="currentColor"/>
    <circle cx="${start[0]}" cy="${start[1]}" r="6" fill="var(--gold)" stroke="#12182e"/>
    ${racing?Array.from({length:8},(_,j)=>`<circle class="pin" r="${j===7?7:4}" stroke-width="2" stroke="#10152b" fill="${j===7?'#ffe321':'#ff5141'}"/>`).join(''):''}
  </svg>`
}
export const selectTrack=i=>panel('Select track',`<div class="routes">${routes.map((r,j)=>`
  <button data-act="route" data-index="${j}" aria-pressed="${j===i}" class="route">
  <div class="chart"><small>0${j+1}</small>${map(j)}<em>${r.level}</em></div>
  <div class="info"><small>${r.region}</small><b>${r.name}</b><span>${(tracks[j].length/1000).toFixed(2)} km <i>•</i> ${r.laps} lap${r.laps>1?'s':''}</span></div>
  </button>`).join('')}</div><div class="row">${btn('garage','Garage')}${btn('start','Start race','play','primary')}</div>`,'selection')
function swatches(title,key,colors,val){
  return `<label>${title}</label><div class="swatches">${colors.map((c,i)=>`<button data-act="${key}" data-color="${c}" aria-label="${title} ${key==='color'?['red','gold','blue','mint','white','black','violet'][i]:['graphite','silver','bronze','black'][i]}" aria-pressed="${val===c}" style="background:${c}"></button>`).join('')}</div>`
}
const choice=(a,label,val)=>`<button class="choice" data-act="${a}">${label}<b>${val?'On':'Off'}</b></button>`
export function garage(id,o){
  const car=cars[id]
  return `<div class="scrim garage-bg"></div>${back()}
    <section class="garage"><h2>Garage</h2><div class="spec">
    ${[['Top speed',car.top*3.6,230],['Acceleration',car.power,16],['Handling',car.grip,13]].map(([name,v,max])=>`<div>${name}<i><span style="width:${v/max*100}%"></span></i></div>`).join('')}
    </div>${swatches('Body color','color',paint,o.color)}${swatches('Wheel color','rims',metals,o.rims)}
    ${choice('stripes','Racing stripes',o.stripes)}${choice('wing','Rear wing',o.wing)}
    ${btn('back','Select car','garage','primary')}</section>${switcher(id)}`
}
const slider=(label,k,v,min,max,unit)=>`<label class="range">${label}<output>${v}${unit}</output><input type="range" min="${min}" max="${max}" value="${v}" data-option="${k}" data-unit="${unit}"></label>`
export const settings=s=>panel('Settings',`
  ${slider('Volume','volume',s.volume,0,100,'%')}
  ${choice('sound','Mute audio',s.mute)}
  <button class="choice" data-act="quality">Graphics<b>${s.quality}</b></button>
  ${slider('Chase distance','distance',s.distance,5,10,' m')}
  ${slider('Hood field of view','fov',s.fov,55,90,'°')}
  <button class="choice" data-act="touch">Touch controls<b>${s.touchMode}</b></button>
  ${btn('controls','Controls','keys')}`,'narrow')
export const controls=touch=>touch?panel('Controls',`<div class="bindings mobile-help">
  ${[['Steer','Drag joystick left or right'],['Accelerate','Hold Gas'],['Brake / Reverse','Hold Brake'],['Handbrake','Hold Drift while turning'],['Boost','Hold Nitro'],['Reset car',icon('restart')],['Switch camera',icon('camera')],['Pause',icon('pause')]].map(([action,key])=>`<div>${action}<span>${key}</span></div>`).join('')}
</div>`,'narrow'):panel('Controls',`<div class="bindings">${[['Accelerate','W','↑'],['Brake / Reverse','S','↓'],['Steer left','A','←'],['Steer right','D','→'],['Handbrake / Drift','Space'],['Nitro','Shift'],['Switch camera','C'],['Reset car','R'],['Pause','Esc']].map(([act,...keys])=>`<div>${act}<span>${keys.map(k=>`<kbd>${k}</kbd>`).join('')}</span></div>`).join('')}</div>`,'narrow')
export const pause=()=>`<div class="veil"></div><section class="panel pause"><h2>Paused</h2><nav>${btn('resume','Resume','play','primary')}${btn('restart','Restart','restart')}${btn('settings','Settings')}${btn('home','Main menu','back')}</nav></section>`
export const clock=seconds=>[Math.floor(seconds/60),Math.floor(seconds)%60].map(n=>String(n).padStart(2,'0')).join(':')+'.'+String(Math.floor(seconds*100)%100).padStart(2,'0')
export function results(race){
  return `<div class="veil"></div><section class="panel finish"><h2>Race complete</h2><div class="standings">${race.order.map((r,i)=>`<div class="${r===race.player?'winner':''}"><b>${i+1}</b><strong>${r.name}</strong><span>${cars[r.id].name}</span><time>${r.time?clock(r.time):'Racing'}</time></div>`).join('')}</div><div class="row">${btn('home','Main menu','back')}${btn('restart','Race again','restart','primary')}</div></section>`
}
export function dashboard(race,touch){
  return `<div id="fx"></div><div class="hud ${touch?'touch':''}">
    <div class="place"><b id="pos">8</b> / 8</div><div id="timer">00:00.00</div>
    <div class="lap"><span>Lap</span> <b id="lap">1</b> / ${race.track.route.laps}</div>
    <div class="actions">${touch?circle('reset','Reset car','restart'):''}${circle('camera','Switch camera')}${circle('pause','Pause')}</div>
    <div class="radar">${map(race.track.index,true)}</div>
    <div class="gauge"><div class="dial"></div><strong id="speed">0</strong><span>km/h</span><div class="nitro"><i></i></div><small>Nitro</small></div>
    <div id="call"></div><div id="message"></div>
    ${touch?`<div class="joystick" data-stick role="group" aria-label="Steering joystick">
      ${icon('prev')}${icon('next')}<span>${icon('wheel')}</span>
    </div><div class="pedals">
      <button data-key="Space">${icon('drift')}Drift</button>
      <button data-key="TouchNitro">${icon('nitro')}Nitro</button>
      <button data-key="KeyS" aria-label="Brake or reverse">${icon('brake')}Brake</button>
      <button data-key="KeyW">${icon('gas')}Gas</button>
    </div>`:''}
  </div>`
}
export function bindHud(race){
  const get=id=>document.getElementById(id)
  const nodes=['pos','lap','speed','timer','call','message','fx'].map(get)
  const pins=document.querySelectorAll('.pin'),dial=document.querySelector('.dial'),nitro=document.querySelector('.nitro i')
  const {project}=mapPoints[race.track.index]
  return ()=>{
    const {player:p,elapsed,countdown}=race,n=Math.round(Math.abs(p.speed)*3.6)
    const wrong=Math.cos(p.road.yaw-p.yaw)<-.3&&p.speed>2
    const values=[race.order.indexOf(p)+1,race.lap,n,clock(elapsed),countdown>0?Math.ceil(countdown):elapsed<.86?'Go!':'',
      wrong?'Wrong way':p.drift?'Drift':p.boost?'Nitro':race.flash>0?p.check%count?'Checkpoint '+p.check%count+' / 7':'Lap '+race.lap:'']
    values.forEach((v,i)=>{if(nodes[i].textContent!==String(v))nodes[i].textContent=v})
    nodes[6].className=p.hit?'impact':p.boost?'boost':''
    dial.style.setProperty('--arc',Math.min(n,275)*.92+'deg')
    nitro.style.width=p.nitro+'%'
    race.drivers.forEach((r,i)=>{
      const [x,y]=project(r.pos);pins[i].setAttribute('cx',x);pins[i].setAttribute('cy',y)
    })
  }
}
