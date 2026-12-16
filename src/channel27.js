import * as T from 'three'

// Short, silent in-engine broadcast shared by the CRT and flat sets.
// The decoder and video texture exist only while a viewer has tuned in.
// A local Blob also makes seeking work with the PWA cache offline.
export class Channel27{
 constructor(uniforms,feedback){
   this.u=uniforms
   this.feedback=feedback
   this.screens=[]
   this.active=false
   this.paused=false
 }
 load(screens){
   this.stop()
   this.screens=screens
 }
 get available(){return this.screens.length>0}
 async toggle(){
   if(this.active){this.stop();return}
   if(!this.available)return
   const src=document.querySelector('meta[name="kanal27"]')?.content
   if(!src)return
   const controller=this.controller=new AbortController()
   const video=this.video=document.createElement('video')
   video.muted=video.defaultMuted=video.playsInline=video.loop=true
   video.disablePictureInPicture=true
   this.active=true
   try{
     if(src.startsWith('data:'))video.src=src
     else{
       const data=await fetch(src,{signal:controller.signal})
       if(!data.ok)throw Error('Kanal 27')
       const blob=await data.blob()
       if(this.video!==video)return
       this.url=URL.createObjectURL(blob)
       video.src=this.url
     }
     const tx=this.texture=new T.VideoTexture(video)
     tx.generateMipmaps=false
     this.u.feed27.value=tx
     video.onerror=()=>this.failed(video)
     if(!this.paused)await video.play()
   }catch{
     if(this.video===video&&!this.paused)this.failed(video)
   }
 }
 failed(video){
   if(this.video!==video)return
   this.stop()
   this.feedback?.('Kanal 27 trenutno nema signal')
 }
 pause(pause){
   this.paused=pause
   const v=this.video
   if(!v?.src)return
   if(pause)v.pause()
   else v.play().catch(()=>{if(!this.paused)this.failed(v)})
 }
 tick(p,t){
   const u=this.u,light=u.screen27.value
   u.clock27.value=t
   if(!this.available||!this.active||!(this.video?.readyState>=2)){
     light.w=0;return
   }
   let near=Infinity
   for(const s of this.screens){
     const d=(s.x-p.x)**2+(s.z-p.z)**2
     if(d<near){near=d;light.set(s.x,s.y,s.z,1)}
   }
 }
 stop(){
   this.active=false
   this.u.screen27.value.w=0
   this.u.feed27.value=null
   this.controller?.abort()
   if(this.video){
     this.video.onerror=null
     this.video.pause();this.video.removeAttribute('src');this.video.load()
     this.texture?.dispose()
     if(this.url)URL.revokeObjectURL(this.url)
   }
   this.controller=this.video=this.url=this.texture=null
 }
}

export const channelLight27=`
 if(screen27.w>0.){
   vec3 toTv=screen27.xyz-p;
   float pulse=.9+.075*sin(12.94*clock27)+.022*sin(31.18*clock27);
   light+=pulse*vec3(.137,.217,.337)*(.21+.79*max(0.,dot(n,normalize(toTv))))/(.31+dot(toTv,toTv));
 }`
export const channelFace27=`
 if(tag==18.){
   vec2 v=paint.rg;
   float tube=paint.b;
   float facing=abs(dot(n,normalize(cameraPosition-p)));
   vec3 tint=vec3(.018,.029,.041)+(.37+.53*fleck)*pow(1.-facing,2.)*vec3(.128,.167,.194);
   result=tint*(.46+light);
   if(screen27.w>0.){
     vec2 d=v-.5;
     v+=tube*.067*d*dot(d,d);
     v.y=.5+(v.y-.5)*(1.+.369*tube);
     vec3 show=texture2D(feed27,clamp(v,.004,.996)).rgb;
     float pixel=1.-smoothstep(.003,.015,fwidth(v.y));
     float scan=1.-tube*pixel*.16*(.5+.5*sin(v.y*652.));
     float safe=smoothstep(0.,.021,min(min(v.x,1.-v.x),min(v.y,1.-v.y)));
     result+=pow(show,vec3(2.2))*scan*safe*1.42;
   }
 }`
