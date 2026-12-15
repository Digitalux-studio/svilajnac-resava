// Sculpt the shared rest meshes once at import. No per-person geometry,
// morph buffers or extra passes. Lengths are in bind-space metres, +Z forward.
import {MathUtils} from 'three'

const {abs,round,min,sin}=Math
const s=MathUtils.smoothstep
const bell=(x,width)=>1-s(abs(x),0,width)
// Jaw width, chin height, bridge projection, cheek volume, build, brow slope.
// Distinguish neighbours who share the same source atlas and facial rig.
const traits=[
  [ .048, .003, .002, .000, .01, .001],
  [ .038, .004,-.002, .003, .02,-.001],
  [-.076,-.004, .004,-.002, .13,-.002],
  [-.063,-.003, .003, .001, .11,-.002],
  [-.035, .007,-.004, .004, .00, .002],
  [ .105, .006, .000, .006, .14, .002],
  [-.077, .002,-.002, .002,-.04, .001],
  [ .027,-.005,-.002,-.003,-.01, .001],
  [ .065, .003,-.001, .002, .00, .002]
]
export function sculptPerson({rig,lods},index){
  const {position,normal,role,boneId,boneWt}=lods[0].attributes
  const eye=rig.p[6],female=index%2
  const [width,chin,nose,cheek,build,brow]=traits[index]
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),a=abs(x),y=position.getY(i),z=position.getZ(i)
    const h=y-eye.y,f=z-eye.z
    const zone=role.getX(i)
    let ao=role.getY(i),dx=0,dy=0,dz=0
    if((zone===0||zone===8||zone===6||zone===7||zone===1)&&h>-.223){
      const front=s(f,-.103,-.005)
      const jaw=s(-h,.032,.094)*(1-s(-h,.113,.174))
      const ridge=bell(a,.022)*bell(h+.031,.038)*front
      const malar=bell(a-.043,.035)*bell(h+.039,.042)*front
      const arch=bell(h-.017,.015)*front
      const tip=bell(h+.094,.047)*front
      dx=x*jaw*width
      dy=chin*tip+brow*arch*(1-1.82*s(a,.017,.048))
      dz=nose*ridge+cheek*malar+.002*tip
      // Position the brow edge and the supporting skin together.
      const medial=bell(a-.018,.024)*bell(h-.016,.011)*front
      dy+=medial*(female?-.00031:.00006)
      const commissure=bell(a-.022,.014)*bell(h+(female?.061:.070),.012)*front
      dy+=.00252*commissure
      dz-=.00164*commissure
      // Round out the upper cheek, narrow the underside of the mandible
      // and articulate the area below the lower lip on the common head.
      const lip=bell(h+(female?.062:.071),.011)*bell(a,.026)*front
      const fold=bell(h+(female?.077:.086),.008)*bell(a,.021)*front
      const angle=bell(h+.087,.035)*s(a,.03,.068)*front
      dx+=x*(.043*malar-.076*angle)
      dz+=.0015*lip-.0018*fold+.00165*malar-.00166*angle
      // A hint of natural asymmetry. Keep the eyes and the moving lids
      // registered exactly at the original centres.
      dy+=x*bell(h+(female?.057:.067),.019)*front*(index%3===1?-.038:.025)
      if(zone===0||zone===8){
        const temple=s(a,.042,.075)*bell(h-.025,.065)
        const scalp=s(h,.023,.097)
        const chinShadow=s(-h,.098,.135)*(1-s(-h,.144,.219))
        ao*=1-.163*temple-.281*scalp-.35*chinShadow
      }
      if(zone===1){
        // Layered roots and slightly uneven tips at the hairline.
        const roots=s(h,.024,.088)
        const lock=sin(311*x+77*f)+.63*sin(375*f+83*x)
        // Vary the parting by hairstyle; neighbouring hair cards share
        // the displacement so coincident edges cannot split.
        const part=sin(54*x+21*f+index*1.51)
        const crown=bell(h-.08,.067)
        const tuft=sin(117*x+37*f+18*h)
        dx+=.0025*part*crown+.011*x*tuft*crown
        dy+=(.0021+.00063*lock+.0021*part+.0011*tuft)*roots
        dz+=(.0022+.00074*lock+.0021*part)*front+.0018*crown*tuft
      }
    }
    if(zone===0&&a>.18&&y>.019){
      // Definition of the radial muscles and the crook of the elbow.
      // The arm axis in the source pose lies along the diagonal.
      const pivot=rig.p[x>0?12:19]
      const d=(a-abs(pivot.x))*.67-(y-pivot.y)*.74
      const elbow=bell(d,.053),flex=bell(d+.093,.069)
      const radius=bell(d-.065,.087)
      const side=normal.getZ(i)
      const delta=(female?.68:1)*(.0054*flex+.0038*radius-.0024*elbow)
      dx+=delta*normal.getX(i)
      dy+=delta*normal.getY(i)
      dz+=delta*side
      ao*=1-.154*elbow*s(side,-.07,.86)-.248*(1-s(a,.202,.291))
    }
    if(zone===2||zone===9||zone===10){
      // The cloth hangs from the shoulders and folds where it meets the
      // belt and the elbow. One volume edit for all mesh resolutions.
      const torso=1-s(a,.13,.234)
      const middle=torso*bell(y-.199,.283)
      const waist=bell(y-.137,.166)
      const loose=bell(y-.163,.14)
      const sleeve=bell(a-abs(rig.p[12].x),.093)
      const fabric=sin(78*y+29*z+23*x+.63*sin(37*x))
      const tuck=loose*torso
      const hem=(.0047*tuck+.0041*sleeve)*fabric
      // Contact folds stay attached to the garment at every LOD.
      const armpit=bell(a-.157,.071)*bell(y-.302,.179)
      const seam=bell(a-.172,.027)*bell(y-.393,.084)
      ao*=1-.051*seam-.086*armpit+.095*fabric*tuck-.065*loose
      dx+=x*build*middle+hem*normal.getX(i)
      dz+=(z-.021)*build*middle+hem*normal.getZ(i)
      dy+=.004*waist*torso*sin(32*x+11*z)+hem*normal.getY(i)
      if(female&&(zone===9||index===3)){
        // Relax the pinched shirt front without shrinking the side seams.
        const panel=bell(y-.343,.112)*s(z,.069,.118)
        const drape=.129-.92*a*a-.62*(y-.341)**2
        dz+=.713*panel*(drape-z)
        normal.setY(i,normal.getY(i)*(1-.48*panel))
        normal.setZ(i,min(1,normal.getZ(i)+.19*panel))
      }
      ao*=1-.165*sleeve*bell(z-.086,.087)-.202*bell(a-.157,.071)*bell(y-.302,.179)
      ao*=1-.186*torso*s(y,.414,.551)*bell(x,.154)
    }
    if(zone===3&&index===3&&z<-.041&&a<.073&&y<-.118){
      // Spread the back pleat across both thighs. Rigidly assigning
      // each edge to a different leg used to tear it open on long steps.
      const crease=bell(a,.073)*s(-y,.118,.164)
      const share=.475*crease
      const near=x>0?8:15,far=x>0?15:8
      const pelvis=boneId.getX(i)===0?boneWt.getX(i):0
      const amount=round(255*(1-pelvis))
      const second=round(share*amount)
      boneId.setXYZW(i,near,far,0,0)
      boneWt.setXYZW(i,(amount-second)/255,second/255,pelvis,0)
      dz-=.012*crease
      ao*=1-.134*crease
    }
    if(zone===3&&index!==3){
      const drape=bell(y+.153,.355)*(1-s(y,.005,.079))
      dx+=x*min(.077,build)*drape
      dz+=(z-.011)*min(.077,build)*drape
    }
    position.setXYZ(i,x+dx,y+dy,z+dz)
    // Do not wrap a light cotton fold past 255 back to black.
    role.setY(i,min(255,round(ao)))
  }
}
