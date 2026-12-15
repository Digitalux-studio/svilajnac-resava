import gates from './gates.json'
// Projected doors cross the rail line at these measured offsets. Renderer
// and Rapier consume the same spans, even at the edge of a streaming tile.
export function yard(seed,x,z,a,w,gate=gates[seed]){
  if(!gate)return null
  const [u,g]=gate,left=u-g/2,right=u+g/2
  const span=(p,q)=>[x+(p+q)*.5*Math.cos(a),z-(p+q)*.5*Math.sin(a),q-p]
  const sections=[]
  if(left+w*.5>.49)sections.push(span(-w*.5,left))
  if(w*.5-right>.49)sections.push(span(right,w*.5))
  return {sections,left,right,g,u}
}
