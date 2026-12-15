import * as T from 'three'
import {gunzipSync} from 'fflate'
import packed from '../assets/kolo15.bin'

// Local-space sculpture. Geometry and crevice shading are baked offline, see research/sculpt15.py.
export function kolo15(root,[x,z,a],base){
 const data=gunzipSync(packed),head=new DataView(data.buffer,data.byteOffset,data.length)
 if(head.getUint32(0)!==0x4b313541)throw Error('Omladinsko kolo')
 let offset=4
 const take=(Type,n)=>{const part=new Type(data.buffer,data.byteOffset+offset,n);offset+=part.byteLength;return part}
 const levels=[]
 for(let j=0;j<3;j++){
   const [n,f]=take(Uint16Array,2),p=new Float32Array(take(Int16Array,n*3))
   for(let i=0;i<p.length;i++)p[i]*=.0001
   const normal=take(Int8Array,n*3),ao=take(Uint8Array,n),faces=take(Uint16Array,f*3),col=new Float32Array(n*3)
   const geo=new T.BufferGeometry()
   for(let i=0;i<n;i++){
      const y=p[i*3+1],shade=ao[i]/255*(1-.29*Math.exp(-9*y))*(.98+.03*Math.sin(p[3*i]*17+y*9))
      col.set([shade,shade*.986,shade*.943],3*i)
   }
   geo.setAttribute('position',new T.BufferAttribute(p,3))
   geo.setAttribute('normal',new T.BufferAttribute(normal,3,true))
   geo.setAttribute('color',new T.BufferAttribute(col,3))
   geo.setIndex(new T.BufferAttribute(faces,1));geo.computeBoundingSphere()
   levels.push(geo)
 }
 if(offset!==data.length)throw Error('Kolo · geometrija')
 const concrete=new T.MeshStandardMaterial({roughness:.85,vertexColors:true,color:0xf9f9f7})
 concrete.onBeforeCompile=sh=>{
   sh.vertexShader='varying vec3 castLocal;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncastLocal=position;')
   sh.fragmentShader='varying vec3 castLocal;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     vec3 stone=castLocal;
     float fleck=fract(dot(sin(floor(stone*192.0)),vec3(231.81,748.13,19.07)));
     float patina=sin(stone.x*63.+sin(stone.z*42.))*sin(stone.z*47.+stone.y*3.4);
     float seam=abs(stone.x-.382-.05*stone.z+.038*sin(5.*stone.y)+.006*sin(stone.y*74.));
     float hair=(1.-smoothstep(.0015,.0045,seam))*smoothstep(1.14,1.43,stone.y);
     diffuseColor.rgb*=.964+.055*fleck+.013*patina-.24*hair;
     diffuseColor.rgb-=vec3(.055,.045,.026)*smoothstep(.33,1.,patina)*smoothstep(.042,0.25,max(0.,.35-stone.y));`)
 }
 const statue=new T.Mesh(levels[0],concrete)
 statue.name='Omladinsko kolo · tri figure';statue.castShadow=statue.receiveShadow=true
 statue.position.set(x,base,z);statue.rotation.y=a
 root.userData.setTier15=n=>{statue.geometry=levels[n]}
 root.add(statue)
 return statue
}
