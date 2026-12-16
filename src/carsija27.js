// Kriva čaršija, first phase. Visual reference (photos 1–5):
// https://www.aco.rs/reference/kriva-carsija-svilajnac
// The photo-estimated anchors for lamps, benches and bands stay in promenade.js.
// Heights are local metres above the 9 cm paving. world.settle adds the DEM once.
import {BoxGeometry} from 'three'
const {sin,cos,PI,tan,sqrt,hypot,ceil}=Math

// The stone band, narrow slot and covers are flush in the photos. Emit only
// upward faces, in the existing stone batch. The old 85 m long box sank through
// the rising ground between its ends. Follow the same grade as the paving.
export function paving27({top},bands){
 for(const [x,z,u,v,w] of bands){
   const l=hypot(u-x,v-z),c=(u-x)/l,s=(z-v)/l
   const pt=(m,d)=>[x+c*m+s*d,z-s*m+c*d]
   const strip=(color,h,m,n,d,b,tiles)=>top(color,h,[pt(m,d),pt(m,b),pt(n,b),pt(n,d)],tiles)
   const count=ceil(l/3)
   const edge=w*.5,bricks=Math.round(l/.094)
   // Separate cross-bands at the corners by 1 mm, avoiding coplanar faces.
   const y=l<9?.007:.006
   for(let i=0;i<count;i++){
     const a=i*l/count,b=(i+1)*l/count
     const t=i*bricks/count,r=(i+1)*bricks/count
     strip(0x4d5159,y,a,b,-edge,edge,[[t,0],[t,3],[r,3],[r,0]])
     strip(0x222426,y,a,b,-edge-.027,-edge-.009)
   }
   for(let m=9.4;m<l;m+=16.72){
     // Keep the original grate positions. A circular lip, plate and slots
     // need no underside, internal caps or eleven boxes per grate.
     const circle=r=>Array.from({length:20},(_,i)=>pt(m+r*sin(i*PI/10),.27+r*cos(i*PI/10)))
     top(0x3d3b39,.009,circle(.286))
     top(0x575453,.012,circle(.261))
     for(let i=-5;i<=5;i++){
       const d=i*.04,half=sqrt(.226**2-d*d)
       strip(0x323234,.015,m-half,m+half,.2655+d,.2745+d)
     }
   }
 }
}

// Four courses of anthracite setts, the first beneath the seat overhang.
// Cut each face on the mitre so that neighbouring stones meet without z-fighting.
export function seatBorder27({top},pt){
 const half=tan(PI/8),inner=1.397,outer=1.795
 top(0x505258,.011,[
   pt(-inner*half,inner),pt(-outer*half,outer),
   pt(outer*half,outer),pt(inner*half,inner)
 ],[[-6,0],[-8,4],[8,4],[6,0]])
}

// Reuse the nine board profiles. The face toward the planter is shorter,
// leaving a narrow radial joint instead of protruding square plank ends.
const profiles=new Map()
export function octagonalBoard27(timber,color,x,y,z,width,height,depth,angle){
 const slope=2*tan(PI/8)*depth/width
 let board=profiles.get(slope)
 if(!board){
   board=new BoxGeometry()
   const p=board.attributes.position
   for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)*(1+slope*p.getZ(i)))
   board.computeVertexNormals()
   profiles.set(slope,board)
 }
 timber.add(board,color,x,y,z,width,height,depth,angle)
}

// The recessed cover on the monument side of the fountain keeps the same
// paving as its surroundings. Leave its centre open to the terrain material.
// Its position and size are estimates from the rim and band in photo 4.
export function cover27({top},point,local){
 const center=[-52.78,119.35] // roughly 3.3 m in from the dark paving band
 if(!local(center))return
 const pt=point(...center,-.454)
 for(const side of [-1,1]){
   const x=side*.452
   top(0x817e79,.006,[pt(x-.031,-.483),pt(x-.031,.483),pt(x+.031,.483),pt(x+.031,-.483)])
   top(0x817e79,.006,[pt(-.421,x-.031),pt(-.421,x+.031),pt(.421,x+.031),pt(.421,x-.031)])
   const a=side*.421
   top(0x413d3c,.008,[pt(a-.007,-.428),pt(a-.007,.428),pt(a+.007,.428),pt(a+.007,-.428)])
   top(0x413d3c,.008,[pt(-.414,a-.007),pt(-.414,a+.007),pt(.414,a+.007),pt(.414,a-.007)])
   for(let z of [-.45,.45]){
     top(0x343333,.009,[pt(x-.013,z-.014),pt(x-.013,z+.014),pt(x+.013,z+.014),pt(x+.013,z-.014)])
   }
 }
}

// The cast-iron skirt flares at pavement level. The bin under the small
// rain hood is open on both sides, held by two arms along the pole.
export function lampDetails27({cyl,bar},x,z,pt,iron,dark){
 cyl(iron,x,.04,z,.173,.033,12,.101)
 cyl(dark,x,.069,z,.101,.03,10,.089)
 cyl(dark,x,.638,z,.085,.036,10,.085)
 const [u,v]=pt(.275,0),[s,t]=pt(.139,0)
 cyl(iron,u,.663,v,.139,.296,12,.154)
 cyl(dark,u,.81,v,.157,.026,12)
 cyl(0x15181e,u,.825,v,.128,.007,12)
 cyl(iron,u,.951,v,.169,.027,12,.155)
 bar(iron,x,.505,z,u,.505,v,.043)
 bar(iron,x,.941,z,u,.941,v,.036)
 bar(iron,s,.519,t,s,.938,t,.036)
}
