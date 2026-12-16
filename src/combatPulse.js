// Arcade energy tools. Shared by the room simulator and the offline challenge.
// [label, period, energy, drone scale, vehicle scale]
export const kits=[
 ['P1 Iskra',.20,36,1.10,.94],['P2 Eho',.36,59,1.21,1.18],
 ['R1 Talas',.13,25,1.04,.85],['R2 Spektar',.24,40,1.90,1.10],
 ['Žaoka · sečivo',.46,86,.80,.25],['Nova · sfera',1.12,99,1.10,1.75],
 ['Orion · bacač',1.36,108,1.14,2.16]
]
export const span=kit=>kit===4?2.7:kit===5?42:kit===6?96:85
export const splash=4.7
export const cellCost=kit=>kit===4?0:kit===5?4:kit===6?6:1
const {cos,sin,hypot,min,max}=Math

// Find an opponent inside the touch reticle. Never turn the camera, select an
// ally, or pull the reticle through a wall. Extra vertical room for high drones
// lets the player aim by heading on a small screen.
export function aimRay(g,s,online){
 const p=g.p,camera=s.aim?.car===g.driving?s.aim:null
 const lift=online&&s.structures?.layoutRevision?s.structures.lift(p.x,p.z):0
 const o=online||g.walk28?.inside?(lift?{x:p.x,y:p.y+lift,z:p.z}:p):camera?.o||p
 const d=camera?.d||{x:-sin(p.angle)*cos(p.pitch),y:sin(p.pitch),z:-cos(p.angle)*cos(p.pitch)}
 const touch=g.touchAim??(s.touch??=!!globalThis.matchMedia?.('(pointer:coarse)').matches)
 s.assist=false
 let corrected=d
 if(touch){
   const limit=min(46,span(s.kit)),ignore=g.driving?.body||g.human
   // Preserve a deliberate demolition aim even when a drone flies over it.
   const facade=s.structures?.trace(o,d,limit)
   let score=1
   for(const v of s.targets||[]){
     if(v.team===(s.team??0)||v.disabled||v.driving||v.immune||(v.drone?v.life:v.hp)<=0)continue
     const x=(v.tx??v.x)-o.x,z=(v.tz??v.z)-o.z,y=(v.drone?v.y:v.y??1.28)-o.y
     const l=hypot(x,y,z),dot=x*d.x+y*d.y+z*d.z
     if(l>limit||dot<.1)continue
     const horizontal=(x*d.z-z*d.x)/max(.01,hypot(d.x,d.z))
     const vertical=y-d.y*dot
     if(facade&&(dot>=facade.distance||s.kit>=5&&facade.distance<dot+7.5&&hypot(horizontal,vertical)>(v.vehicle?1.35:.82)))continue
     const offset=(horizontal/(.49+dot*(v.drone?.21:.126)))**2+
       (vertical/(v.drone?1.4+dot*.39:.96+dot*.105))**2
     const rank=offset+l*.002
     if(rank>=score)continue
     const aim={x:x/l,y:y/l,z:z/l}
     if((g.sight28||g.ray).call(g,o,aim,l,ignore)<l-(v.vehicle?2.9:.16))continue
     score=rank;corrected=aim;s.assist=true
   }
 }
 return {o,d:corrected}
}

export function sceneImpact(g,o,d,len,kit,team){
 if(!Number.isFinite(len)||len<=0)return
 g.emit('impact23',{x:o.x+d.x*len,y:o.y+d.y*len,z:o.z+d.z*len,kit,team,
   dx:d.x,dy:d.y,dz:d.z,ox:o.x,oy:o.y,oz:o.z})
}
