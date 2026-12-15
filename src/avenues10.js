import {streetNames,foot,outside,ground} from './layout.js'
// Interpreted planting and lamp rhythm. The road graph is unchanged.
// Transfer only to the surveyed stretches. Preserve the original tree anchors
// and skip new planting at entrances, parking, walls and crossroads.
export function avenues(tiles,cell){
 const near=(x,z,road,r)=>streetNames.get(road).some(line=>foot(x,z,line).d<r)
 const S='Svetog Save',T='Trg heroja',K='Stevana Sinđelića'
 let added=0,changed=0,arcs=0
 for(const [key,t] of tiles){
   const [u,v]=key.split(',').map(Number)
   if(u< -2||u>1||v< -2||v>5)continue
   for(let o of t.props)if(o.k==='lamp'&&(o.z>85&&o.z<443&&near(o.x,o.z,S,8)||o.z>560&&o.z<700&&near(o.x,o.z,T,8))){o.arc=true;arcs++}
   for(let p of t.plants){
     const {x,z}=p
     if(p.k>=3||p.style||p.h<2)continue
     if(z>261&&z<384&&near(x,z,S,7.65)){
       p.k=0;p.h=4.25+.35*Math.sin(x*21);p.style='burgundy-round';changed++
     }else if(z>581&&z<688&&x<140&&near(x,z,T,7.2)||z> -219&&z< -146&&near(x,z,K,7)){
       p.k=0;p.h=4.08+.31*Math.sin(x*19);p.style='round';changed++
     }
   }
 }
 // Pruned avenue trees near number 24, before the narrow historic block.
 for(let z=-210;z<=-148;z+=9.6){
   const x=nearestOn(z)
   if(!x)continue
   for(const side of [-1,1]){
     let a=x+side*4.69,b=z+side*.87
     if(!outside(a,b)||!outside(a+side*.77,b))continue
     if(obstructed(a,b))continue
     cell(a,b).plants.push({x:a,z:b,y:ground(a,b),k:0,h:3.84+.25*Math.sin(b),style:'round',seed:219312+added++})
   }
 }
 function nearestOn(z){
   for(const [x1,z1,x2,z2] of streetNames.get(K))if((z1-z)*(z2-z)<=0&&z1!==z2)return x1+(x2-x1)*(z-z1)/(z2-z1)
 }
 function obstructed(x,z){
   for(const dx of [-5,5])for(const dz of [-5,5]){
     const t=tiles.get(Math.floor((x+dx)/128)+','+Math.floor((z+dz)/128))
     if(!t)continue
     if(t.car.some(p=>Math.hypot(x-p.x,z-p.z)<2.9)||t.props.some(p=>Math.hypot(x-p.x,z-p.z)<1.55)||t.plants.some(p=>p.h>1.5&&Math.hypot(x-p.x,z-p.z)<4.65))return true
   }
   return false
 }
 return {added,changed,arcs}
}
