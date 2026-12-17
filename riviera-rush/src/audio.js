import {clamp} from './utils.js'
export class AudioEngine{
  constructor(settings){this.settings=settings}
  start(){
    if(this.ctx){if(this.ctx.state==='suspended')this.ctx.resume();return}
    const c=this.ctx=new AudioContext()
    this.master=c.createGain();this.master.connect(c.destination)
    this.apply()
    const buf=this.buf=c.createBuffer(1,c.sampleRate*2,c.sampleRate)
    const values=buf.getChannelData(0)
    for(let i=0;i<values.length;i++)values[i]=Math.random()*2-1
    const low=c.createBiquadFilter();low.frequency.value=390;low.connect(this.master)
    this.motor=c.createGain();this.motor.gain.value=0;this.motor.connect(low)
    this.osc=[1,1.015,2.02,3].map(f=>{
      const o=c.createOscillator();o.type=f>2?'triangle':'sawtooth';o.connect(this.motor);o.start();return o
    })
    this.tire=this.noise(1250);this.wind=this.noise(550)
  }
  apply(){
    if(this.ctx)this.master.gain.setTargetAtTime(this.settings.mute?0:this.settings.volume/100,this.ctx.currentTime,.02)
  }
  noise(freq){
    const c=this.ctx,source=c.createBufferSource(),gain=c.createGain(),filter=c.createBiquadFilter()
    source.buffer=this.buf;source.loop=true;filter.type='bandpass';filter.frequency.value=freq
    gain.gain.value=0;source.connect(filter);filter.connect(gain);gain.connect(this.master);source.start();return gain
  }
  tone(hz,duration=.12,delay=0,end=hz){
    const c=this.ctx;if(!c)return
    const o=c.createOscillator(),g=c.createGain(),t=c.currentTime+delay
    o.frequency.value=hz;o.frequency.exponentialRampToValueAtTime(end,t+duration)
    g.gain.setValueAtTime(.21,t);g.gain.exponentialRampToValueAtTime(.001,t+duration)
    o.connect(g);g.connect(this.master);o.start(t);o.stop(t+duration)
  }
  finish(){[392,494,587,784,988].forEach((v,i)=>this.tone(v,.58,.125*i))}
  update(player){
    if(!this.ctx)return
    const now=this.ctx.currentTime
    const set=(node,val)=>node.gain.setTargetAtTime(val,now,.052)
    if(!player){set(this.motor,0);set(this.tire,0);set(this.wind,0);return}
    const speed=Math.abs(player.speed),rpm=36+speed*1.18+Math.min(speed,12)*2+(speed%13)*3
    this.osc.forEach((o,i)=>o.frequency.setTargetAtTime(rpm*[1,1.012,2,3][i],now,.085))
    set(this.motor,(player.acc>0?.091:.05)+clamp(speed*.00055,0,.057))
    set(this.wind,player.boost?.82:speed*.0022)
    set(this.tire,player.drift?.5:player.braking?.15:0)
    if(player.boost&&!this.boost)this.tone(125,.37,0,495)
    if(player.hit>0&&!this.hit){this.tone(106,.29,0,25);this.tire.gain.setValueAtTime(.95,now)}
    this.hit=player.hit;this.boost=player.boost
  }
}

