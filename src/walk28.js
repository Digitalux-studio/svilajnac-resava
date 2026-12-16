import {inside27,nearLots28,town27} from './cityIndex27.js'
import {entrances28} from './entrances28.js'
import {layout28} from './interior28.js'
import {footStep28,gapAt28,groundCut28} from './passage28.js'

const {abs,max,min,hypot,ceil}=Math
const near=(p,d)=>(p.x-d.x)**2+(p.z-d.z)**2
// The street capsule remains in Rapier. Only within an actual threshold
// or on a floor do we use the finer continuous room-and-stair constraint.
// Cars, other houses and drone bounds retain their solid exteriors.
export class Walk28 {
 constructor(g){
   this.g=g
   this.items=[];this.doors=[];this.holes=[];this.normal={x:0,z:0}
   this.delta={x:0,z:0,y:0}
   this.reset()
 }
 reset(){
   if(this.actor)this.city?.occupants?.set(this.actor,null)
   this.actor=null;this.inactive=false
   this.inside=this.focus=this.closest=null
   this.hint=this.plan=this.city=null
   this.revision=-1;this.cx=Infinity;this.cz=Infinity
   this.doors.length=this.holes.length=0
   this.generation=(this.generation||0)+1
   this.lastX=Infinity;this.lastZ=Infinity
 }
 restore(state){
   this.reset()
   if(state){
     const a=town27().items[state.id]
     if(!a||!entrances28(a).length)return
     this.inside={...state}
     this.hint=a.id
   }
   this.update()
 }
 get height(){return this.inside?.height||0}
 // The room controller takes over on the outside ramp. Keep street
 // activities available there until the player's centre crosses the wall.
 get interior(){
   const s=this.inside
   if(!s)return false
   if(s.floor||s.onStair||this.distance>1.56||!this.plan)return true
   const p=this.g.p
   return inside27(this.plan.item.f,p.x,p.z)
 }
 // Re-index only after the observer has moved several metres. No work
 // per house or per frame while parked, driving or playing a race.
 update(){
   const g=this.g,p=g.p,city=g.disaster?.structures
   if(g.driving||g.mode!=='free'&&!g.disaster){
     if(this.inside||this.focus||this.cx!==Infinity)this.reset()
     return
   }
   const version=city?.shellRevision28??city?.solidRevision??city?.revision??0
   const changed=this.city!==city||this.revision!==version
   const inactive=!!g.disaster&&g.hp<=0
   if(!changed&&this.inactive===inactive&&this.lastX===p.x&&this.lastZ===p.z)return
   this.inactive=inactive
   this.lastX=p.x;this.lastZ=p.z
   if(changed||abs(p.x-this.cx)>4||abs(p.z-this.cz)>4){
     if(this.actor&&this.city!==city)this.city?.occupants?.set(this.actor,null)
     this.cx=p.x;this.cz=p.z;this.city=city;this.revision=version
     this.doors.length=this.holes.length=0
     for(const item of nearLots28(p.x,p.z,31,this.items)){
       if(city?.hp[item.id]===0)continue
       const doors=entrances28(item)
       for(const door of doors)this.doors.push({item,door})
       const damage=city?.holes.get(item.id)
       if(damage&&doors.length)for(const cut of damage.cuts){
         if(groundCut28(cut))this.holes.push({item,cut})
       }
     }
     this.generation++
   }
   let chosen=null,best=Infinity
   const state=this.inside
   if(state){
     if(city?.hp[state.id]===0){
       // Keep the last altitude as falling distance. A collapsed house
       // cannot pin a guest to its old floor or resurrect an entrance.
       g.lift+=max(0,state.height);g.jump=min(0,g.jump)
       this.inside=null;this.focus=null
     }else{
       const item=town27().items[state.id]
       const doors=entrances28(item)
       const door=doors.length>1&&near(p,doors[1])<near(p,doors[0])?doors[1]:doors[0]
       chosen=this.focus?.door===door?this.focus:{item,door}
       best=near(p,door)
     }
   }
   if(!chosen){
     for(const entry of this.doors){
       const d=entry.door,k=near(p,d)
       if(k<best&&(p.x-d.x)*d.nx+(p.z-d.z)*d.nz>=-.38){chosen=entry;best=k}
     }
     for(const entry of this.holes){
       const k=near(p,entry.cut)
       if(k<best&&k<5.3**2){chosen=entry;best=k}
     }
   }
   this.closest=chosen
   this.distance=Math.sqrt(best)
   // A damaged entrance may be wider than the ordinary door. Keep its
   // plan active even if the door centre ties or beats the break centre.
   const reach=chosen&&city?.holes.has(chosen.item.id)?3.55:1.47
   this.hint=this.inside?.id??(chosen&&best<reach**2?chosen.item.id:null)
   if(!this.inside&&best>12**2)chosen=null
   if(chosen&&this.focus?.item===chosen.item&&this.focus.door===chosen.door&&this.focus.cut===chosen.cut)chosen=this.focus
   if(chosen!==this.focus||changed){
     this.focus=chosen
     this.plan=chosen?layout28(chosen.item,city?.holes.get(chosen.item.id)):null
   }
   if(city?.occupants){
     this.actor=p
     if(inactive)city.occupants.set(p,null)
     else city.occupants.set(p,this.inside,this.inside||this.distance<3.6?this.plan:null)
   }
 }
 // Try a horizontal substep in room coordinates. On a diagonal impact
 // spend the unblocked part of the stride sliding along that same wall.
 move(dx,dz,dy){
   const g=this.g,p=g.p,plan=this.plan
   if(!plan||(!this.inside&&this.hint==null))return
   const n=max(1,ceil(hypot(dx,dz)/.055)),normal=this.normal
   let x=p.x,z=p.z,s=this.inside,accepted=false
   if(!s&&!plan.cuts.length&&!gapAt28(plan,p.x+dx,p.z+dz,plan.sections(0)[0].radius))return
   for(let i=0;i<n;i++){
     let a=dx/n,b=dz/n
     normal.x=normal.z=0
     let next=footStep28(plan,s,x+a,z+b,0,normal)
     if(!s&&next===null){
       if(!accepted&&i===n-1)return
       x+=a;z+=b;continue
     }
     if(next===false){
       if(!s&&!plan.cuts.length)break
       const dot=a*normal.x+b*normal.z
       const tx=a-normal.x*dot,tz=b-normal.z*dot
       if(dot&&abs(tx)+abs(tz)>1e-8){
         next=footStep28(plan,s,x+tx,z+tz)
         if(next!==false){a=tx;b=tz}
       }
       if(next===false&&a&&b){
         next=footStep28(plan,s,x+a,z)
         if(next!==false)b=0
         else{
           next=footStep28(plan,s,x,z+b)
           if(next!==false)a=0
         }
       }
       // A blocked approach to a damaged wall is a resolved step too.
       // Falling back to the street controller can slip under its lintel.
       if(next===false){accepted=true;break}
     }
     accepted=true;s=next
     x+=a;z+=b
     if(!s)break
   }
   if(!accepted&&!this.inside)return
   this.inside=s
   if(!this.inactive)this.city?.occupants?.set(p,s,plan)
   this.hint=s?.id??plan.item.id
   const part=s&&plan.sections(s.floor)[s.wing]
   const ceiling=!part?Infinity:s.onStair?.21:max(0,part.hi-s.height-1.82)
   this.delta.x=x-p.x;this.delta.z=z-p.z
   this.delta.y=max(-g.lift,min(dy,ceiling-g.lift))
   return this.delta
 }
}
