// Two local pavement repairs after the V19 street survey, before any
// frontage, wall collider or ruin is derived from the building outlines.
export function fitKerbs27(data,outlets){
  const plot=id=>data.buildings.find(b=>b[0]===id)[3]
  const pavement=tile=>data.tiles[tile][3]

  // 27. marta. Keep the opposite end of the arcade fixed. Slide its last
  // vertex 1.04 m along the return and refit the four equal shop bays.
  const a=plot(397316213),dx=a[0]-a[26],dz=a[1]-a[27],scale=1.04/Math.hypot(dx,dz)
  const span=a[27]-a[25],old=Math.hypot(a[26]-a[24],span)
  a[26]+=dx*scale
  a[27]+=dz*scale
  const x=a[26]-a[24],z=a[27]-a[25]
  for(const s of outlets)if(s.building===397316213){
    const t=(Math.floor(4*(s.z-a[25])/span)+.5)/4
    s.x=a[24]+x*t
    s.z=a[25]+z*t
    s.a=Math.atan2(-z,x)
    s.w+=(Math.hypot(x,z)-old)/4
  }
  // Tile coordinates in cm. Join the inside edges of the existing paving.
  pavement('-1,0').push([[5526,857,5755,1655,5802,1819,5807.83,1840.27,
    5813.08,1839.16,5813,1839,5847,1831,5909.54,1817.8,5603.3,857]])

  // Dositejeva. Trim the end wall of the school by 70 cm perpendicular
  // to the street, keeping both side walls on their original lines.
  const b=plot(397299564),u=b[14]-b[12],v=b[15]-b[13]
  for(const [i,j] of [[12,10],[14,0]]){
    const dx=b[j]-b[i],dz=b[j+1]-b[i+1]
    const t=.70*Math.hypot(u,v)/Math.abs(u*dz-v*dx)
    b[i]+=t*dx
    b[i+1]+=t*dz
  }
  const north=pavement('-1,1').find(([r])=>r[0]===8862&&r[1]===12195)[0]
  const south=pavement('-1,2').find(([r])=>r[0]===7427&&r[1]===663)[0]
  // Same x on both sides of the tile seam at z = 256 m.
  north.splice(4,6,8311.1,12800,8837.85,12320.19,8839.85,12320.19)
  south.splice(6,6,7532.35,710.47,7532.35,708.47,8311.1,0)
}
