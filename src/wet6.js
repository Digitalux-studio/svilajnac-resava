// Screen-space reflections. The scene buffer is RGBA16F, the display
// is opaque. Values of alpha above one encode reflective wet surfaces.
// The ray and hit always belong to the same frame, even on camera cuts.
export const wetShader=`
 uniform vec3 upView;
 uniform vec2 cone;
 vec2 projected(vec3 v){
   return .5-.5*v.xy/(min(-.015,v.z)*cone);
 }
 vec3 puddle(vec3 c,float depth,float mask){
   if(mask<.015||depth>74.)return c;
   vec3 pos=vec3((st*2.-1.)*cone,-1.)*depth;
   vec3 ray=normalize(pos);
   float bias=dot(ray,upView);
   if(bias>-.018)return c;
   vec3 dir=reflect(ray,upView);
   float fade=1.-smoothstep(36.,74.,depth);
   vec2 hit=st;
   // At road speed, cover the same distance with fewer projections.
   // Keep the rest camera, walking and cinematic profile on the full trace.
   // The ray still samples the current depth buffer, never a cached frame.
   float road20=(1.-large)*travel;
   float step20=1.65+.34*road20;
   float t=(.16+.042*depth)*(1.+.16*road20),pre=.038;
   // Geometric steps followed by a bracketed solve. Avoid foreground
   // silhouettes and fade missing rays into the existing sky probe.
   for(int i=0;i<11;i++){
     if(road20>0.&&t>66.)break;
     vec3 samplePos=pos+t*dir;
     hit=projected(samplePos);
     if(hit.y>.999||hit.y<.001||hit.x<.001||hit.x>.999)break;
     float front=zAt(hit);
     float diff=-samplePos.z-front;
     if(diff>.016&&front>depth-.08){
       float a=pre,b=t;
       for(int j=0;j<4;j++){
         float mid=(a+b)*.5;
         vec3 pt=pos+dir*mid;
         float z=zAt(projected(pt));
         if(-pt.z>z&&z>depth-.08)b=mid;
         else a=mid;
       }
       vec3 point=pos+dir*b;
       hit=projected(point);
       float error=abs(zAt(hit)+point.z);
       float edge=min(min(hit.x,hit.y),1.-max(hit.x,hit.y));
       float ok=(1.-smoothstep(.17+.035*b,.48+.11*b,error))*smoothstep(.005,.094,edge);
       ok*=smoothstep(.07,.31,b)*(1.-smoothstep(25.,63.,b));
       vec3 r=texture2D(src,hit).rgb;
       // Gentle vertical spread for the finite roughness of asphalt.
       vec2 blur=vec2(0.,inv.y*(.96+min(b,10.)*.24));
       r=r*.50+.25*(texture2D(src,hit-blur).rgb+texture2D(src,hit+blur).rgb);
       return mix(c,min(vec3(2.4),r),clamp(mask*fade*ok,0.,.58));
     }
     pre=t;t=t*step20+.065;
   }
   if(dir.z<-.06){
     vec2 farUV=projected(dir);
     float border=min(min(farUV.x,farUV.y),1.-max(farUV.x,farUV.y));
     float sky=smoothstep(115.,370.,zAt(farUV))*smoothstep(.004,.117,border);
     return mix(c,min(vec3(1.35),texture2D(src,farUV).rgb),sky*fade*mask*.73);
   }
   return c;
 }
`
