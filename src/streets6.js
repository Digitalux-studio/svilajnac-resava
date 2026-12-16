// Local sidewalk axes, in metres. Approximate finishes observed in public
// street-level views. No imagery, map tiles or panorama pixels are embedded.
function line(x,z,a,b,right){
 const r=1/Math.hypot(a,b);a*=r;b*=r
 const f=(t,u)=>[x+a*t-right*b*u,z+b*t+right*a*u]
 f.inverse=(x1,z1)=>[(x1-x)*a+(z1-z)*b,((z1-z)*a-(x1-x)*b)*right]
 f.yaw=Math.atan2(-b,a)
 return f
}
export const market=line(-133.85,33.69,26.13,-5.17,1)
export const pharmacy=line(-155.88,160.08,11.36,12.59,-1)
export const flowers=line(-100.82,221.19,22.89,24.76,1)
export const bakery=line(39.09,367.39,11.93,13.8,1)
const topMarket=line(424.72,-326.21,10.01,5.78,1)
const trgShop=line(167.27,580.42,-8.95,13.32,1)
export const tables7=[4.74,11.79,16.77]
const plots=[[market,-5.5,39,2.35,14.2],[pharmacy,-22,16,4,17.35],[flowers,-14,33,4,13.6]]
function onPaving([x,z]){
 if(x< -190||x> -50||z<22||z>273)return false
 return plots.some(([f,start,end,a,b])=>{
    const [t,u]=f.inverse(x,z)
    return t>=start&&t<=end&&u>=a&&u<=b
 })
}
export function dressStreets(data){
 for(const tree of data.plants){
   if(tree[0]===428.8&&tree[1]===-320.33||tree[0]===421.55&&tree[1]===-325.89||
      tree[0]===30.64&&tree[1]===106.17||tree[0]===164.27&&tree[1]===583.61)tree[2]=0
 }
 const lamp=data.props.find(o=>o[0]===43.52&&o[1]===374.18)
 if(lamp)[lamp[0],lamp[1]]=bakery(6.96,1.49)
 // Keep vegetation identifiers stable everywhere else in the town.
 for(const p of data.plants)if(onPaving(p))p[2]=0
 data.verge=data.verge.filter(v=>!onPaving(v))
 const trim=(f,s,u,h)=>data.plants.push([...f(s,u),h,0,'round'])
 for(const t of [-15,-9,-3.3,5.6,11.7])trim(pharmacy,t,8.83,4.12)
 for(const t of [6.45,16.78,26.9,36.61])trim(market,t,9.29,4.51)
 for(const t of [20.25,25.54])trim(flowers,t,5.97,5.44)
 // The lamp stands at the back of the bays, away from the nearest parking space.
 for(const o of data.props){
   if(o[0]===-125.99&&o[1]===34.97)[o[0],o[1]]=market(9.36,8.63)
   if(o[0]===-132.92&&o[1]===31.13)[o[0],o[1]]=market(-3.91,8.89)
 }
 data.parked=data.parked.filter(c=>!(c[0]===-131.63&&c[1]===36.36))
 for(const i of [0,1,3,4,6,7,8,10,12,13]){
   const [x,z]=market(-2.68+i*2.62,5.13+.13*Math.sin(i))
   data.parked.push([x,z,market.yaw+(i%4?Math.PI:0)+.024*Math.cos(i),.088])
 }
 data.props.push([...market(4.37,8.6),market.yaw,'bin',1,''],[...pharmacy(1.58,8.8),pharmacy.yaw,'bin',1,''])
}

// The asphalt bays, brick footpaths, edging and tree openings are drawn in
// the ordinary terrain pass and split by the same height grid as the street.
export function paveStreets(i,j,quad){
 if((i< -2||i>1||j<0||j>4)&&!(i===3&&j===-3))return
 const patch=(f,t0,t1,u0,u1,kind,h=.098)=>{
   const [x,z]=f((t0+t1)*.5,(u0+u1)*.5)
   if(Math.floor(x/128)!==i||Math.floor(z/128)!==j)return
   quad(...f(t0,u0),...f(t1,u0),...f(t1,u1),...f(t0,u1),h,kind)
 }
 // Topličina. Follow the surveyed skew corner exactly. The warm apron
 // underneath the display cases and side condenser is flush with the walk.
 // The outer kerb ends before the diagonal carriageway at the east end.
 const frontage=Math.hypot(10.01,5.78)
 patch(topMarket,-1.9,frontage,.59,2.86,3,.107)
 // The rear corner meets the diagonal public sidewalk. Beyond -4.12
 // the western edge of the former rectangle lay on the road itself.
 patch(topMarket,-1.9,-.53,-4.12,.59,3,.107)
 patch(topMarket,-.53,frontage,0,.59,18,.107)
 if(i===3&&j===-3)quad(...topMarket(-.53,-7.77),428.63,-332.92,424.72,-326.21,...topMarket(-.53,0),.107,18)
 patch(topMarket,-1.9,frontage,2.86,2.96,11,.117)
 // Trg heroja. Face the street. Bridge the entire grass gap to the existing
 // municipal sidewalk without extending the paving beneath the building.
 const trgWidth=Math.hypot(8.95,13.32)
 patch(trgShop,0,trgWidth,0,.4,18,.113)
 patch(trgShop,0,trgWidth,.4,1.55,3,.113)
 patch(bakery,0,24,0,1.69,18,.104)
 patch(bakery,0,24,1.56,1.69,11,.119)
 patch(market,-4,38,2.22,7.85,9,.094)
 patch(market,-4,38,7.85,14.2,18)
 for(let b=0;b<=16;b++)patch(market,-4+b*2.62,-3.91+b*2.62,2.46,7.54,10,.107)
 patch(market,-4,38,7.67,7.85,11,.12)
 for(let t of [6.45,16.78,26.9,36.61])patch(market,t-.61,t+.61,8.68,9.9,19,.116)
 // The storefront at 397311027 is slightly oblique to this apron. Stop
 // the paving at the two surveyed facade corners and retain the side return.
 const [t0,d0]=pharmacy.inverse(-157.22,133.12),[t1,d1]=pharmacy.inverse(-132.83,161.5)
 patch(pharmacy,-21.96,t0,3.86,17.14,18)
 if(i===-2&&j===1){
   const end=d0+(d1-d0)*(16-t0)/(t1-t0)
   quad(...pharmacy(t0,3.86),...pharmacy(16,3.86),...pharmacy(16,end),-157.22,133.12,.098,18)
 }
 patch(pharmacy,-21.96,16,3.86,4.05,11,.118)
 for(const [a,b] of [[-18,-1.24],[3.33,14.72]]){
   patch(pharmacy,a-.13,b+.13,7.21,10.37,11,.12)
   patch(pharmacy,a,b,7.36,10.22,19,.125)
 }
 patch(flowers,-13.85,32.66,4.03,13.16,18)
 for(let t of [20.25,25.54])patch(flowers,t-.61,t+.61,5.36,6.58,19,.111)
}
