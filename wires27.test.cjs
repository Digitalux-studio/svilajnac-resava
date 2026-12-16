'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {buildSync}=require('esbuild')
const {outputFiles}=buildSync({stdin:{resolveDir:__dirname,contents:[
 "export {data,ground,overhead} from './src/layout.js'",
 "export {createFurniture} from './src/furniture.js'",
 "export {TextureLoader,Texture} from 'three'"
].join('\n')},platform:'node',target:'node22',format:'cjs',
 bundle:true,write:false,loader:{'.bin':'binary','.webp':'empty','.png':'empty','.jpg':'empty'}})
const mod={exports:{}}
new Function('module','require',outputFiles[0].text)(mod,require)
const {data,overhead,ground,TextureLoader,Texture,createFurniture}=mod.exports
const {abs,sin,cos,hypot,max,min}=Math
const original=TextureLoader.prototype.load
TextureLoader.prototype.load=()=>new Texture()
const furn=createFurniture()
TextureLoader.prototype.load=original
const poles=[],wires=[]
data.props.forEach(([x,z,a,k,w],seed)=>{
 if(k!=='wire'&&k!=='pole')return
 const o={x,z,a,k,w,seed,y:ground(x,z)+.05,lines:overhead[seed]?.[0]??2,arm:overhead[seed]?.[1]||0}
 if(k==='wire')wires.push(o)
 else poles.push(o)
})

// Independent full-map search, including posts across tile boundaries.
const anchors=new Map()
function nearest(w,dir){
 const x=w.x+dir*w.w*.5*cos(w.a),z=w.z-dir*w.w*.5*sin(w.a)
 const near=poles.filter(p=>(x-p.x)**2+(z-p.z)**2<=.25**2)
 assert.equal(near.length,1,'ambiguous span '+w.seed)
 return near[0]
}
function point(attr,i,n=1){
 const p=[0,0,0]
 for(let j=0;j<n;j++){
   p[0]+=attr.getX(i+j*2)/n
   p[1]+=attr.getY(i+j*2)/n
   p[2]+=attr.getZ(i+j*2)/n
 }
 return p
}
function socket(w,p,v){
 const sign=sin(p.a)*sin(w.a)+cos(p.a)*cos(w.a)<0?-1:1
 const side=v*sign,low=abs(v)<.3
 if(!anchors.has(p))anchors.set(p,new Set())
 anchors.get(p).add(side)
 return [p.x+side*sin(p.a),p.y+(low?5.22:6.032),p.z+side*cos(p.a)]
}
function delta(p,q){return hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])}
test('each rendered span meets the actual post at either end, including sloping and turning roads',()=>{
 assert.equal(wires.length,1383)
 let worst=0,ends=0,old=0,slope=0
 for(const w of wires){
   const offsets=w.lines===3?[-.338,.338,-.208,.208]:w.lines<=1?[.338]:[-.338,.338]
   const a=nearest(w,-1),b=nearest(w,1)
   if(abs(w.y-a.y)>.5)old++
   if(abs(w.y-b.y)>.5)old++
   if(w.seed===3858)assert(abs(b.y-a.y)>3)
   slope=max(slope,abs(b.y-a.y))
   for(const d of [1,2]){
     const mesh=furn.build([w],d)
     assert.equal(mesh.children.length,1)
     const g=mesh.children[0].geometry,attr=g.attributes.position
     const count=d===1?4:min(20,max(4,Math.ceil(w.w/3.1)))
     const stride=d===1?4:8,n=d===1?1:3
     assert.equal(attr.count,offsets.length*count*stride)
     for(let j=0;j<offsets.length;j++){
       const i=j*count*stride,offset=offsets[j]
       const left=socket(w,a,offset),right=socket(w,b,offset)
       const start=point(attr,i,n),end=point(attr,i+(count-1)*stride+1,n)
       const error=max(delta(left,start),delta(right,end))
       assert(error<.00045,'span '+w.seed+' detail '+d+' offset '+offset+' misses by '+error)
       worst=max(worst,error);ends+=2
       const k=Math.floor(count/2),t=k/count,mid=point(attr,i+k*stride,n)
       const sag=left[1]*(1-t)+right[1]*t-mid[1]
       assert(abs(sag-min(1.02,.03*w.w)*4*t*(1-t))<.00003)
     }
     g.dispose()
   }
 }
 assert.equal(old,319)
 console.log({wires:wires.length,poles:poles.length,ends,worst,slope,old})
})

test('post sockets exist at every used height and side even in the adjacent far tile',()=>{
 for(const w of wires){
   for(const end of [-1,1]){
     const p=nearest(w,end)
     for(const v of w.lines===3?[-.338,.338,-.208,.208]:w.lines<=1?[.338]:[-.338,.338])socket(w,p,v)
   }
 }
 let added=0,checks=0
 for(const [p,sides] of anchors){
   if(p.lines!==3&&sides.has(.208))added++
   for(const d of [0,1,2]){
     const group=furn.build([p],d)
     const attr=group.children[0].geometry.attributes.position
     for(const side of sides){
       const low=abs(side)<.3,r=low?.052:.044
       const x=p.x+side*sin(p.a),z=p.z+side*cos(p.a)
       let top=0,bottom=0
       const far=!low&&d===0
       for(let i=0;i<attr.count;i++){
         const radial=hypot(x-attr.getX(i),z-attr.getZ(i))
         const y=attr.getY(i)-p.y
         if(abs(radial-r)<.00045&&abs(y-(low?5.249:6.056))<.00002)top++
         if(abs(radial-(far?0:r))<.00045&&abs(y-(low?5.085:5.77))<.00002)bottom++
       }
       assert(top>=3&&bottom>=(far?2:3),'missing fitting '+p.seed+' detail '+d+' side '+side)
       checks++
     }
     for(const m of group.children)m.geometry.dispose()
   }
 }
 assert.equal(added,7)
 console.log({used:anchors.size,checks,added})
})
