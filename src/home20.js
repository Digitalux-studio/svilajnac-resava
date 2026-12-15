// Geometry and proportions for otherwise unmodelled family houses.
// A compact table from houses20.cjs is decoded once per game, not per tile.
import bytes from '../data/homes20.bin'
import {gunzipSync} from 'fflate'
const {min,max,round,imul}=Math
const profiles=new Map()
{
  const data=gunzipSync(bytes)
  const words=new DataView(data.buffer,data.byteOffset,data.byteLength)
  for(let n=0,id=0;n<words.byteLength;n+=8){
    id+=words.getInt32(n,true)
    profiles.set(id,words.getUint32(n+4,true))
  }
}
export function site20(s){
  if(!s.site&&!s.assigned&&s.houseType)s.home20=profiles.get(s.id)||0
}
// shallowEdge collapses projections below 3.07 m by the road. A single
// sheet spanning that seam must stay on the near wall, otherwise its top
// leans into the door. Preserve the door and the lot access coordinates.
export function tightFinish20(api){
  return {...api,coated(r,p,s,l,t,lo,hi,z,...rest){
    if(lo<=3.07&&hi>3.07){
      const source=p
      p=(x,y,v)=>{
        const q=source(x,lo,v)
        q[1]=y
        return q
      }
    }
    api.coated(r,p,s,l,t,lo,hi,z,...rest)
  }}
}
const limit=(v,lo,hi)=>max(lo,min(v,hi))
// Pane divisions in the existing atlas, expressed in texture pixels.
const firstBar=[0,0,0,0,157,157,157,157,127,127,127,127,111,92,82,127,103,116,125,83]
const choose=(seed,f,k)=>imul(seed^imul(k+1,0x1f123bb5)^imul(f+1,0x29b65e39),0x45d9f3b)>>>0

// Keep each original opening axis. The same two spans must admit shutters,
// evaporator brackets and the flower box at both detail levels.
export function opening20(s,pitch,k,f,rank,cols,door,width,h){
  if(!s.home20||width<1.04||pitch<2.3)return null
  const config=s.home20,key=choose(s.seed,f,k)
  const family=s.brick?4:s.wood?1:config&7
  const wide=family===3||family===5
  const side=rank===2,dayRoom=!rank&&!f&&cols>1&&k===(door>=cols*.5?0:cols-1)
  const bayRatio=((config>>>3)&63)*.01
  let span=pitch*bayRatio
  if(side)span*=.81
  else if(dayRoom)span*=wide?1.13:1.05
  else if(f&&wide)span*=.936
  else if(cols>3&&k%2===1)span*=.94
  const mod=family===4?.125:.05
  const shutterGap=pitch-width>=1.09
  // Preserve the V19 selection tests even on a narrow, irregular footprint.
  const lo=max(width>1.24?1.251:width>1.14?1.151:1.035,shutterGap?0:pitch-1.084)
  const hi=min(pitch-.66,shutterGap?pitch-1.091:Infinity,width<=1.14?1.14:width<=1.24?1.24:Infinity,
    wide?2.356:family===1?1.748:2.02)
  if(lo<=hi)width=limit(round(span/mod)*mod,lo,hi)
  const height=(config>>>9&63)+110
  // Clear the existing A/C compressor and its feet even for a tall frame.
  const condenser=!rank&&k===cols-1&&width>1.24&&s.seed%7===0
  h=limit((height+(side?-13:dayRoom?5:0)+(family===1?4:0))*.01,1.12,condenser?1.31:1.616)
  const white=!!(config&(1<<19))
  const choices=s.wood?
    (width>=1.58?[13,19,13,8,10]:[8,10,17,8,13]):
    s.shutters||white?[12,14,4,6,12]:
    family===5?[15,12,14,16,15]:[4,6,12,14,16,18]
  const pane=choices[(key>>>9)%choices.length]
  return {width,h,pane,family,dayRoom,key}
}

// Replaces detailWindow's two side strips and box sill. The turned reveal
// and folded metal drip use the same front envelope as the old stone sill.
export function casement20(api,r,e,s,x,top,bay){
  const {width:w,h,pane,family,key,dayRoom}=bay
  const {trim,panes,atlas}=r,{p}=e,{label,plain}=api
  const left=x-w*.5,right=x+w*.5,bottom=top-h
  const timber=s.wood,stone=family===1&&!timber
  const frame=timber?(pane===13||pane===19?0x704934:0x936648):pane===15?0x504e4d:s.ivory
  const sill=stone?0xd8c8ad:timber?0xaa9681:pane===15?0x706e69:0xe2dfd6
  const open=!s.shutters&&!s.brick&&dayRoom&&key%4===0
  const glazing=atlas.rects['w'+pane]
  const near=open?.128:.056
  // Continuous shadow under the lintel and beside the inset jamb.
  label(trim,p,x,top-h*.5,.032,w+.161,h+.158,plain,0x544d46)
  if(open){
    panes.face(p(left,bottom,.064),p(right,bottom,.064),p(right,top-.078,near),p(left,top-.078,near),0xffffff,glazing)
    trim.face(p(left,top-.078,.132),p(right,top-.078,.132),p(right,top-.048,.132),p(left,top-.048,.132),frame)
  }else label(panes,p,x,top-h*.5,.056,w,h,glazing)
  const depth=.111
  for(const sign of [-1,1]){
    const inner=sign<0?left:right,outer=inner+sign*.094
    const m=p(inner,bottom,depth),n=p(inner,top+.032,depth)
    const a=p(outer,bottom,depth),b=p(outer,top+.052,depth)
    const c=p(inner,bottom,.038),d=p(inner,top+.03,.038)
    if(sign===1){
      trim.face(m,a,b,n,frame,plain,[.86,.98,.98,.83])
      trim.face(c,m,n,d,frame,plain,.58)
    }else{
      trim.face(a,m,n,b,frame,plain,[.93,.84,.79,.91])
      trim.face(m,c,d,n,frame,plain,.52)
    }
  }
  const l=left-.104,u=right+.104
  trim.face(p(l,top-.018,.128),p(u,top-.018,.128),p(u,top+.076,.128),p(l,top+.076,.128),frame)
  trim.face(p(l,top+.076,.128),p(u,top+.076,.128),p(u,top+.076,.012),p(l,top+.076,.012),frame)
  // A sloped head drains outward. The folded lip shades the lower wall.
  const a=p(left-.118,bottom-.023,.237),b=p(right+.118,bottom-.023,.237)
  const c=p(right+.118,bottom+.014,.018),d=p(left-.118,bottom+.014,.018)
  const m=p(left-.118,bottom-.074,.237),n=p(right+.118,bottom-.074,.237)
  if(s.houseType!=='urban'){ // The dark urban stone sill is in homeWindow.
    trim.face(a,b,c,d,sill)
    trim.face(m,n,b,a,sill,plain,[.65,.64,1,.99])
    trim.face(m,a,d,p(left-.118,bottom-.052,.016),sill,plain,.67)
    trim.face(n,p(right+.118,bottom-.052,.016),c,b,sill,plain,.71)
  }
  // Only raise the rail already painted at this UV, avoiding detached bars.
  if(!s.shutters&&!open){
    const u=left+(firstBar[pane]-3)*w/250
    label(trim,p,u,top-h*.5,.087,.034,h-.083,plain,frame)
    const grip=timber?0xb19563:0xb8b9b6
    const y=top-h*(pane<12?.56:.505)
    label(trim,p,u+(s.home20&(1<<21)?.014:-.014),y,.099,.024,.129,plain,grip)
  }
}

// The pre-existing stair spans ±0.85 m. The handrail stays inside it
// and leaves the street-number enamel at ±0.94 m clear.
export function entrance20(api,r,e,s,x,pitch){
  if(!s.home20||r.lod!==2||e.tight||pitch<2.47)return 0
  const {trim}=r,{p}=e,{plain,label}=api
  const mode=s.home20>>>15&3
  const frame=s.wood?0x785442:s.houseType==='urban'?0x544f4a:0xcac6bb
  const numbered=s.home20&(1<<20)
  if(mode===2&&pitch>2.62){
    const dir=x<e.len*.5?-1:1
    const u=x+.794*dir,z=.764,t=.206
    const tone=s.railColour||0x4d4b46
    for(const [v,y] of [[z,.147],[t,.421]]){
      const h=v===z?.973:1.27
      label(trim,p,u,(h+y)*.5,v,.044,h-y,plain,tone)
      trim.face(p(u-.021,y,v-.049),p(u-.021,y,v),p(u-.021,h,v),p(u-.021,h,v-.049),tone)
      trim.face(p(u+.021,y,v),p(u+.021,y,v-.049),p(u+.021,h,v-.049),p(u+.021,h,v),tone)
    }
    const a=p(u-.031,.985,z+.048),b=p(u+.031,.985,z+.048),c=p(u+.031,1.291,t-.058),d=p(u-.031,1.291,t-.058)
    trim.face(a,b,c,d,tone)
    trim.face(p(u-.031,.931,z+.048),p(u+.031,.931,z+.048),b,a,tone)
    trim.face(a,d,p(u-.031,1.237,t-.058),p(u-.031,.931,z+.048),tone)
    trim.face(c,b,p(u+.031,.931,z+.048),p(u+.031,1.237,t-.058),tone)
    return 2
  }
  if(mode===3&&!s.brick&&pitch>=3.34){
    // Frosted sidelight fits only where the gap to the next window allows.
    const dir=x<e.len*.5?1:-1,u=x+1.315*dir
    if(u>.33&&u<e.len-.33){
      label(trim,p,u,1.602,.094,.375,2.164,plain,frame)
      label(r.panes,p,u,1.596,.112,.29,2.064,r.atlas.rects.glass2,0xbbcccc)
      const count=s.houseType==='urban'?3:5
      for(let j=1;j<count;j++)label(trim,p,u,.564+2.064*j/count,.121,.311,.03,plain,frame)
      label(trim,p,u-.127,1.6,.127,.014,2.055,plain,0xb4c9c8)
      return 3
    }
  }
  // Reveal, kick plate and threshold, all within the existing door frame.
  for(const dir of [-1,1])label(trim,p,x+dir*.649,1.57,.135,.045,2.307,plain,frame)
  label(trim,p,x,.458,.146,1.213,.042,plain,numbered?0xa39c89:0x827d75)
  return 1
}

// The two end returns, the upper/lower rails, flower trough and slab are
// supplied by metalTerrace(). Replace only the row of thin vertical bars.
export function infill20(api,r,p,s,x,y,w,z,tone){
  if(!s.home20||w<3.7||s.brick)return 0
  const pattern=s.home20>>>17&3
  if(!pattern)return 0
  const {label,plain}=api,{trim}=r,l=x-w*.5
  if(pattern===2){
    const n=max(2,round(w/1.42)),step=w/n
    for(let j=0;j<n;j++){
      const u=l+step*(j+.5)
      label(trim,p,u,y+.499,z-.023,step-.041,.617,plain,s.socle)
      label(trim,p,u,y+.505,z-.015,step-.095,.551,plain,s.wallColor)
      label(trim,p,l+j*step,y+.564,z,.041,.952,plain,tone)
    }
    label(trim,p,l+w,y+.564,z,.041,.952,plain,tone)
    return 2
  }
  const n=max(2,round(w/(pattern===1?.776:.491))),step=w/n
  for(let j=0;j<n;j++){
    const a=l+j*step,b=a+step,m=(a+b)*.5,bottom=y+.157,top=y+.981
    label(trim,p,a,y+.574,z,j%3===0?.046:.033,.959,plain,tone)
    if(pattern===1){
      // Paired tilted bars alternate about a straight central spindle.
      label(trim,p,m,y+.561,z,.022,.823,plain,tone)
      for(let sign of [-1,1]){
        const u=m+sign*.199*step,v=m+sign*.362*step
        const v0=j%2?u:v,v1=j%2?v:u
        trim.face(p(v0-.013,bottom,z),p(v0+.013,bottom,z),
          p(v1+.013,top,z),p(v1-.013,top,z),tone)
      }
    }else{
      const u=m+.051*(j%2?1:-1)
      label(trim,p,u,y+.56,z,.107,.845,plain,s.wood?0x80604a:tone)
    }
  }
  label(trim,p,l+w,y+.574,z,.041,.959,plain,tone)
  return pattern
}
