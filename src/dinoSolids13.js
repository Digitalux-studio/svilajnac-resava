// Museum axes, metres. The existing parcel and path colliders stay in place.
export const origin13=[-334.63,324.04,-.724]
const [x,z,a]=origin13,c=Math.cos(a),s=Math.sin(a)
export const exhibits13=[
 ['rex',-12,-52,.65,1],['trike',-12,-65,-.28,1],['stego',-7,-40,.51,.78],
 ['trike',-18,-59,-1.7,.57],['stego',11,-72,-1.92,.72],['trike',15,-45,2.93,.55],
 ['stego',-18,-32,2.93,.62],['stego',23,-32,.53,.58],
 ['trike',-2,-71,1.01,.42],['stego',-8,-73,.41,.48],
 ['trike',-18,-67,-.53,.42],['trike',-18,-63,.37,.31]
]
export function parkPoint(u,v){return [x+c*u+s*v,z-s*u+c*v]}
export const dinoSolids13=[
 [10,-88,15,14.4,8.6,0], [1.2,-88,3,8,3,0], [10,-96,9,1.9,3,0],
 [18.6,-90,2.9,8.1,4,0], [18.6,-82.7,2.9,2.3,4,0],
 [18,-60.7,6,6,1,0],[19,-51.5,7,5.3,1,0],
 ...exhibits13.map(([kind,u,v,b,k])=>[u,v,k*(kind==='rex'?2.65:4.38),k*1.99,k*2.68,b])
].map(([u,v,w,d,h,b])=>[...parkPoint(u,v),w,d,h,a+b])
