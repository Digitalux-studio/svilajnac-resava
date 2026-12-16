// Fixed world-space stairwells used by both simulation and render adapters.
// The street game only decodes the few records of the nearby building.
// Placement, aisle clearance and footprint intersection run in makeStairs28.
import records from '../data/stairs28.bin'
import {profile27} from './floorPlan27.js'
const {cos,sin,PI,min,max,abs,round,ceil,floor,sqrt}=Math
const data=new DataView(records.buffer,records.byteOffset,records.byteLength)
const stride=16
const count=records.byteLength/stride
const point=(r,x,t,y)=>({x:r.x+x*r.u-(t-r.b)*r.v,z:r.z+x*r.v+(t-r.b)*r.u,y})
export function stairCorners28(r,margin=0){
  const a=r.a+margin,b=r.b+margin
  const x=r.x,z=r.z,l=a*r.u,m=a*r.v,n=b*r.v,q=b*r.u
  return [[x-l+n,z-m-q],[x+l+n,z+m-q],[x+l-n,z+m+q],[x-l-n,z-m+q]]
}

// A stack has one shaft but may have a tall shop below much shorter flats.
// Fit the riser count separately to each flight. Approximate a 63 cm stride:
// 2 * rise / n + run / (n - 1) = .63. The landing is the final tread.
function countRisers(rise,run){
  const total=.63+2*rise+run
  const n=round((total+sqrt(total*total-5.04*rise))/1.26)
  return max(ceil(rise/.19),min(floor(rise/.137),n))
}

// The offline placement pass decodes its candidate bytes here too, so
// clearance checks include the same angle and centimetre quantisation.
export function flight28(a,p,i,records,data){
  const floor=records[i+2],flags=records[i+3],parts=records[i+4]
  const side=flags&2?1:-1,straight=!!(flags&1)
  const lo=p.tops[floor]+(floor?.021:0),hi=p.tops[floor+1]+.021
  const turn=records[i+6]*.01,apron=records[i+7]*.01,run=data.getUint16(i+8,true)*.01
  const angle=data.getUint16(i+14,true)*(PI/32768),u=cos(angle),v=sin(angle)
  const well={x:a.x+data.getInt16(i+10,true)*.005,z:a.z+data.getInt16(i+12,true)*.005,
    u,v,a:records[i+5]*.01,b:(run+turn)*.5}
  const width=well.a,L=2*well.b
  const lane=straight?0:side*width*.5
  const loc=(x,t,h)=>point(well,x,t,h)
  const rect=(x,t,w,d)=>{const center=loc(x,t);return {x:center.x,z:center.z,u,v,a:w,b:d}}
  const clear=rect(0,straight?well.b:well.b-apron*.5,width,well.b+(straight?apron:apron*.5))
  const lowerApproach=rect(lane,-apron*.5,straight?width:width*.5,apron*.5)
  const upperApproach=rect(-lane,straight?L+apron*.5:-apron*.5,straight?width:width*.5,apron*.5)
  const start=loc(lane,-apron*.56,lo)
  const end=loc(-lane,straight?L+apron*.56:-apron*.56,hi)
  const mid=(lo+hi)/2,t=run+turn*.5
  const path=straight?[start,loc(0,0,lo),loc(0,L,hi),end]:
     [start,loc(lane,0,lo),loc(lane,run,mid),loc(lane,t,mid),
      loc(-lane,t,mid),loc(-lane,run,mid),loc(-lane,0,hi),end]
  return {well,clear,lowerApproach,upperApproach,start,end,path,floor,side,lo,hi,mid,
    wing:parts&15,upperWing:parts>>4,lobe:(flags>>4)&1,
    above:!!(flags&4),below:!!(flags&8),straight,run,turn,apron,
    n:countRisers((hi-lo)/(straight?1:2),run),type:p.kind,seed:a.id*157}
}

// The door and the stair reservation are solved together before packaging.
// The second argument is accepted for layout builders which pass their entry.
export function stairs28(a,door){
  if(!a||a.kind||!Number.isInteger(a.id))return []
  let l=0,h=count
  while(l<h){
    const j=(l+h)>>>1
    if(data.getUint16(j*stride,true)<a.id)l=j+1
    else h=j
  }
  const list=[]
  let p
  for(let i=l*stride;i<records.byteLength&&data.getUint16(i,true)===a.id;i+=stride){
    p??=profile27(a)
    list.push(flight28(a,p,i,records,data))
  }
  return list
}

// null: normal room floor. false: guard or an inaccessible side of the shaft.
// Otherwise return the continuous sole elevation relative to ground at the
// building centre. Supply the previous elevation when moving; this resolves
// stacked flights on identical XZ, even half way round the landing.
export function stairAt28(flights,floor,x,z,radius=.215,previousY){
  let occupied=false,best=.28,result
  const rail=radius+.055
  for(const s of flights){
    const above=floor===s.floor+1
    if(!above&&floor!==s.floor)continue
    const r=s.well,dx=x-r.x,dz=z-r.z
    const off=dx*r.u+dz*r.v,width=abs(off)
    if(width>r.a+rail)continue
    const t=dz*r.u-dx*r.v+r.b,L=r.b*2
    if(t < -rail || t > L+rail)continue
    if(width>=r.a-rail)return false
    if(!s.straight&&width<rail&&t<=s.run+rail)return false
    if(!s.straight&&t>=L-rail)return false
    // Deck guard across the unused half. The lane next to it remains
    // open on an intermediate floor with matching flights on both sides.
    const first=off*s.side>0
    if(s.straight){
      if((!above&&t>=L-rail)||(above&&t<=rail))return false
    }else if(t<=rail){
      if(!above&&!first&&!s.below||above&&first&&!s.above)return false
    }
    if(t<=0||t>=L)continue
    occupied=true
    const f=min(1,max(0,t/s.run))
    const y=s.straight?s.lo+f*(s.hi-s.lo):first?s.lo+(s.mid-s.lo)*f:s.hi-(s.hi-s.mid)*f
    const lower=s.straight?f<.5:first
    const distance=previousY==null?(lower===above?1:0):abs(y-previousY)
    if(distance<best){result={s,y,floor:s.floor+(lower?0:1)};best=distance}
  }
  return result??(occupied?false:null)
}
