// Open sight lines at the memorial and play area. Preserve source indices.
export function clearPark14(data){
 for(const p of data.plants){
   const [x,z]=p
   if(x< -115||x>-15||z<326||z>437)continue
   const u=(x+37.2)*.75+(z-420.5)*.66,v=(z-420.5)*.75-(x+37.2)*.66
   const a=(x+66.86)*.754-(z-368.81)*.656,b=(x+66.86)*.656+(z-368.81)*.754
   if(Math.abs(u)<14&&v>-17&&v<11||Math.abs(b)<9.25&&Math.abs(a)<10||
      Math.abs(b)<4.88&&Math.abs(a)<23||Math.abs(a)<4.15&&Math.abs(b)<40||
      x===-95.52&&z===396.98||x===-90.67&&z===385.41)p[2]=0
 }
}
