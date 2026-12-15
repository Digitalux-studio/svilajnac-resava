// The shadow coefficients are derived only from the simulated footprints.
// Street colours are art direction. No override of a specific measured lot.
import horizon from './horizon19.json'
import lots from './tint19.json'
export function shade19(id,x,z){
  const h=horizon[id]
  if(!h)return 0
  const a=x>=0?h&63:h>>>12&63
  const b=z>=0?h>>>6&63:h>>>18&63
  return (x*x*a+z*z*b)/63
}
function tint(a,b,t){
  if(typeof a==='string')a=parseInt(a.slice(1),16)
  const ch=s=>Math.round(((a>>s)&255)*(1-t)+((b>>s)&255)*t)
  return (ch(16)<<16)|(ch(8)<<8)|ch(0)
}
export function dress19(s){
  const choice=lots[s.id]
  if(!choice||s.site||s.assigned||s.kind!=='house'||s.brick)return
  const [paint,plinth,iron,age,weight]=choice
  const f=weight/100
  s.wallColor=tint(s.wallColor,paint,f)
  s.socle=tint(s.socle,plinth,.72*f)
  s.accent=tint(s.accent,paint,.56*f)
  if(s.railColour==null)s.railColour=iron
  s.age=Math.round(s.age*(1-f)+age*f)
}
