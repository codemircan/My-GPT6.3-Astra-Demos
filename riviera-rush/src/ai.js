import {clamp,damp} from './utils.js'
import {wrapAngle} from './track.js'
export function pilot(driver,pack,seconds){
  const {slot,d,speed,track,road}=driver
  const look=clamp(6+speed*.48,7,29)
  let lane=(slot%2?-1:1)*(1.8+Math.sin(seconds*.63+slot)*1.43)
  let limit=38+slot*1.05+Math.cos(seconds+slot)*1.5
  for(let k=0;k<=4;k++){
    const bend=Math.abs(track.curvature(d+k*look*.68,16))
    limit=Math.min(limit,Math.sqrt(20/Math.max(.001,bend))+k*3.6)
  }
  for(const other of pack){
    if(other===driver)continue
    const delta=other.d-d
    if(seconds>1.6&&delta>0&&delta<25&&Math.abs(other.road.side-road.side)<2.95){
      lane=other.road.side>0?-3.45:3.45
      if(delta<8)limit=Math.min(limit,other.speed-1)
    }
  }
  driver.lane=damp(driver.lane,lane,2,1/60)
  const p=track.sample(d+look,driver.lane).p
  const aim=wrapAngle(Math.atan2(p.x-driver.pos.x,p.z-driver.pos.z)-driver.yaw)
  const turn=clamp(aim*3.35,-1,1)
  if(Math.abs(aim)>.8)limit=14
  if(Math.abs(driver.speed)<3)driver.stuck+=1/60
  else driver.stuck=0
  if(driver.stuck>1.9)driver.reset(driver.lane)
  return {turn,gas:speed<limit,brake:speed>limit+3}
}
