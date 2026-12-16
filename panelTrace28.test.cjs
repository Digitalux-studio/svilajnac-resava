'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const {createStructures,get,hero,layout28,otherGlass28,panes28,panelHit28,panelCut28}=require('./walkFixture28.cjs')

function through(p,side=1,range=.35){
 const k=side*range
 return [{x:p.x+k*p.nx,y:p.y+k*p.ny,z:p.z+k*p.nz},
   {x:-side*p.nx,y:-side*p.ny,z:-side*p.nz},range*2]
}
function check(hit,a,p,distance){
 assert.equal(hit?.item,a,'missing surface '+a.key+'/'+p.slot)
 assert.equal(hit.pane28,p.slot,'wrong surface '+a.key+'/'+p.slot)
 assert(Math.abs(hit.distance-distance)<.00001)
}

test('Independent glazing wins from both sides of its backing, then leaves the opening clear after breakage',t=>{
 let probes=0
 for(const key of [1082292215,398033592,'dome',397369133]){
   const city=createStructures(),a=get(key)
   for(const p of otherGlass28(a)){
     for(const side of [-1,1])check(city.trace(...through(p,side)),a,p,.35)
     city.glass.break(a.id,p.slot,true)
     for(const side of [-1,1]){
       assert.equal(city.trace(...through(p,side)),null,'backing '+key+'/'+p.slot)
       probes+=2
     }
   }
 }
 assert(probes>=220)
 t.diagnostic(probes+' intact and broken panel traces')
})

test('A recessed side pane does not open the jamb, other walls, or the same opening on another storey',()=>{
 const city=createStructures(),nis=get(1082292215),side=panes28(nis)[2]
 city.glass.break(nis.id,side.slot,true)
 const [o,d]=through(side)
 // NIS has 8 cm between the surveyed wall and the recessed side glass.
 // Crossing a jamb at either of those two planes still meets masonry.
 for(const sign of [-1,1]){
   const eye={x:o.x+side.width*.5+sign*.3,y:o.y,z:o.z}
   const h=city.trace(eye,{x:-sign*Math.SQRT1_2,z:Math.SQRT1_2},1)
   assert.equal(h?.item,nis)
   assert.equal(h.pane28,undefined)
   assert(Math.abs(h.distance-.27*Math.SQRT2)<.0001)
 }
 const sill=city.trace({...o,y:side.high+.025},d,.7)
 assert.equal(sill?.item,nis)
 assert(Math.abs(sill.distance-.27)<.0001)
 const rear=city.trace(o,d,20)
 assert.equal(rear?.item,nis)
 assert(Math.abs(rear.distance-14.51)<.0001)
 const dome=get('dome'),lower=panes28(dome)[6],upper=panes28(dome)[127]
 city.glass.break(dome.id,lower.slot,true)
 assert.equal(city.trace(...through(lower)),null)
 check(city.trace(...through(upper)),dome,upper,.35)
})

test('The two surveyed clubhouse volumes never hide an opposite wall or nearby unrelated obstruction',()=>{
 const city=createStructures(),club=get(398033592),p=panes28(club)[7]
 const [origin,direction]=through(p,1,1.58)
 city.glass.break(club.id,p.slot,true)
 const rear=city.trace(origin,direction,15)
 assert.equal(rear?.item,club)
 assert(rear.distance>10&&rear.distance<12)
 const [eye,dir,range]=through(p,-1)
 const neighbour={item:hero,distance:.32,normal:{x:1,y:0,z:0}}
 const fresh=createStructures()
 assert.equal(panelHit28(club,[p],eye,dir,range,fresh.glass,neighbour),neighbour)
})

test('The visible clubhouse openings clear their original timber and stone without deepening the nearby shop recess',()=>{
 const club=panes28(get(398033592))
 function removed(p,depth){
   const cut=panelCut28(p),x=p.x-p.nx*depth,z=p.z-p.nz*depth
   return cut.rows[0].planes.every(([u,v,k,h])=>x*u+z*v+p.y*h<=k)
 }
 // Depths from the original front doors, end doors and rear windows.
 for(const [slot,depth] of [[0,.2461],[1,.2405],[2,.1081],[8,.1202],[13,.1091]]){
   assert(removed(club[slot],depth),'stale backing '+slot)
   assert(!removed(club[slot],.30))
 }
 const shop=panes28(get(1082292215))[2]
 assert(removed(shop,-.08))
 assert(!removed(shop,.12))
})

test('A roof cap cannot reappear after a skylight breaks, and the room ceiling stays solid',()=>{
 for(const key of [380407103,397640762,397641186]){
   const city=createStructures(),a=get(key),p=otherGlass28(a).find(q=>q.roof)
   const [o,d]=through(p,1,1.12)
   check(city.trace(o,d,2.24),a,p,1.12)
   city.glass.break(a.id,p.slot,true)
   const ceiling=layout28(a).profile.tops.at(-1)
   const h=city.trace(o,d,5)
   assert.equal(h?.item,a)
   assert.equal(h.pane28,undefined)
   assert.equal(h.normal.y,1)
   assert(Math.abs(o.y+h.distance*d.y-ceiling)<.0001,'ceiling '+key)
 }
})

test('Distinct museum lights 18 cm apart remain separate surfaces in both directions',()=>{
 const city=createStructures(),a=get('museum'),back=panes28(a)[194],front=panes28(a)[259]
 const fromStreet=through(back),fromRoom=through(front,-1)
 check(city.trace(...fromStreet),a,front,.17)
 check(city.trace(...fromRoom),a,back,.17)
 city.glass.break(a.id,front.slot,true)
 check(city.trace(...fromStreet),a,back,.35)
})
