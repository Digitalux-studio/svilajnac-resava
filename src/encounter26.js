// Story-only encounters with anonymous adult pedestrians. The recurring cast,
// children, seated visitors and mission characters never enter this list.
const {sin,cos,hypot}=Math
function facing(g,a,limit,loot=false){
 const p=g.p,x=a.x-p.x,z=a.z-p.z,d=hypot(x,z)
 if(d>limit||d<.01||!loot&&-(sin(p.angle)*x+cos(p.angle)*z)<d*(d<2?.4:.91))return Infinity
 return g.ray({x:p.x,y:1,z:p.z},{x:x/d,y:0,z:z/d},d)<d-.25?Infinity:d
}
export function nearbyLoot(g){
 if(!g.story?.active||g.driving||!g.encounters26)return null
 for(const a of g.encounters26.values())if(a.down!=null&&!a.taken&&g.t-a.down<22&&facing(g,a,2.75,true)<Infinity)return a
 return null
}
export function encounter(g,action){
 const story=g.story
 if(!story?.active||g.mode!=='free'||g.driving)return false
 const records=g.encounters26??=new Map()
 if(action==='take'){
   const loot=nearbyLoot(g)
   if(!loot)return g.info('Nema novca u blizini.')
   const amount=110+Math.abs(loot.id%19)*35
   if(story.earn(g,amount)){
     loot.taken=true;story.offense(g,1);story.say(g,'+'+amount+' RSD  ·  Prijavljena krađa',3);return true
   }
   return false
 }
 if(g.t<(g.encounterAt26||0))return false
 const fight=action==='brawl'
 let target,best=Infinity
 for(const a of g.neighbors||[]){
   if(!a.track||a.child||a.seated||a.alpha<.26||records.get(a.id)?.down!=null)continue
   const d=facing(g,a,fight?2.35:13)
   if(d<best){target=a;best=d}
 }
 if(!target){g.info(fight?'Nema prolaznika nadohvat ruke.':'Nema prolaznika ispred tebe.');return false}
 const a=records.get(target.id)||{id:target.id,count:0}
 g.encounterAt26=g.t+.39;g.swing26=g.t
 Object.assign(a,{x:target.x,z:target.z,yaw:target.yaw,hit:g.t})
 a.count++
 if(a.count>=2){
   a.down=g.t;a.dead=!fight
   story.say(g,(fight?'Nokaut':'Smrt prolaznika')+'  ·  Priđi i uzmi novac uz G.',3.5)
 }
 records.set(a.id,a)
 g.play(fight?'hit':'pulse')
 g.emit('shake',fight?.08:.03)
 story.offense(g,fight?1:2)
 return true
}
export function poseEncounter(g,a){
 const state=g.story?.active&&g.encounters26?.get(a.id)
 if(!state){a.down26=a.hit26=-1;return}
 const age=g.t-state.hit
 a.hit26=age<.48?age:-1
 if(state.down==null)return
 if(!state.dead&&age>28){g.encounters26.delete(a.id);a.down26=-1;a.speed=a.track.speed;return}
 a.x=state.x;a.z=state.z;a.yaw=state.yaw
 a.speed=a.motion=a.run=0;a.action=null;a.down26=age
 a.alpha=Math.max(0,Math.min(1,(4-age)*1.8))
}
