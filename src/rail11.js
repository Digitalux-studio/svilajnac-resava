import routes from './rail11.json'

// The town's branch and station sidings have railway=disused. OSM class
// describes their use, not a missing centreline. Keep the seven industrial
// ways too. Only short, spatially indexed runs are expanded into a tile.
export const trackRoutes=routes
const bins=new Map(),width=1.74
const {hypot,min,max,floor,ceil,round}=Math
const key=(x,z)=>floor(x/128)+','+floor(z/128)
for(const [index,t] of routes.entries()){
 const p=t.path
 const dirs=p.slice(1).map(([x,z],i)=>{
   const u=x-p[i][0],v=z-p[i][1],n=hypot(u,v)
   return [v/n,-u/n,n]
 })
 const normals=p.map((_,i)=>{
   if(i===0)return dirs[0]
   if(i===p.length-1)return dirs[i-1]
   const a=dirs[i-1],b=dirs[i],d=max(.65,1+a[0]*b[0]+a[1]*b[1])
   return [(a[0]+b[0])/d,(a[1]+b[1])/d]
 })
 let at=0
 for(let i=0;i<dirs.length;i++){
   const len=dirs[i][2]
   if(len<.001)continue
   const cuts=[0,len]
   for(const [lo,hi] of t.crossings){
     const margin=min(.75,(hi-lo)*.4)
     for(const edge of [lo,lo+margin,hi-margin,hi]){
       if(edge-at>.03&&edge-at<len-.03)cuts.push(edge-at)
     }
   }
   const crossed=s=>t.bridge||t.crossings.some(([l,h])=>l-.036<=s&&s<=h+.036)
   const plate=s=>t.bridge?1:t.crossings.some(([l,h])=>l+.07<s&&s<h-.07)?1:0
   function point(d){
     const f=d/len,a=normals[i],b=normals[i+1],q=p[i],r=p[i+1]
     return [q[0]+f*(r[0]-q[0]),q[1]+f*(r[1]-q[1]),
             a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1]),plate(at+d)]
   }
   cuts.sort((a,b)=>a-b)
   for(let m=1;m<cuts.length;m++){
     const from=cuts[m-1],delta=cuts[m]-from,n=ceil(delta/12.8)
     if(delta<.001)continue
     for(let j=0;j<n;j++){
       const l=from+delta*j/n,h=from+delta*(j+1)/n
       const a=point(l),b=point(h),id=key((a[0]+b[0])*.5,(a[1]+b[1])*.5)
       if(!bins.has(id))bins.set(id,[])
       bins.get(id).push({a,b,t,index,span:h-l,paved:crossed(at+(l+h)*.5)})
     }
   }
   at+=len
 }
}
// World-space strips use the same drape, surface and vertex buffers as
// asphalt. Height offsets compress over paved crossings. No extra nodes,
// texture samplers or physical barriers in roads and pedestrian paths.
export function layRail11(id,detail,pos,attr,idx,stamps){
 // Low apron on the track side of createRail's hall. Its edges follow
 // the nearest siding direction. Dimensions and wear are an approximation.
 if(id==='-4,5'){
   const n=attr.length
   for(const [u,v] of [[-45,3.6],[43,3.6],[43,12.93],[-45,12.93]]){
     pos.push(-400+.7195*u-.6945*v,.07,645+.6945*u+.7195*v)
   }
   attr.push(24,24,24,24);stamps.push(n)
   idx.push(n,n+2,n+1,n,n+3,n+2)
 }
 const runs=bins.get(id)
 if(!runs)return
 for(const {a,b,index,t,paved,span} of runs){
   // Slight offsets separate overlapping beds at mapped switches.
   const dz=index*.00058,dx=b[0]-a[0],dy=b[1]-a[1]
   function vertex(f,w,h){
     const x=a[0]+f*dx+(a[2]+f*(b[2]-a[2]))*w
     const z=a[1]+f*dy+(a[3]+f*(b[3]-a[3]))*w
     const cover=a[4]+f*(b[4]-a[4])
     pos.push(x,dz+h*(1-.407*cover),z)
   }
   function row(k,l,r,h,y=h,from=0,to=1){
     const n=attr.length
     vertex(from,l,h);vertex(to,l,h);vertex(to,r,y);vertex(from,r,y)
     attr.push(k,k,k,k);stamps.push(n)
     idx.push(n,n+1,n+2,n,n+2,n+3)
   }
   const shoulder=paved?1.35:width
   row(paved?21:20,-shoulder,shoulder,.074)
   if(!paved&&detail){
     row(20,-width-.216,-width,-.018,.074)
     row(20,width,width+.216,.074,-.018)
     const count=max(1,round(span/.70))
     const half=min(.21/count,.121/span)
     for(let j=0;j<count;j++){
       const mid=(j+.5)/count
       row(12,-1.31,1.31,.114,.114,mid-half,mid+half)
     }
   }
   // 1435 mm between inner faces. A shallow sloping iron section reads
   // from the side as well as from above. Tops remain at the far LOD.
   for(const u of [-.756,.756]){
     if(detail&&!paved){
       row(22,u-.068,u-.0385,.076,.164)
       row(22,u+.0385,u+.068,.164,.076)
     }
     row(t.disused?13:23,u-.0385,u+.0385,.164)
   }
 }
}
export const railSurface11=`
    else if(k==12.){
      float grain=texture2D(dirt,uv2*.93).r;
      float stain=abs(decal.x);
      float shoe=1.-smoothstep(.061,.092,abs(stain-.577));
      float edge=1.-.46*smoothstep(.74,.97,abs(decal.y));
      al=mix(vec3(.072,.048,.031),vec3(.212,.167,.126),smoothstep(.025,.131,grain))*edge;
      al=mix(al,vec3(.077,.062,.051),shoe);
      level=.79;
    }else if(k==13.||k==23.||k==22.){
      float oxide=texture2D(tar,uv2*.34).r;
      float cap=1.-smoothstep(.44,.87,abs(decal.x));
      float glaze=(k==22.?0.:(k==13.?.51:.94))*cap;
      al=mix(vec3(.098,.052,.032)*(.71+oxide*3.),vec3(.33,.32,.29),glaze);
      level=.71-.39*glaze-.09*wet;
    }else if(k==20.){
      float stone=texture2D(tar,uv2*.96).r;
      float dust=texture2D(dirt,uv2*.39).r;
      float grass=smoothstep(.76,1.,abs(decal.x));
      float rails=abs(abs(decal.x)-.435);
      vec2 gravel=mat2(.761,.649,-.649,.761)*p*16.;
      float footprint=max(fwidth(gravel.x),fwidth(gravel.y));
      vec2 grit=texture2D(nr,uv2*.96).rg-.5;
      gravel+=grit*1.55;
      gravel.x+=mod(floor(gravel.y),2.)*.5;
      float grain=phash(floor(gravel));
      vec2 chip=abs(fract(gravel)-.5);
      float edge=smoothstep(.32,.58,max(chip.x,chip.y)+min(chip.x,chip.y)*.23);
      float grading=mix(.94,(.62+.94*grain)*(1.-edge*.34),1.-smoothstep(.25,1.2,footprint));
      al=mix(vec3(.047,.044,.041),vec3(.216,.198,.173),smoothstep(.039,.238,stone));
      al*=grading*clamp(.69+1.68*dust,.75,1.14)*(1.-.22*wet);
      al=mix(al,vec3(.113,.109,.065),.56*grass);
      al*=.59+.41*smoothstep(.015,.142,rails);
      normalXZ=grit*.81;
      level=.96-.16*wet;
    }else if(k==24.){
      float apronGrain=texture2D(tar,uv2*.32).r;
      float joints=smoothstep(.959,.99,abs(fract(decal.y*22.)-.5)*2.);
      al=vec3(.176,.159,.141)*(.7+2.4*apronGrain)*(1.-joints*.34);
      float stripe=1.-smoothstep(.011,.019,abs(decal.x-.895));
      al=mix(al,vec3(.61,.5,.297),stripe*.87);
      level=.89-.18*wet;
    }else if(k==21.){
      float grain=texture2D(tar,uv2*.43).r;
      float gap=abs(abs(decal.x)-.56);
      al=vec3(.102,.10,.093)*(.72+grain*2.7)*(.19+.81*smoothstep(.029,.058,gap));
      level=.88-.22*wet;
    }
`

// Run once after all vegetation layers have been merged. Keep array
// indices stable for wire anchors and seeded scenery in neighbouring lots.
export function restoreRail11(data){
 data.rail=routes.map(r=>r.path.flat())
 // Two anonymous inferred footprints are directly on top of the yard.
 // Neither represents the station building. Preserve industrial sheds.
 data.buildings=data.buildings.filter(b=>b[0]!==-9494&&b[0]!==-9423)
 const test=new Map()
 for(const chunks of bins.values())for(const {a,b} of chunks){
   const u=b[0]-a[0],v=b[1]-a[1],sq=u*u+v*v
   for(let i=floor((min(a[0],b[0])-2)/128);i<=floor((max(a[0],b[0])+2)/128);i++)
   for(let j=floor((min(a[1],b[1])-2)/128);j<=floor((max(a[1],b[1])+2)/128);j++){
     const k=i*256+j
     if(!test.has(k))test.set(k,[])
     test.get(k).push([a[0],a[1],u,v,sq])
   }
 }
 const inside=(x,z)=>{
   const candidates=test.get(floor(x/128)*256+floor(z/128))
   if(!candidates)return false
   for(const [px,pz,u,v,sq] of candidates){
     const dx=x-px,dz=z-pz,f=max(0,min(1,(dx*u+dz*v)/sq))
     if((dx-u*f)**2+(dz-v*f)**2<2.25)return true
   }
   return false
 }
 for(const t of data.plants)if(t[2]>1.5&&inside(t[0],t[1]))t[2]=0
 for(const p of data.props)if(p[3]==='lamp'&&inside(p[0],p[1]))p[3]='removed'
}
