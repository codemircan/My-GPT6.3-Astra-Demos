export function autoTouch(){
  return matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints>0 ||
    /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)
}

// Stick deflection is proportional to steering, with a small neutral area.
// Only horizontal movement steers. Gas and brake have independent pointers.
export function stickValue(x,y){
  const scale=Math.max(1,Math.hypot(x,y))
  const strength=Math.max(0,(Math.min(1,Math.abs(x))-.09)/.91)
  return {x:x/scale,y:y/scale,turn:strength===0?0:-Math.sign(x)*strength}
}

export class Input{
  constructor(action){
    this.keys=new Set()
    this.pedals=new Map()
    this.stick=null
    this.turn=0
    window.addEventListener('keydown',e=>{
      if(e.target.matches('input,select')&&e.code!=='Escape')return
      if(!e.repeat){
        if(e.code==='KeyC')action('camera')
        if(e.code==='KeyR')action('reset')
        if(e.code==='Escape')action('escape')
      }
      this.keys.add(e.code)
    })
    window.addEventListener('keyup',e=>this.keys.delete(e.code))
    window.addEventListener('blur',()=>{this.clear();action('blur')})
    window.addEventListener('pointerdown',e=>{
      const control=e.target.closest('[data-key],[data-stick]')
      if(!control||e.button!==0)return
      e.preventDefault()
      if(control.hasAttribute('data-stick')){
        if(this.stick)return
        const bounds=control.getBoundingClientRect()
        this.stick={control,id:e.pointerId,radius:bounds.width*.31,
          cx:bounds.left+bounds.width/2,cy:bounds.top+bounds.height/2}
        this.move(e)
      }else{
        this.pedals.set(e.pointerId,control)
      }
      control.classList.add('held')
      control.setPointerCapture(e.pointerId)
    })
    window.addEventListener('pointermove',e=>this.move(e))
    for(const name of ['pointerup','pointercancel','lostpointercapture']){
      window.addEventListener(name,e=>this.release(e.pointerId))
    }
    window.addEventListener('contextmenu',e=>{
      if(e.target.closest('.hud.touch'))e.preventDefault()
    })
  }
  move(e){
    const pad=this.stick
    if(!pad||e.pointerId!==pad.id)return
    const value=stickValue((e.clientX-pad.cx)/pad.radius,(e.clientY-pad.cy)/pad.radius)
    this.turn=value.turn
    pad.control.style.setProperty('--dx',value.x*pad.radius+'px')
    pad.control.style.setProperty('--dy',value.y*pad.radius+'px')
  }
  release(id){
    if(this.stick?.id===id){
      const {control}=this.stick
      control.classList.remove('held')
      control.style.removeProperty('--dx')
      control.style.removeProperty('--dy')
      this.stick=null
      this.turn=0
    }
    const pedal=this.pedals.get(id)
    if(pedal){
      this.pedals.delete(id)
      if(![...this.pedals.values()].includes(pedal))pedal.classList.remove('held')
    }
  }
  clearTouch(){
    if(this.stick)this.release(this.stick.id)
    for(const id of this.pedals.keys())this.release(id)
  }
  clear(){this.keys.clear();this.clearTouch()}
  read(){
    const down=code=>{
      if(this.keys.has(code))return true
      for(const pedal of this.pedals.values())if(pedal.dataset.key===code)return true
      return false
    }
    const keyboard=Number(down('KeyA')||down('ArrowLeft'))-Number(down('KeyD')||down('ArrowRight'))
    return {
      gas:down('KeyW')||down('ArrowUp')||down('TouchNitro'),
      brake:down('KeyS')||down('ArrowDown'),
      turn:keyboard||this.turn,
      hand:down('Space'),
      boost:down('ShiftLeft')||down('ShiftRight')||down('TouchNitro')
    }
  }
}

