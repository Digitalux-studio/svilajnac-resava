// Offline solutions from the walkable surface and OSM parking polygons.
// Keep each parked vehicle's paint, silhouette, and position in the array.
// Both the physics broadphase and renderer consume these same three values.
import moves from './parking11.json'
export function park11(data){
  for(const [index,x,z,u,v,a] of moves){
    const row=data.parked[index]
    if(!row||row[0]!==x||row[1]!==z)continue
    row[0]=u;row[1]=v;row[2]=a
  }
}
