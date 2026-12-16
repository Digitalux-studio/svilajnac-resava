// Streamed facades, signs and store windows retain their shared draw calls.
// A parcel owns contiguous *vertex* ranges (including all LOD index orders).
// Only affected ranges are backed up and uploaded. The originals are put
// back byte-for-byte when the player leaves a room or starts a fresh game.
import {tip27,restore27,buckle27} from './fracture27.js'
import {interiorDisplay27} from './roomShell27.js'
import {furnish27} from './roomProps27.js'
import {cutMesh27} from './cutMesh27.js'
import {parkedKey} from './cityIndex27.js'
import {repaintDamage12} from './damageView12.js'
const singles={mary:'mary',stevan:'stevan',dome:'dome',prestige:'prestige',church:'church',museum:'museum',town:'town',
 fountain:'fountain',jet:'jet',rail:397369133,nis18:1082292215,plaza18:397369088,kultura14:397300820,topoljar13:397308359,zmaj13:397317276,stadium:398033592}
const {min,max}=Math
function upload(a,i,n){
 // Off-screen edits may queue for many frames. Bound pending WebGL uploads.
 const ranges=a.updateRanges
 if(ranges.length>=12){
   let end=i+n
   for(const r of ranges){i=min(i,r.start);end=max(end,r.start+r.count)}
   a.clearUpdateRanges();n=end-i
 }
 a.addUpdateRange(i,n);a.needsUpdate=true
}
function shade(part,strength){
 const color=part.node.geometry.attributes.color
 if(!color||color.itemSize!==3)return
 const {start,end}=part
 if(!part.paint)part.paint=color.array.slice(start,end)
 const source=part.paint,scale=1-strength*.61
 for(let i=0;i<source.length;i++)color.array[start+i]=source[i]*scale
 upload(color,start,end-start)
}
function deform(part,f,a,hit,drivers){
 const {node,start,end}=part
 if(start==null)return tip27(part,a,hit,f)
 const attr=node.geometry.attributes.position,pos=attr.array
 const original=part.saved??=pos.slice(start,end)
 if(f>=1){
   // All triangles become degenerate, including the depth and shadow passes.
   pos.fill(0,start,end);part.delay=part.panels=part.attachments=null
 }else buckle27(part,a,hit,f,original,pos,drivers)
 upload(attr,start,end-start)
}
function restore(part){
 part.cut?.dispose()
 part.cut=part.plan=part.attempted=undefined
 const {node,saved,paint,start,end}=part
 if(start==null){
   if(part.dented){repaintDamage12(node,null);part.dented=false}
   if(saved)restore27(node,saved)
 }else{
   const attrs=node.geometry.attributes
   for(const [src,attr] of [[saved,attrs.position],[paint,attrs.color]])if(src){
     attr.array.set(src,start);upload(attr,start,end-start)
   }
 }
 part.saved=part.paint=part.panels=part.attachments=part.delay=part.base=undefined
}
export function cityWear27(scene){
 const bindings=new Map(),modified=new Set(),moving=new Map()
 const openings=new Set(),activeRooms=new Map(),born=new WeakMap()
 let time=0
 let rooms
 function prime(){rooms??=interiorDisplay27(scene,furnish27)}
 const byNode=new WeakMap()
 let state,revision=0,indexed=false,linking=false,stamp=0
 function link(node,key,start,end){
   if(key==null||start!=null&&start>=end)return
   let group=bindings.get(key)
   if(!group)bindings.set(key,group=new Set())
   const part={node,key,start,end}
   group.add(part)
   const links=byNode.get(node)
   if(links)links.push(part)
   else byNode.set(node,[part])
   if(state&&!linking){
     const id=state.lookup.get(key)
     if(id!=null&&state.hp[id]!==100)apply(part,state.items[id],1)
   }
 }
 function apply(part,a,f){
   const health=state.hp[a.id]
   if(part.start==null&&a.kind===2&&health>0){
     const amount=1-health*.01
     repaintDamage12(part.node,{damage:amount,dents:[amount*.57,amount*.75,amount,amount*.36]})
     part.dented=true
   }
   if(part.start!=null&&(part.last!==health||!modified.has(part))&&health>0)shade(part,(1-health*.01)*(a.kind?1:.41))
   if(!health){
     if(part.cut){
       if(f>=1){part.cut.dispose();part.cut=null}
       else part.cut.before()
     }
     openings.delete(part);part.plan=null
     const animation=moving.get(a.key)
     deform(part,f,a,f<1?animation.hit:null,animation?.drivers)
     part.cut?.follow()
   }else{
     const plan=state.holes?.get(a.id)
     if(plan&&part.plan!==plan){
       part.cut?.dispose();part.cut=null;part.attempted=false
       part.plan=plan;openings.add(part)
     }
   }
   part.last=health;modified.add(part)
 }
 function track(node){
   if(!indexed||byNode.has(node))return
   if(node.userData.owner27!=null)link(node,node.userData.owner27)
   const ranges=node.geometry?.userData.lots27
   if(ranges)for(let i=0;i<ranges.length;i+=2)link(node,ranges[i],i?ranges[i-1]:0,ranges[i+1])
 }
 function detach(node){
   const links=byNode.get(node)
   if(!links)return
   for(const part of links){
     part.cut?.dispose();part.cut=part.plan=null;openings.delete(part)
     modified.delete(part)
     const set=bindings.get(part.key)
     set.delete(part)
     if(!set.size)bindings.delete(part.key)
   }
   byNode.delete(node)
 }
 function staticPlace(place){
   const key=singles[place.k]
   if(key!=null)place.model.userData.owner27=key
 }
 function car(node,seed){node.userData.owner27=parkedKey(seed)}
 function update(g,dt,shards){
   const next=g.disaster?.structures||null
   if(!next&&!state)return false
   let refresh=false
   time+=Math.max(0,dt||0)
   const newRoom=next!==state
   if(newRoom){
     rooms?.cancel()
     for(const part of modified)restore(part)
     if(modified.size)refresh=true
     modified.clear();moving.clear();openings.clear();state=next;revision=stamp=0
   }
   if(state&&!indexed){indexed=linking=true;scene.traverse(track);linking=false}
   if(state&&state.revision!==revision){
     stamp=state.changesAfter(stamp,id=>{
       const a=state.items[id],list=bindings.get(a.key)
       const silent=newRoom||state.historical?.has(id)
       const plan=state.holes?.get(id)
       if(plan&&!born.has(plan))born.set(plan,silent?time-14:time)
       if(!list)return
       const h=state.hp[id]
       for(const part of list){
         if(part.last===h&&modified.has(part))continue
         if(h||silent||moving.size>=7||(g.p.x-a.x)**2+(g.p.z-a.z)**2>115*115)apply(part,a,1)
         else{
           if(!moving.has(a.key))moving.set(a.key,{a,t:0,hit:state.point(a)})
           part.last=0
           modified.add(part)
         }
         refresh=true
       }
     })
     revision=state.revision
   }
   activeRooms.clear()
   for(const [key,r] of moving){
     r.t+=max(dt||0,0)
     if(!r.a.kind&&!r.drivers)r.drivers=shards?.drivers?.(r.a,r.hit)
     const t=min(1,r.t/(r.a.kind===2?.145:r.a.kind===1?.74:min(1.66,.86+r.a.h*.031)))
     const list=bindings.get(key)
     const m=rooms?.live.get(key)
     if(m&&list&&t<.96){
       m.userData.falling=r.hit
       m.userData.progress=t
       activeRooms.set(m.userData.plan,m.userData.coarse?60**2:0)
     }
     if(list)for(const part of list)apply(part,r.a,t*t)
     if(t===1||!list){moving.delete(key);refresh=true}
   }
   // Cut all material layers of a parcel together, including original
   // signs and glass. Keep distant lots on the cheaper shaded LOD.
   let processing
   for(const part of openings){
     const {point:p,earlier:q}=part.plan
     const d=min((g.p.x-p.x)**2+(g.p.z-p.z)**2,q?(g.p.x-q.x)**2+(g.p.z-q.z)**2:Infinity)
     if(d>159**2&&part.attempted){
       part.cut?.dispose();part.cut=null;part.attempted=false;refresh=true
     }else if(d<131**2&&!part.attempted&&(processing==null||part.plan===processing)){
       processing=part.plan
       part.attempted=true
       part.cut=cutMesh27(part,part.plan)
       refresh=true
     }else part.cut?.lod()
     if(part.cut)activeRooms.set(part.plan,d)
   }
   const orbs=g.disaster?.orbs
   if((activeRooms.size||orbs?.length)&&!rooms)prime()
   rooms?.step(activeRooms,dt,born,time)
   rooms?.prepare(state,orbs,g.p)
   if(refresh)scene.userData.filmChanged=true
   return refresh
 }
 return {track,detach,staticPlace,car,update,bindings,moving,modified,prime,get rooms(){return rooms},get active(){return indexed}}
}
