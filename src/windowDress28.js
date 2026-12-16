// The renderer has the actual openings of this floor and the final scale
// of this wall bay. Work in local metres before the furniture is mirrored.
// The horizontal footprint is fixed, including after a structural break.
const {abs,max,min}=Math
function wallSpace(site,cuts,lo,scale,depth,height){
 if(!cuts?.length||!(scale>0))return
 let openings,sill=Infinity
 for(const q of cuts){
   const w=q.frame28
   if(!w||w.nx*site.nx+w.nz*site.nz>-.999)continue
   const dx=w.x-site.x,dz=w.z-site.z
   if(abs(dx*site.nx+dz*site.nz+depth)>.035)continue
   const x=(dx*site.u+dz*site.v)/scale,r=(w.width*.5+.108)/scale
   if(abs(x)>1.25+r)continue
   // Include the interior reveal, sill, skirting and small floor riser.
   const low=(w.low-lo-.117)/scale,high=(w.high-lo+.127)/scale
   if(low>=height||high<=0)continue
   ;(openings??=[]).push({l:x-r,r:x+r,low,high})
   sill=min(sill,low)
 }
 if(!openings)return
 // Subtract the windows touching this vertical span. Return unobstructed
 // runs of wall in the caller's unmirrored model coordinate system.
 function spans(left,right,low,high,flip){
   let free=[[left,right]]
   for(const q of openings){
     if(q.low>=high||q.high<=low)continue
     const l=flip<0?-q.r:q.l,r=flip<0?-q.l:q.r
     for(let i=free.length-1;i>=0;i--){
       const [a,b]=free[i]
       if(l>=b||r<=a)continue
       if(l>a&&r<b)free.splice(i,1,[a,l],[r,b])
       else if(l>a)free[i][1]=l
       else if(r<b)free[i][0]=r
       else free.splice(i,1)
     }
   }
   return free
 }
 function place(x,width,left,right,low,high,flip,minimum){
   let best,cost=Infinity
   for(const [a,b] of spans(left,right,low,high,flip)){
     const w=min(width,b-a)
     if(w<minimum)continue
     const centre=max(a+w*.5,min(b-w*.5,x)),score=abs(centre-x)+2.4*(width-w)
     if(score<cost){best={centre,w};cost=score}
   }
   return best
 }
 return {sill:max(.11,sill),spans,place}
}
export function windowDress28(site,cuts,lo,scale){
 if(site.fromWall)return wallSpace(site,cuts,lo,scale,.335,2.56)
}

// Small sheds may have nothing but a shelf. Stay inside the original
// reserved length, try higher positions, then a compact utility cabinet.
export function rackDress28(original,cuts,lo,hi,preferTall){
 const space=wallSpace(original,cuts,lo,1,.252,hi-lo),w=original.width
 for(const tall of preferTall?[true,false]:[false]){
   const y0=hi-min(tall?.605:.348,max(.251,hi-lo-2.054))
   if(!space)return {rack:original,tall,y:y0}
   const bottom=tall?.218:.108,top=tall?.348:.108
   const floor=lo+1.81+bottom,ceiling=hi-top-.027
   const options=[min(y0,ceiling),ceiling,floor]
   // A shallow service cabinet can go under a window on a short wall.
   if(!tall)options.push(lo+.65,lo+.38,lo+.17)
   for(const y of options){
     if(y-bottom<lo||y+top>hi||tall&&y<floor)continue
     const span=tall?w:w*.5
     const fit=space.place(0,span,-w*.5,w*.5,y-lo-bottom,y-lo+top,1,tall?min(.44,span):min(.19,span))
     if(!fit)continue
     const rack={...original,x:original.x+original.u*fit.centre,z:original.z+original.v*fit.centre,
       width:tall?fit.w:fit.w*2}
     return {rack,tall,y}
   }
 }
}
