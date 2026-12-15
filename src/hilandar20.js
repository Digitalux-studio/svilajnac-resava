// A short, three-level apartment block. Reference for proportions, finishes
// and railings is the October 2021 renovation photo in IZVORI20.md. The
// municipal report identifies the street but does not give a house number.
export function hilandar20(api,r,e,s,rank){
 const {strip,box,label,plain,downpipe,doorway,condenser,shadeBand}=api
 const {trim,panes,lod,atlas}=r,{p,len}=e,{height,level,base,wallColor}=s
 const full=lod===2,stair=rank===0,rose=0xb68578,iron=0x372f2c,band=0xb17b70
 const n=stair?13:12,step=(len-.86)/n,c=len/2
 if(full){
   for(const x of [.17,len-.17])downpipe(r,p,x,height)
   strip(trim,p,c,height-.12,.196,len,.216,.33,0xe6cfb0)
   strip(trim,p,c,height,.332,len,.075,.129,0x584842)
 }
 for(let f=0;f<s.floors;f++){
   const y=f?base+level*(f-1):.13
   for(let k=0;k<n;k++){
     const x=.43+step*(k+.5)
     if(stair&&k===6){
       if(!f)doorway(r,p,s,x,e.tight?.08:.32,1,full&&!e.tight)
       else label(panes,p,x,y+1.38,.072,1.55,2.21,atlas.rects.glass1,0x85aaa9)
       if(full)for(const dx of [-1,1])strip(trim,p,x+dx*1.34,y+1.42,.08,.23,2.89,.122,rose)
       continue
     }
     const j=k>6&&stair?k-1:k,unit=j%6
     const bay=unit===1||unit===2||unit===3,opening=unit===3||unit===2
     const w=Math.min(step-.49,bay?2.42:unit===4?2.55:1.66),h=opening?2.13:1.47
     const top=y+2.48,mid=top-h/2
     if(full){
       label(trim,p,x,mid,.046,w+.14,h+.15,plain,0x574c46)
       strip(trim,p,x,top-h-.047,.118,w+.14,.067,.172,0xc7b9ac)
     }
     label(panes,p,x,mid,.078,w,h,atlas.rects['w'+[6,16,12,18,14,4][(j+f*7)%6]])
     if(full&&((k*7+f*5)%11<3)&&!opening){
       const shade=.22+(.18*((k+2*f)%4))
       label(panes,p,x,top-shade*.5,.105,w,shade,atlas.rects.shade0)
     }
     if(unit!==2)continue
     // A rose-coloured solid parapet returns into a short open rail.
     const width=step*2.91,d=1.08,a=x-width/2,b=x+width/2,t=b-1.49
     const slab=y+.24
     if(full){
       box(trim,p,x,slab-.092,d*.5,width,.184,d,band,true)
       shadeBand(trim,p,x,slab-.185,.028,width,.47,wallColor)
       box(trim,p,(t+a)/2,slab+.464,d-.071,t-a,.934,.139,rose,true)
       strip(trim,p,(t+a)/2,slab+.94,d-.066,t-a+.041,.046,.193,0xe3baa6)
       box(trim,p,a+.068,slab+.464,.48,.134,.935,.95,rose,true)
       box(trim,p,(b+t)/2,slab+.969,d-.042,b-t+.06,.047,.054,iron,true)
       box(trim,p,b-.027,slab+.967,d/2,.052,.045,d,iron,true)
       for(let m=0;m<=8;m++)strip(trim,p,t+(b-t-.027)*m/8,slab+.486,d-.042,.027,.974,.033,iron)
       for(let m=0;m<6;m++)strip(trim,p,b-.027,slab+.486,d*m/6+.035,.026,.976,.03,iron)
       if(f&&j===2)condenser(r,p,x-.45,y+.63,.09)
     }else{
       label(trim,p,(t+a)/2,slab+.394,d-.05,t-a,1.119,plain,rose)
       label(panes,p,(b+t)/2,slab+.477,d-.054,b-t,.955,atlas.rects.rail0)
     }
   }
 }
}
