// All device presets share the same city, shaders, textures and view distances.
// Only Film adds the optional multisampling and indirect pass from the old High mode.
export const profiles21={
 full:{name:'Full HD',description:'Fiksna rezolucija do 1920 × 1080, bez automatskog smanjivanja.',limit:0},
 eco:{name:'Mirni FHD',description:'Ista Full HD slika. Početno ograničenje je 30 FPS.',limit:30},
 mobile:{name:'Telefon',description:'Poklapa se sa pikselima ekrana do Full HD. Zadržava senke i odraze.',limit:60},
 auto:{name:'Dinamički',description:'U pokretu po potrebi menja rezoluciju između 720p i 1080p. Detalji ostaju isti.',limit:0},
 balanced:{name:'720p',description:'Fiksno do 1280 × 720 za veći FPS. Slika je mekša, svi objekti ostaju.',limit:0},
 cinema:{name:'Filmski',description:'Full HD sa dodatnim osvetljenjem i efektima u pokretu. Zahtevnije za grafiku.',limit:60}
}
export const level21=profile=>profile==='cinema'?2:1
export const valid21=id=>Object.hasOwn(profiles21,id)
export function size21(w,h,dpr,profile,scale=1){
 w=Math.max(1,w);h=Math.max(1,h)
 const fit=Math.min(1920/Math.max(w,h),1080/Math.min(w,h))
 let ratio=fit
 if(profile==='balanced')ratio=fit*2/3
 if(profile==='mobile')ratio=Math.min(fit,Math.max(1,dpr||1))
 if(profile==='auto')ratio=fit*Math.max(2/3,Math.min(1,scale))
 return [Math.max(1,Math.round(w*ratio)),Math.max(1,Math.round(h*ratio))]
}
// Accumulate evidence for sustained misses, not a single driver pause.
// Only the explicitly selected Dynamic profile is allowed to change internal size.
const steps=[1, .875, .75, 2/3]
export class Governor21{
 constructor(){this.reset()}
 reset(index=0){this.step=index;this.wait=1.3;this.low=this.high=0;this.smooth=0}
 sample(dt,limit,active){
   if(!active||!(dt>0)||dt>.098){this.low=this.high=0;return}
   const target=1/(limit===30?30:60)
   this.smooth=this.smooth?this.smooth+(dt-this.smooth)*Math.min(1,dt*3):dt
   if((this.wait-=dt)>0)return
   this.low=this.smooth>target*1.16?this.low+dt:Math.max(0,this.low-2*dt)
   this.high=this.smooth<target*1.038?this.high+dt:Math.max(0,this.high-4*dt)
   const next=this.low>1.25?Math.min(steps.length-1,this.step+1):
     this.high>9?Math.max(0,this.step-1):this.step
   if(next===this.step)return
   this.reset(next);this.wait=3.75
   return steps[next]
 }
}
