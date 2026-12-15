// Thin studded wheels and swept handlebars. One batch with the street furniture.
export function bike({box,bar,cyl},x,z,a,col){
 const {cos,sin,PI}=Math,dual=2*PI
 function p(r,h,d=0){return [x+r*cos(a)+d*sin(a),h,z-r*sin(a)+d*cos(a)]}
 const tyre=0x1b2024,alloy=0xb4b3ab,metal=0x434444
 const rod=(m,l,r,t)=>bar(m,...p(...l),...p(...r),t)
 for(const r of [-.508,.508]){
   for(let i=0;i<22;i++){
     const theta=dual*i/22,theta2=dual*(i+1)/22
     const pt=(v,b)=>[r+cos(v)*b,.357+sin(v)*b]
     rod(tyre,pt(theta,.336),pt(theta2,.336),.046)
     rod(alloy,pt(theta,.313),pt(theta2,.313),.018)
     rod(alloy,pt(theta,.311),[r,.357],.0042)
     if(i>2&&i<11)rod(metal,pt(theta,.372),pt(theta2,.372),.022)
   }
   box(alloy,...p(r,.357),.064,.064,.132,a)
   for(const side of [-1,1]){
     rod(metal,[r,.357,.047*side],r>0?[.296,.808,0]:[-.16,.84],.022)
     if(r<0)rod(col,[r,.357,.047*side],[0,.317,.034*side],.025)
   }
 }
 rod(col,[0,.317],[-.16,.84],.041)
 rod(col,[0,.317],[.332,.754],.049)
 rod(col,[-.136,.738],[.298,.811],.04)
 rod(col,[.339,.711],[.275,.883],.057)
 rod(alloy,[.275,.874],[.233,1.013],.033)
 rod(alloy,[.233,1.013,.28],[.233,1.013,-.28],.022)
 rod(tyre,[0,.31,.069],[-.104,.19,.069],.023)
 box(tyre,...p(-.18,.893),.245,.059,.177,a)
 for(const s of [-1,1]){
   rod(tyre,[.233,1.012,.28*s],[.112,1.04,.28*s],.033)
   box(metal,...p(-.112*s,.325-.14*s,.108*s),.071,.028,.13,a)
 }
 rod(tyre,[0,.317],[.009,.015,-.273],.018)
 box(0xa02c21,...p(-.88,.528),.033,.057,.054,a)
 box(0xe2dbc2,...p(.481,.836),.084,.076,.064,a)
 if(col===0xcec6b6||col===0x893434){
   box(0x85563a,...p(.536,.883),.287,.21,.358,a)
   box(0x483729,...p(.536,.99),.24,.012,.324,a)
   for(let j=0;j<4;j++)box(0xae7957,...p(.536,.815+.056*j),.301,.019,.368,a)
 }
}
