import * as T from 'three'
const {min,max,floor,ceil,abs}=Math

// Per-open-floor light atlas. Stamp local analytic penumbrae at construction
// time instead of rendering another shadow pass for each small fixture.
// Red = contact occlusion, green = area lighting, blue = smoke staining.
export function roomShade27(a,storeys,coarse){
 const w=max(.5,a.r-a.l)+.8,d=max(.5,a.b-a.t)+.8
 const width=coarse?32:min(216,max(24,ceil(w*8.5)))
 const rows=coarse?32:min(216,max(24,ceil(d*8.5)))
 const x0=a.l-.4,z0=a.t-.4,sx=width/w,sz=rows/d
 const n=max(1,storeys.size)
 const data=new Uint8Array(width*rows*4*n)
 const map=new T.DataTexture(data,width,rows*n)
 map.minFilter=map.magFilter=T.LinearFilter
 map.needsUpdate=true
 const bounds=new T.Vector4(x0,z0,1/w,1/d)
 const list=Array.from(storeys)
 let offset=0
 function level(k){offset=width*rows*list.indexOf(k)}
 function stamp(x,z,u,v,hw,hd,radius,channel,amount){
   if(!n)return
   const dx=abs(u)*hw+abs(v)*hd+radius,dz=abs(v)*hw+abs(u)*hd+radius
   const s=max(0,floor((x-dx-x0)*sx)),f=min(width,ceil((x+dx-x0)*sx))
   const t=max(0,floor((z-dz-z0)*sz)),b=min(rows,ceil((z+dz-z0)*sz))
   const inv=1/(radius*radius)
   for(let j=t;j<b;j++){
     const p=(j+.5)/sz+(z0-z)
     let index=(offset+j*width+s)*4+channel
     for(let i=s;i<f;i++,index+=4){
       const q=(i+.5)/sx+(x0-x),a=max(0,abs(u*q+v*p)-hw),c=max(0,abs(u*p-v*q)-hd)
       const k=1-(a*a+c*c)*inv
       if(k>0)data[index]=max(data[index],floor(amount*k*k))
     }
   }
 }
 function shadow(e,from,to,thick=.15,depth=0,power=166){
   const k=(from+to)/2
   stamp(e.x+e.u*k+(e.nx||0)*depth,e.z+e.v*k+(e.nz||0)*depth,
     e.u,e.v,(to-from)*.5,thick*.5,.57,0,power)
 }
 function shade27(x,z,u,v,w,d){
   stamp(x,z,u,v,w*.49,d*.5,.35,0,197)
 }
 function lamp(x,z){stamp(x,z,1,0,.082,.082,3.47,1,227)}
 function smoke(x,z,w){stamp(x,z,1,0,.24,.24,w*1.83,2,250)}
 function window(x,z){stamp(x,z,1,0,.49,.42,3.29,3,250)}
 return {bounds,n,data,map,shadow,shade27,level,lamp,smoke,window}
}
