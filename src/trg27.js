// The four planted islands share the terrain mesh. Their stone edging
// follows the original centimetre contours and skips the tile seams.
export function edgeMara27(data,size,stroke){
 for(let i=-1;i<=0;i++)for(let j=-1;j<=0;j++){
   for(const [ring] of data.tiles[i+','+j][0]||[]){
     const points=[]
     let ok=true
     for(let p=0;p<ring.length;p+=2){
       const x=i*size+ring[p]*.01,z=j*size+ring[p+1]*.01
       if(Math.abs(x)>13.1||Math.abs(z)>10.25){ok=false;break}
       points.push([x,z])
     }
     if(!ok)continue
     for(let u=0;u<points.length;u++){
       const [x,z]=points[u],[X,Z]=points[(u+1)%points.length]
       if(x===0&&X===0||z===0&&Z===0)continue
       stroke(x,z,X,Z,.118,11,.107)
     }
   }
 }
}
// Lower clipped clusters are separated by open lawn. Retain the original
// four anchors for round crowns, so no adult tree or lamp moves.
export function oldMara27(x,z,h,k){
 return k===3&&Math.abs(x)<13.1&&Math.abs(z)<10.21&&(h===.7||h===1.77)
}
export function bedsMara27(cell,ground){
 let seed=5137
 function put(x,z,h,width,k=3,style='',hue){
   cell(x,z).plants.push({x,z,y:ground(x,z)+.037,k,h,width,seed:seed++,style,hue})
 }
 const crowns=[[-8.7,3.7],[8.24,.82],[-6.6,-5.7],[7.7,-5.66]]
 for(const [x,z] of crowns){
   put(x,z,1.78,2.54,0,'round',[.91,1.08,.56])
   for(let i=0;i<10;i++){
     const a=i*Math.PI/5,r=i%2?.73:.51
     put(x+r*Math.sin(a),z+r*Math.cos(a),.22+.021*(i%3),.38,3,'',i%3?[.96,.94,.6]:[1.49,.63,.53])
   }
 }
 const clusters=[[-3.44,4.81,1.95,-.14],[-6.94,5.42,1.68,-.14],[-10.47,3.07,1.44,-.21],
   [4.79,4.04,2.24,-.2],[7.28,2.95,1.63,-.26],[10.55,1.58,1.74,-.1],
   [-6.21,-2.99,1.63,.13],[-9.22,-3.73,1.79,.71],[-4.57,-7.54,1.68,.1],
   [1.44,-6.93,2.21,.21],[4.47,-6.32,1.46,.25],[5.12,-4.21,1.64,-.18]]
 for(const [x,z,len,angle] of clusters){
   for(let i=0;i<6;i++){
     const along=(i%3-1)*len*.33,across=(Math.floor(i/3)-.5)*.47
     const u=x+along*Math.cos(angle)-across*Math.sin(angle),v=z+along*Math.sin(angle)+across*Math.cos(angle)
     put(u,v,.395+.051*Math.sin(seed),.87,3,'',i%3?[.91,1.03,.53]:[.74,.96,.42])
   }
 }
}
