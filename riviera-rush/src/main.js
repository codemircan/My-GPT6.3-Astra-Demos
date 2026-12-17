import {Display} from './render.js'
import * as ui from './ui.js'
import {Input,autoTouch} from './input.js'
import {AudioEngine} from './audio.js'
import {Race} from './race.js'
import {RaceView} from './view.js'
import {cars} from './car.js'
import {dt,init} from './physics.js'
import {mod} from './utils.js'

const el=document.querySelector('#ui')
const state={car:0,route:0,volume:62,mute:false,touchMode:'Auto',quality:'High',
  hood:false,distance:7,fov:68,styles:cars.map(c=>({color:c.color,rims:'#363645',stripes:true,wing:c.wing}))}
try{Object.assign(state,JSON.parse(localStorage.getItem('rush-v1')||'{}'))}catch{}
// Older saves stored a hardware detection result, which can be stale.
delete state.touch
const useTouch=()=>state.touchMode==='Auto'?autoTouch():state.touchMode==='On'
const save=()=>{try{localStorage.setItem('rush-v1',JSON.stringify(state))}catch{}}
const display=new Display(),audio=new AudioEngine(state),input=new Input(action)
const stack=[]
let page='home',race,view,refresh,previous=0,accumulator=0
const style=()=>state.styles[state.car]
function paint(){
  const html={
    home:()=>ui.home(state.car,state.mute),
    play:()=>ui.selectTrack(state.route),
    garage:()=>ui.garage(state.car,style()),
    settings:()=>ui.settings(state),controls:()=>ui.controls(useTouch()),pause:ui.pause,
    driving:()=>ui.dashboard(race,useTouch()),
    finish:()=>ui.results(race),
    loading:()=>'<div class="veil"></div><section class="panel"><h2>Starting engines…</h2></section>'
  }
  el.innerHTML=html[page]()
  if(page==='driving'){refresh=ui.bindHud(race);refresh();previous=performance.now()}
}
function show(next,remember=true){
  if(remember)stack.push(page)
  page=next;paint()
}
function clearRace(){
  if(!race)return
  race.dispose();view.dispose();race=view=null
  audio.update(null);input.clear()
}
async function start(){
  stack.length=0;clearRace()
  show('loading',false)
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
  await init()
  race=new Race(ui.tracks[state.route],state.car)
  display.resize(state.quality,true)
  view=new RaceView(race,display,style())
  view.draw(1,0,state)
  accumulator=0
  show('driving',false);audio.tone(440)
}
function action(a,target){
  if(page==='loading')return
  if(a==='escape'){
    a=page==='driving'?'pause':page==='pause'?'resume':page==='finish'?'home':'back'
  }
  if(a==='blur'){
    if(page!=='driving')return
    a='pause'
  }
  if(a==='back'){
    if(stack.length)show(stack.pop(),false)
  }else if(a==='home'){
    clearRace();stack.length=0;display.resize(state.quality);show('home',false)
  }else if(['play','garage','settings','controls'].includes(a))show(a)
  else if(a==='pause'&&page==='driving'){
    audio.update(null);input.clear();show('pause',false)
  }else if(a==='resume'&&page==='pause')show('driving',false)
  else if(a==='start'||a==='restart')start()
  else if(a==='route'){state.route=Number(target.dataset.index);paint()}
  else if(a==='camera'&&page==='driving')state.hood=!state.hood
  else if(a==='reset'&&page==='driving'&&!race.countdown){race.player.reset();view.camera.first=true}
  else if(a==='next'||a==='prev'){
    state.car=mod(state.car+(a==='next'?1:-1),cars.length)
    display.showCar(state.car,style());paint()
  }else if(['color','rims','stripes','wing'].includes(a)){
    style()[a]=target.dataset.color||!style()[a];display.showCar(state.car,style());paint()
  }else if(a==='sound'){
    state.mute=!state.mute;audio.apply();paint()
  }else if(a==='full'){
    if(document.fullscreenElement)document.exitFullscreen()
    else document.documentElement.requestFullscreen?.()
  }else if(a==='touch'){state.touchMode=({Auto:'On',On:'Off',Off:'Auto'})[state.touchMode];paint()}
  else if(a==='quality'){
    state.quality=({High:'Medium',Medium:'Low',Low:'High'})[state.quality]
    resize();paint()
  }
  save()
}
function resize(){
  display.resize(state.quality,!!view)
  if(view)view.draw(1,0,state)
}
el.addEventListener('click',event=>{
  const button=event.target.closest('[data-act]')
  if(!button)return
  audio.start()
  action(button.dataset.act,button)
  if(page!=='driving')audio.tone(630,.066,0,870)
  else button.blur()
})
el.addEventListener('input',({target})=>{
  const k=target.dataset.option
  if(!k)return
  state[k]=Number(target.value);target.previousElementSibling.value=target.value+target.dataset.unit
  if(k==='volume')audio.apply()
  save()
})
addEventListener('resize',resize)
addEventListener('orientationchange',()=>input.clearTouch())
matchMedia('(pointer: coarse)').addEventListener('change',()=>{
  if(page==='driving'&&state.touchMode==='Auto'){
    input.clearTouch()
    paint()
  }
})
document.addEventListener('visibilitychange',()=>{if(document.hidden)action('blur')})
function frame(time){
  requestAnimationFrame(frame)
  if(page!=='driving')return
  const delta=Math.max(0,Math.min((time-previous)/1000,.2))
  previous=time;accumulator+=delta
  const keys=input.read(),old=Math.ceil(race.countdown),check=race.player.check
  while(accumulator>=dt){race.step(keys);accumulator-=dt}
  if(old!==Math.ceil(race.countdown))audio.tone(race.countdown>0?440:880,.27)
  if(check!==race.player.check)audio.tone(740,.12,0,1050)
  view.draw(accumulator/dt,delta,state);refresh()
  audio.update(race.player)
  if(race.player.time){input.clear();audio.update(null);audio.finish();show('finish',false)}
}
display.resize(state.quality)
display.showCar(state.car,style());paint()
requestAnimationFrame(frame)
setTimeout(init,300)
