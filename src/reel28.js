import {clip28} from './clip28.js'
import {houseFilm28} from './houseFilm28.js'
import {town27} from './cityIndex27.js'
import {entranceView28} from './doorView28.js'

// The lens goes through a series of 4 s takes. Each point contains
// camera x/z/height, gaze x/z/height and zoom. Sky changes happen at cuts.
const takes=[
 ['Mara Resavkinja',1,[20.2,15.4,19.15,-1.5,1.3,1,1.05],[5.45,16.34,11.6,-.7,1.6,1.35,1.09]],
 ['Trg Stevana Sinđelića',1,[-78.4,151.66,23.4,-57.9,127.26,2,1.02],[-64.5,149.3,16.2,-57.9,127.26,2,1.07]],
 ['Kriva čaršija',1,[-52,92,2.46,-58,128,1.99,1.07],[-57.44,103.6,2.1,-58,125,2.4,1.14]],
 ['Resava',1,[-204,288.59,16.5,-145.2,337,2.1,1.12],[-181,297.53,11.5,-144.2,338,1.4,1.16]],
 ['Prirodnjački centar',1,[-295,248,20.8,-335,321,.4,1.09],[-318.7,254.1,29.3,-338,316,.81,1.16]],
 ['Dino park',1,[-297.5,289.8,2.32,-309.2,277.1,3.1,.91],[-301,285.9,2.98,-309.2,277.1,3.55,1.05]],
 ['Topoljar',1,[-148,499,32,-156,463,2,1.04],[-165,496,23,-158,462,2,1.12]],
 ['Gradski park',1,[-78.04,357.24,2.53,-66.86,368.81,1.41,1.22],[-74.72,364.4,1.51,-66.86,368.81,1.44,1.5]],
 ['Most na Moravi',1,[-3336.24,1017.61,1.72,-3410,1066,3.23,1.1],[-3355.04,1030.06,2.5,-3410,1066,3.75,1.12]],
 ['Kej',0,[-121.8,316.66,8.2,-142.3,339,1.1,.97],[-133.1,322.84,3.62,-143.9,337,1.32,1.09]],
 ['Mara Resavkinja',0,[4.7,8.6,1.36,.4,-.5,3.41,.96],[-1.61,8.2,2.63,.27,-.8,3.5,1.13]],
 ['Centar',0,[-66,151,13.5,-57.9,127,1.91,1.06],[-42,167,54,-57.9,127,.3,.97]]
]
const next=()=>new Promise(requestAnimationFrame)
const byId=id=>document.getElementById(id)
export async function record28(g,v,dialog,film){
 const scene=byId('subject28').value,house=scene==='house',wide=byId('shape28').value==='wide'
 const size=byId('shape28').value==='small'?720:1080
 const [width,height]=wide?[1920,1080]:[size,size*16/9]
 const sky=v.atmo.index,level=v.level,profile=v.profile,wet=g.wet
 const preview=byId('monitor28'),status=byId('report28')
 const paint=preview.getContext('2d',{alpha:false})
 preview.width=wide?512:288;preview.height=wide?288:512
 preview.hidden=false
 const clip=clip28(width,height,30)
 let label='',n=0,time=1
 const total=house?1127:120*takes.length
 function check(){
   if(!dialog.open||v.renderer.getContext().isContextLost())throw Error('Snimanje je prekinuto.')
   if(v.canvas.width!==width||v.canvas.height!==height)v.renderer.setDrawingBufferSize(width,height,1)
   v.camera.aspect=width/height
   v.hcam.aspect=width/height;v.hcam.updateProjectionMatrix()
 }
 async function take(){
   const encoded=clip.push(v.canvas)
   if(!(n%5)){
     paint.drawImage(v.canvas,0,0,preview.width,preview.height)
     status.textContent=label+'   ·   '+Math.min(99,Math.floor(n*100/total))+'%'
   }
   n++
   await encoded
   await next()
 }
 try{
   v.clear();v.setLevel(size===720?1:2,size===720?'full':'cinema');v.setFilm(true)
   g.wet=false
   if(v.atmo.index!==1)await v.atmo.sky(1)
   if(house){
     const city=town27()
     g.reset('disaster',entranceView28(city.items[city.lookup.get(397685200)]))
     g.p.pitch=-.058;g.viewMode=0
     for(let j=0;j<12;j++){
       check();g.tick(1/60)
       v.update(1/60,time+=1/60,false);await next()
     }
     let steps=0
     for(const tick of houseFilm28(g,s=>{label=s})){
       if(++steps%2)continue
       check();v.update(1/30,time+=1/30,false);await take()
     }
   }else{
     g.reset('walk');g.viewMode=0;g.sway=g.kick=0
     v.externalCamera=true
     function draw([x,z,h,X,Z,H,zoom],dt){
       check()
       Object.assign(g.p,{x,z,y:h,angle:Math.atan2(x-X,z-Z),pitch:Math.atan2(H-h,Math.hypot(x-X,z-Z))})
       v.camera.zoom=zoom;g.t+=dt;g.traffic=g.trafficModel.update(g.t,dt,g,v.level)
       v.update(dt,time+=dt,false)
     }
     for(const [name,hour,from,to] of takes){
       check();label=name
       if(v.atmo.index!==hour)await v.atmo.sky(hour)
       v.forceCity12=true;g.solids.sync(from[0],from[1]);g.syncPlayer();g.world.step()
       for(let j=0;j<14||j<80&&v.city.pending;j++){
         draw(from,j?.016:0);await next()
       }
       for(let j=0;j<120;j++){
         const f=j/119,k=f*(.72+.28*f*(3-2*f))
         draw(from.map((a,i)=>a+(to[i]-a)*k),1/30)
         await take()
       }
     }
   }
   return await clip.finish()
 }finally{
   clip.close();g.held={};g.tap=false;g.wet=wet
   v.externalCamera=false;v.camera.zoom=1;v.setLevel(level,profile);v.setFilm(film)
   if(v.atmo.index!==sky)await v.atmo.sky(sky)
 }
}
