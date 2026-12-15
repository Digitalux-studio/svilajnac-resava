// Local ENU tangent approximation to the map's AEQD projection.
// Arc/chord error at 6.4 km is about 1 mm. Coordinates have no height component.
const radians=Math.PI/180,r=6378137,e=6.6943799901413165e-3
const lat0=44.2346402,lon0=21.196597,s=Math.sin(lat0*radians),c=Math.cos(lat0*radians)
const N=v=>r/Math.sqrt(1-e*v*v),n0=N(s)
export function project(lat,lon){
 const v=Math.sin(lat*radians),u=Math.cos(lat*radians),n=N(v)
 const a=(lon-lon0)*radians
 return {x:n*u*Math.sin(a),z:s*(n*u*Math.cos(a)-n0*c)-c*(1-e)*(n*v-n0*s)}
}
export function unproject({x,z}){
 let lat=lat0-z/111117,lon=lon0+x/79894
 for(let i=0;i<3;i++){
  const p=project(lat,lon)
  lat+=(p.z-z)/111117;lon+=(x-p.x)/79894
 }
 return [lat,lon]
}
export function locationText(p){
 return unproject(p).map(n=>n.toFixed(6)).join(', ')
}
export function readPosition(text){
 const query=text.trim().replace(/%2C/ig,',')
 const m=query.match(/(?:^|@|=|\/)(-?\d{1,2}\.\d+)\s*[,; ]\s*(-?\d{1,3}\.\d+)/)
 if(!m)return
 let lat=Number(m[1]),lon=Number(m[2])
 if(Math.abs(lon-lon0)>1||Math.abs(lat-lat0)>1)return null
 return project(lat,lon)
}

