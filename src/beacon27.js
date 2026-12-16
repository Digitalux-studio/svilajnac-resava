import * as T from 'three'

// One shared livery and one soft additive sprite for each active patrol.
export const road27={value:[new T.Vector4(),new T.Vector4()]}
let marks,flare
function paint(){
 const canvas=document.createElement('canvas')
 canvas.width=704;canvas.height=96
 const c=canvas.getContext('2d')
 const blue=c.createLinearGradient(0,0,0,96)
 blue.addColorStop(0,'#205092');blue.addColorStop(1,'#092b62')
 c.fillStyle=blue;c.fillRect(0,0,704,96)
 c.fillStyle='#87c9fa';c.fillRect(0,82,704,4)
 for(let x=0;x<704;x+=18)c.fillRect(x,88,9,5)
 c.fillStyle='#f2f7ff'
 c.textAlign='center';c.textBaseline='middle'
 c.font='900 78px Condensed, sans-serif'
 c.fillText('P O L I C I J A',352,45,520)
 for(const s of [1,-1]){
   c.save();c.translate(352+s*292,40);c.transform(s,0,.16*s,1,0,0)
   c.fillStyle='#84c7fb';c.fillRect(-23,-26,14,53)
   c.fillStyle='#f4c963';c.fillRect(0,-26,21,53)
   c.restore()
 }
 const tex=new T.CanvasTexture(canvas)
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 const g=new T.BufferGeometry()
 const pos=[],uv=[],index=[]
 function decal(x,y,z,w,h,c,s){
   const i=pos.length/3
   for(const [u,v] of [[0,0],[1,0],[0,1],[1,1]]){
     pos.push(x+c*w*(u-.5),y+(v-.5)*h,z-s*w*(u-.5))
     uv.push(u,v)
   }
   index.push(i,i+1,i+2,i+2,i+1,i+3)
 }
 for(const s of [1,-1])decal(s*.904,.608,.019,1.664,.224,0,s)
 decal(0,.849,2.182,.691,.096,1,0)
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index)
 return {g,tex}
}

function bloom(){
 const n=96,data=new Uint8Array(n*n*4)
 for(let i=0;i<n*n;i++){
   const x=2*(i%n+.5)/n-1,y=2*(Math.floor(i/n)+.5)/n-1
   const r=x*x+y*y
   const halo=.31*Math.exp(-4.65*r)+.62*Math.exp(-31*r)
   const core=.68*Math.exp(-y*y*470-x*x*3.1)
   data.set([255,255,255,Math.min(255,Math.round(255*(halo+core)*Math.max(0,1-r)))],4*i)
 }
 const tex=new T.DataTexture(data,n,n)
 tex.magFilter=tex.minFilter=T.LinearFilter
 tex.needsUpdate=true
 return tex
}

export function beacon27(car,materials){
 if(typeof document!=='undefined'){
   marks??=paint()
   const stripe=new T.Mesh(marks.g,new T.MeshBasicMaterial({map:marks.tex,alphaHash:true}))
   stripe.name='Oznaka na vratima';materials.push(stripe.material);car.add(stripe)
 }
 const light=new T.Sprite(new T.SpriteMaterial({
   map:flare??=bloom(),transparent:true,depthWrite:false,blending:T.AdditiveBlending
 }))
 light.name='Rotacija'
 light.scale.set(2.38,1.57,1);light.renderOrder=4
 car.add(light)
 const mild=typeof matchMedia!=='undefined'&&matchMedia('(prefers-reduced-motion: reduce)').matches
 return (u,alpha,time,road)=>{
   const cycle=mild?1:Math.sin(time*6.41)
   const blue=cycle>0
   const shape=mild?.26:.16+.84*Math.pow(Math.abs(cycle),.72)
   const intensity=u?shape*alpha:0
   const x=blue?-.396:.396
   light.visible=intensity>.001
   if(!light.visible)return 2
   const c=Math.cos(u.yaw),s=Math.sin(u.yaw)
   road.set(u.x+c*x+.14*s,u.z-s*x+.14*c,intensity,blue?1:0)
   light.position.set(x,1.633,.14)
   if(blue)light.material.color.setRGB(.029,.274,2.25)
   else light.material.color.setRGB(1.97,.044,.021)
   light.material.opacity=.59*intensity
   return blue?0:1
 }
}
