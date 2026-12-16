// Svilajnac. All statuary and architecture are original hand-shaped game geometry.
// Local axes: Y up, front facing +Z. No network, external textures or font dependencies.
import * as THREE from 'three';
import {maraTerrace27} from './maraTerrace27.js';

const PI = Math.PI, TAU = PI * 2;
const V = (...p) => new THREE.Vector3(...p);
const cuboid = new THREE.BoxGeometry(), orb = new THREE.IcosahedronGeometry(1, 2);
const mats = new Map(), coatings=new Map(), textures=new Map();
const finish=(color,kind,id=-1)=>({color,kind,id});
const castMetal=c=>finish(c,'metal'), polishedStone=c=>finish(c,'granite');
const bronzeTone=c=>finish(c,'bronze'),pane=(i,c=0xffffff)=>finish(c,i===1||i>=4?'litGlass':'glass',i);
const capTiles=c=>finish(c,'roof'),plaque=i=>finish(0xffffff,i>=8&&i<=10?'sign':'decal',i);
const sat=x=>Math.min(1,Math.max(x,0));
const hash=i=>{let n=Math.sin(12345.672*i+7.771)*39387.9043;return n-Math.floor(n)};
function random(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}
function material(c) {
  if(c?.isMaterial)return c;
  const k=c?.color??c;
  if (!mats.has(k)) mats.set(k, new THREE.MeshLambertMaterial({color:k}));
  return mats.get(k);
}
function group(parent, x=0, y=0, z=0, yaw=0) {
  const g = new THREE.Group();
  g.position.set(x,y,z);
  g.rotation.y = yaw;
  parent?.add(g);
  return g;
}
function mesh(parent, shape, color, x=0, y=0, z=0) {
  const m = new THREE.Mesh(shape, material(color));
  m.userData.kind=color?.kind;
  m.userData.slot=color?.id??-1;
  m.position.set(x,y,z);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}

// Weathering and surface relief maps, rendered once from a seeded periodic field.
function tileCanvas(key,w,h,draw,wrap=true){
  if(typeof document==='undefined')return null;
  if(textures.has(key))return textures.get(key);
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  draw(canvas.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(canvas);
  t.name='Svilajnac / '+key;
  if(wrap)t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.anisotropy=4;t.colorSpace=THREE.SRGBColorSpace;
  textures.set(key,t);return t;
}
function periodicNoise(size,seed,stretch=1) {
  const rand=random(seed),h=Math.max(1,Math.round(size/stretch)),a=Float32Array.from({length:size*h},rand);
  return (u,v)=>{
    const x=u*size,y=v*h;
    let i=x|0,j=y|0,k=(i+1)%size,l=((j+1)%h)*size;
    let dx=x-i,dy=y-j;
    dx*=dx*(3-2*dx);dy*=dy*(3-2*dy);j*=size;
    return ((1-dx)*a[i+j]+a[k+j]*dx)*(1-dy)+((1-dx)*a[i+l]+a[k+l]*dx)*dy;
  };
}
function surfaceMap(kind) {
  return tileCanvas(kind,512,512,(ctx,w,h)=>{
    const data=ctx.createImageData(w,h),d=data.data,rand=random(513),coarse=periodicNoise(6,451),
      fine=periodicNoise(57,899),stain=periodicNoise(39,447,5),moss=periodicNoise(11,35);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const u=x/w,v=y/h,i=(x+w*y)*4;
      let noise=rand()-.5,a=coarse(u,v)-.5,b=fine(u,v)-.5,drip=stain(u,v)-.5;
      let c=236+noise*27+a*21+b*11+drip*18;
      let red=0,green=0,blue=0;
      if(kind==='granite'){
        c=214+noise*61+a*24+b*30;
        if(rand()<.119)c-=34*rand();
      }else if(kind==='bronze'){
        const verdigris=sat((moss(u,v)+.5*b+.35*drip+.15*noise-.64)*3.3);
        c=211+noise*33+a*51+b*41+drip*36;
        red=-verdigris*93;green=verdigris*24;blue=verdigris*47;
      }else if(kind==='metal'){
        c=226+drip*20+a*26+noise*21+b*10;
      }else if(kind==='clinker'){
        const f=(x%32)/32,g=(y%16)/16;
        c=(f<.06||g<.125?212:234+hash((x>>5)+(y>>4)*97)*14)+noise*11+drip*18;
      }else if(kind==='roller'){
        const f=y%9.14;
        c=(f<1.2?146:f<2.3?249:224)+noise*8+drip*16;
      }else if(kind==='roof'){
        const f=(x%32)/32,g=(y%64)/64,r=Math.cos(f*TAU),variation=hash((x>>5)+31*(y>>6));
        c=207+variation*28+noise*29+b*22+a*21+drip*15+r*13;
        if(f<.087)c-=30;
        if(g<.055)c-=70;
        else if(g<.084)c+=36;
        if(g>.94)c-=17;
        green=variation*17-9;blue=variation*19-8;
      }
      d[i]=c+red;d[i+1]=c+green;d[i+2]=c+blue;d[i+3]=255;
    }
    ctx.putImageData(data,0,0);
    if(kind==='scales'){
      for(let j=0;j<82;j++)for(let i=0;i<63;i++){
        const x=(i+.73*rand())*w/63,y=(j+.721*rand())*h/82;
        ctx.fillStyle=rand()>.4?'#82795365':'#957b658b';
        ctx.beginPath();ctx.ellipse(x,y,4.31,3.29,.092,0,TAU);ctx.fill();
        ctx.fillStyle=rand()>.6?'#fffdecce':'#e8decddb';
        ctx.beginPath();ctx.ellipse(x+.08,y+.452,3.482,2.754,.078,0,TAU);ctx.fill();
      }
    }
  });
}
function drawingSheet(){
  // Four by four sheet. Each pane is painted as a small lit room behind the glass.
  return tileCanvas('atelier',1536,1536,ctx=>{
    const rand=random(616),s=384;
    const fill=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
    const arc=(x,y,r,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill()};
    function gradient(y,h,...colors){
      const g=ctx.createLinearGradient(0,y,0,y+h);
      colors.forEach((c,j)=>g.addColorStop(j/(colors.length-1),c));return g;
    }
    function label(text,y,height,color,face='Georgia',w=346,weight=500){
      ctx.save();ctx.font=weight+' '+height+'px '+face;ctx.textAlign='center';ctx.textBaseline='middle';
      const ratio=w/Math.max(1,ctx.measureText(text).width);
      ctx.translate(192,y);ctx.scale(ratio,1);
      ctx.fillStyle=color;ctx.fillText(text,0,0);ctx.restore();
    }
    for(let n=0;n<16;n++){
      ctx.save();ctx.translate((n%4)*s,Math.floor(n/4)*s);ctx.beginPath();ctx.rect(0,0,s,s);ctx.clip();
      if(n<8){
        const store=n>=4;
        fill(0,0,s,s,gradient(0,s,'#131d26','#39434b','#101c24'));
        if(store&&n===4){
          fill(0,87,s,189,'#4b3835');
          for(let j=0;j<4;j++){
            const y=134+32*j;
            fill(0,y,s,3,'#cb9461');fill(0,y+4,s,6,'#302526');
            for(let k=0;k<36;k++){
              const x=k*11,h=7+rand()*13;
              fill(x,y-h,6,h,['#925739','#975135','#896e47','#6e7350','#42413a'][k%5]);
              fill(x+1,y-h-5,3,6,'#674934');
            }
          }
          for(let x=0;x<384;x+=119)fill(x,100,13,198,'#2c211f');
          for(let j=0;j<3;j++){
            const x=59+124*j,y=58+rand()*50;
            fill(x,0,2,y,'#302625');
            const glow=ctx.createRadialGradient(x,y,0,x,y,80);
            glow.addColorStop(0,'#fff0a0ef');glow.addColorStop(.25,'#ffb96364');glow.addColorStop(1,'#ff773300');
            fill(x-84,y-84,168,168,glow);
            arc(x,y,7,'#fff9da');fill(x-17,y-8,34,7,'#5c4836');
          }
          fill(0,247,s,18,'#81553b');fill(0,266,s,5,'#300f10');
          for(let j=0;j<4;j++){
            const x=32+102*j;
            fill(x,280,45,90,'#332520');fill(x+4,285,37,42,'#805d42');
          }
        }else if(store){
          fill(0,0,s,s,gradient(0,s,'#171818','#27231f','#563b30','#1e1818'));
          const lampX=n===5?111:n===6?277:163;
          const drop=40+rand()*57;
          fill(lampX,0,2,drop,'#170e0e');
          const lamp=ctx.createRadialGradient(lampX,drop,0,lampX,drop,71);
          lamp.addColorStop(0,'#fffad4');lamp.addColorStop(.11,'#fcc677a8');lamp.addColorStop(1,'#b5775600');
          fill(lampX-72,drop-72,144,144,lamp);
          arc(lampX,drop,6,'#fff3ce');fill(lampX-18,drop-11,36,8,'#26211d');
          fill(0,219,384,71,'#292320');
          for(let j=0;j<4;j++){
            const x=31+107*j;
            fill(x,253,36,91,'#251f1c');
            fill(x+4,256,28,46,'#926547');
          }
          for(let i=0;i<2;i++){
            const x=i*189+42;
            fill(x,281,132,11,'#a67e60');fill(x+57,292,12,72,'#392e29');
            for(let j=0;j<3;j++)fill(x+25+j*21,270,8,11,'#cca988');
          }
          if(n===5){
            for(let j=0;j<2;j++)for(let i=0;i<23;i++){
              const x=j?384-i*3:i*3;
              fill(x,0,3,s,'rgb('+(95+21*Math.sin(i))+',51,44)');
            }
          }
          if(n===6)for(let j=0;j<9;j++)fill(31+j*41,0,3,191,'#3d3831');
        }else{
          const curtain=n%2===0?'#d7cab1':'#71828e';
          fill(0,0,s,s,n===2?'#475466':'#303544');
          for(let x=0;x<384;x+=4) {
            ctx.globalAlpha=(.77+Math.sin(x*.16)*.086+rand()*.074)*(n===3?.55:1);
            const z=x/384;
            if(z<.25+rand()*.035||z>.74||n===0||n===3)fill(x,0,5,s,curtain);
          }
          ctx.globalAlpha=1;
          if(n===1||n===2){
            fill(146,288,72,66,'#5c483b');
            for(let j=0;j<43;j++)arc(184+(rand()-.5)*118,224+rand()*80,6+rand()*15,'#3f5834');
          }
        }
        // Distant facade silhouettes in the glass complement dynamic PMREM reflections.
        ctx.globalAlpha=store?.51:.23;
        for(let x=-30;x<s;x+=117){
          const y=76+rand()*65;
          fill(x,y,117,196,'#283949');
          for(let b=0;b<3;b++)for(let a=0;a<4;a++)fill(x+8+a*27,y+17+42*b,15,23,'#859199');
        }
        if(store){
          const canopy=n===7?243:n===4?105:361;
          fill(canopy,153,8,153,'#28261f');
          for(let j=0;j<530;j++){
            const a=TAU*rand(),r=Math.sqrt(rand());
            const x=canopy+92*Math.cos(a)*r,y=145+115*Math.sin(a)*r;
            arc(x,y,4+rand()*9,['#28392f','#44563b','#6f734c','#263829'][j%4]);
          }
          fill(0,313,384,11,'#807867');
          if(n===6){
            fill(64,156,109,152,'#ded4b8');fill(68,160,101,144,'#534931');
            fill(70,162,97,140,'#f3efda');
            for(let j=0;j<15;j++)fill(79,176+j*7,45+rand()*34,1.25,'#402d24');
          }
        }
        ctx.globalAlpha=1;
        fill(0,0,s,s,gradient(0,s,'#152538e5','#7194b154','#b4d1eb30','#291d1b49','#15111086'));
        for(let i=0;i<14;i++){
          fill(i,0,1,s,'#10192427');fill(s-1-i,0,1,s,'#10192417');fill(0,i,s,1,'#14141629');
        }
      }else if(n===8){
        fill(0,0,s,s,gradient(0,s,'#e2e0d5','#fff8e8','#c3b5aa'));
        ctx.shadowColor='#231719a8';ctx.shadowBlur=4;ctx.shadowOffsetY=11;
        label('Prestige',198,238,'#815450','"Segoe Script", cursive',354,700);
      }else if(n===9||n===10){
        fill(0,0,s,s,n===9?'#212629':'#183134');
        fill(5,9,374,5,'#a09073');fill(5,369,374,5,'#a09073');
        if(n===9)label('Mozart',190,216,'#e7ddce','Georgia',275,600);
        else{
          label('Fratello',159,146,'#f1e5c6','"Segoe Script", cursive',319,600);
          label('C A F E    •    B A R',305,37,'#ccaa7b','Georgia',209);
        }
      }else if(n===11){
        fill(0,0,s,s,'#e2e2d9');arc(166,193,156,'#99988c');arc(166,193,151,'#4e5254');
        for(let j=0;j<23;j++){ctx.beginPath();ctx.arc(166,193,7+j*6.4,0,TAU);ctx.lineWidth=2;ctx.strokeStyle='#b2b1a4';ctx.stroke()}
        for(let j=0;j<6;j++){ctx.save();ctx.translate(166,193);ctx.rotate(j*PI/3);fill(-2,0,4,152,'#dadacd');ctx.restore()}
        arc(166,193,33,'#aaa89e');fill(331,32,38,15,'#94534a');fill(331,55,38,6,'#b9b9b4');
        for(let j=0;j<16;j++)fill(339,219+8*j,24,4,'#8f8e87');
      }else if(n===12){
        fill(0,0,s,s,'#272725');
        for(let i=0;i<8700;i++)fill(rand()*s,rand()*s,1.1,1.6,rand()<.5?'#ffffff26':'#00000044');
        label('СТЕВАН СИНЂЕЛИЋ',123,32,'#e7e3d4','Georgia',231);
        label('РЕСАВСКИ ВОЈВОДА',169,32,'#e7e3d4','Georgia',247);
        label('1770 – 1809',213,27,'#e7e3d4','Georgia',113);
      }else if(n===13){
        fill(0,0,s,s,'#504e48');
        for(let i=0;i<15400;i++)fill(rand()*s,rand()*s,1,1,rand()<.5?'#ffffff30':'#14131a64');
        for(let a=0;a<2;a++)for(let j=0;j<21;j++){
          const y=23+17*j,x=13+a*185;
          fill(x,y,158,1,'#c5baa44a');
          for(let k=0;k<30;k++)if(rand()>.17)fill(x+4+k*5.04,y-9,2+rand(),4+rand()*2,'#d4cdb678');
        }
      }else if(n===14){
        fill(0,0,s,s,'#203237');label('ПРИРОДЊАЧКИ',128,43,'#f8ebda','Arial',282,700);
        label('ЦЕНТАР',186,43,'#f8ebda','Arial',169,700);
        label('С В И Л А Ј Н А Ц',257,24,'#acdacb','Arial',220,400);
      }else{
        fill(0,0,s,s,'#fbf2e4');
        for(let j=0;j<40;j++)fill(0,j*9.6,s,2,'#b4aaa2');
      }
      ctx.restore();
    }
  },false);
}
function box(p,c,x,y,z,w,h,d) {
  const m = mesh(p,cuboid,c,x,y,z);
  m.scale.set(w,h,d);
  return m;
}
function decal(p,c,x,y,z,w,h){
  return mesh(p,new THREE.PlaneGeometry(w,h),c,x,y,z);
}
// Reuse the daylight artwork as the emission mask. The remaining panes,
// bronze, memorial inscriptions and stone stay unlit after sunset.
let dusk=0;
const glowSettings={
  litGlass:[0xffb66e,.031,1.49], sign:[0xffdfae,.022,.48],
  graphic:[0xffecce,0,.172], lamp:[0xffcd93,1.28,2.73]
};
function emission(kind,mat){
  const t=glowSettings[kind];
  if(t)mat.emissiveIntensity=t[1]+(t[2]-t[1])*dusk;
}
export function setLandmarkDusk(value){
  const phase=sat(Number(value)||0);
  if(phase===dusk)return;
  dusk=phase;
  for(const [kind,mat] of coatings)emission(kind,mat);
}
function configure(kind){
  if(coatings.has(kind))return coatings.get(kind);
  const properties={
    wall:   [.84,.01,.026], metal:[.39,.72,.006], bronze:[.49,.78,.018],
    granite:[.34,.097,.005], roof:[.76,.025,.053], clinker:[.76,.022,.018],
    roller: [.61,.154,.012], glass:[.163,.441,0],litGlass:[.163,.441,0], decal:[.53,.12,0],sign:[.414,.11,0],
    lamp:   [.34,.202,0], foliage:[.98,0,0],scales:[.48,.039,.022],graphic:[.42,.092,0]
  };
  const [roughness,metalness,bumpScale]=properties[kind];
  const isGlass=kind==='glass'||kind==='litGlass';
  const map=isGlass||kind==='decal'||kind==='sign'?drawingSheet():kind==='graphic'?publicSheet():kind==='foliage'?foliageTexture():bumpScale?surfaceMap(kind):null;
  const m=new THREE.MeshStandardMaterial({
    vertexColors:true, roughness, metalness,map,bumpScale,bumpMap:bumpScale?map:null,
    envMapIntensity:isGlass?1.02:kind==='bronze'?1.12:.75,
    emissive:glowSettings[kind]?.[0]??0,emissiveMap:glowSettings[kind]?map:null,
    side:kind==='roof'||kind==='foliage'?THREE.DoubleSide:THREE.FrontSide,
    alphaTest:kind==='foliage'?.46:0
  });
  emission(kind,m);
  m.name='Svilajnac / '+kind;
  coatings.set(kind,m); return m;
}

// Each building is a small collection of spatially local material batches.
// Per-instance demolition or dynamics are handled outside these static landmarks.
function assemble(root){
  const buckets=new Map(),target=group(),p=V(),n=V(),normalMat=new THREE.Matrix3();
  target.name=root.name;root.updateMatrixWorld(true);
  root.traverse(node=>{
    if(!node.isMesh)return;
    const k=node.userData.kind||'wall',geom=node.geometry;
    if(!buckets.has(k))buckets.set(k,{nodes:[],vertices:0,indices:0});
    const b=buckets.get(k);b.nodes.push(node);b.vertices+=geom.attributes.position.count;
    b.indices+=geom.index?.count??geom.attributes.position.count;
  });
  for(const [kind,b] of buckets){
    const positions=new Float32Array(b.vertices*3),normals=new Float32Array(b.vertices*3),
      tint=new Uint8Array(b.vertices*3),uv=new Float32Array(b.vertices*2);
    const idx=new (b.vertices>65535?Uint32Array:Uint16Array)(b.indices);
    let v=0,t=0;
    const runs=[];
    // One boundary per original architectural fitting, shared by all LODs.
    // Damage needs these contiguous vertex ranges only while the facade falls.
    const joints27=new Uint32Array(b.nodes.length)
    const span={wall:5.7,roof:3.46,granite:1.39,metal:2.641,bronze:.986,roller:.104,clinker:3.64,scales:1.53}[kind]??1;
    for(const node of b.nodes){
      const geom=node.geometry,a=geom.attributes,color=node.material.color,base=v,m=node.matrixWorld;
      const slot=node.userData.slot;
      let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
      normalMat.getNormalMatrix(m);
      for(let i=0;i<a.position.count;i++,v++){
        p.fromBufferAttribute(a.position,i).applyMatrix4(m);
        n.fromBufferAttribute(a.normal,i).applyNormalMatrix(normalMat);
        x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);
        y0=Math.min(y0,p.y);y1=Math.max(y1,p.y);
        z0=Math.min(z0,p.z);z1=Math.max(z1,p.z);
        p.toArray(positions,v*3);n.toArray(normals,v*3);
        let ao=(.73+.27*sat((p.y+.32)*.676))*(1+Math.min(0,n.y)*.28);
        if(kind==='glass'||kind==='litGlass'||kind==='decal'||kind==='sign')ao=1;
        tint[v*3]=Math.round(255*ao*color.r*(a.color?.getX(i)??1));
        tint[v*3+1]=Math.round(255*ao*color.g*(a.color?.getY(i)??1));
        tint[v*3+2]=Math.round(255*ao*color.b*(a.color?.getZ(i)??1));
        if(kind==='foliage'){
          uv[v*2]=a.uv.getX(i);uv[v*2+1]=a.uv.getY(i);
        }else if(slot>=0){
          uv[v*2]=((slot%4)+.012+.976*sat(a.uv.getX(i)))*.25;
          uv[v*2+1]=(3-Math.floor(slot/4)+.012+.976*sat(a.uv.getY(i)))*.25;
        }else{
          const x=Math.abs(n.x),y=Math.abs(n.y),z=Math.abs(n.z);
          let u=x>z?p.z:p.x,w=y>Math.max(x,z)?(x>z?p.x:p.z):p.y;
          if(kind==='roof'){
            const right=x>z;
            w=right?Math.sign(n.x)*(-p.x*y)+p.y*x:Math.sign(n.z)*(-p.z*y)+p.y*z;
          }
          uv[v*2]=u/span;
          uv[v*2+1]=w/(kind==='roller'?2.42:span);
        }
      }
      // Reorder only entire, independent fittings. Keep long edges,
      // profiles and the body together. The same buffers serve all views.
      const spanMax=Math.max(x1-x0,y1-y0,z1-z0)
      const code=spanMax>.33?0:spanMax>.17?1:2
      joints27[runs.length]=v*3
      runs.push([t,geom.index?.count??a.position.count,code])
      if(geom.index)for(let i=0;i<geom.index.count;i++)idx[t++]=base+geom.index.array[i];
      else for(let i=0;i<a.position.count;i++)idx[t++]=base+i;
    }
    const geometry=new THREE.BufferGeometry();
    geometry.userData.joints27=joints27
    geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
    geometry.setAttribute('normal',new THREE.BufferAttribute(normals,3));
    geometry.setAttribute('color',new THREE.BufferAttribute(tint,3,true));
    geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));
    if(runs.length>5&&idx.length>2700&&kind!=='decal'&&kind!=='sign'){
      let ptr=0;const stops=[],all=idx.slice()
      for(let tier=0;tier<3;tier++){
        for(const [off,len,code] of runs)if(code===tier){idx.set(all.subarray(off,off+len),ptr);ptr+=len}
        stops.push(ptr)
      }
      if(stops[0]<ptr)geometry.userData.stops=stops
    }
    geometry.setIndex(new THREE.BufferAttribute(idx,1));
    geometry.computeBoundingSphere();
    const part=new THREE.Mesh(geometry,configure(kind));
    part.name=target.name+' / '+kind;
    part.receiveShadow=true;
    part.castShadow=kind!=='glass'&&kind!=='litGlass'&&kind!=='decal'&&kind!=='lamp';
    target.add(part);
  }
  root.clear();
  return target;
}
function ball(p,c,x,y,z,a,b=a,d=a) {
  const m = mesh(p,orb,c,x,y,z);
  m.scale.set(a,b,d);
  return m;
}
function col(p,c,x,y,z,r,h,t=r,n=12) {
  return mesh(p,new THREE.CylinderGeometry(t,r,h,n),c,x,y,z);
}
function link(p,c,start,end,r,t=r,n=8) {
  const a=V(...start), b=V(...end), k=col(p,c,0,0,0,r,a.distanceTo(b),t,n);
  k.position.lerpVectors(a,b,.5);
  k.quaternion.setFromUnitVectors(V(0,1,0), b.sub(a).normalize());
  return k;
}
function trim(p,c,x,y,z,r,thick,arc=TAU,n=24) {
  return mesh(p,new THREE.TorusGeometry(r,thick,6,n,arc),c,x,y,z);
}
function shapeXY(p,c,pts,depth,z,holes=[]) {
  const s = new THREE.Shape(pts.map(a=>new THREE.Vector2(...a)));
  for(const path of holes) s.holes.push(new THREE.Path(path.map(a=>new THREE.Vector2(...a))));
  return mesh(p,new THREE.ExtrudeGeometry(s,{bevelEnabled:false,depth,steps:1}),c,0,0,z);
}
// Skin variable sections. Split into opaque color lots for the world batcher.
function loft(p, rings, paint, reverse=false) {
  const n = rings[0].length, lots = new Map();
  function tri(color,a,b,c) {
    if(!lots.has(color)) lots.set(color,[]);
    const batch=lots.get(color);
    if(reverse) batch.push(...a,...c,...b);
    else batch.push(...a,...b,...c);
  }
  for(let j=0; j<rings.length-1; j++){
    const a=rings[j], b=rings[j+1];
    for(let i=0; i<n; i++){
      const k=(i+1)%n, c=paint(j,i,n);
      tri(c,a[i],a[k],b[i]); tri(c,b[i],a[k],b[k]);
    }
  }
  const first=rings[0], last=rings.at(-1);
  for(let i=1; i<n-1; i++){
    tri(paint(0,0,n), first[0],first[i+1],first[i]);
    tri(paint(rings.length-2,0,n), last[0],last[i],last[i+1]);
  }
  for(const [c,pts] of lots) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(pts.length/3*2),2));
    geo.computeVertexNormals();
    mesh(p,geo,c);
  }
}
function alongX(p, rows, paint, n=12) {
  const colors=[],rings=[],slices=3,sections=n*3;
  const tone=(j,i)=>new THREE.Color(paint(Math.min(j,rows.length-2),i,n));
  for(let k=0;k<=(rows.length-1)*slices;k++){
    const j=Math.min(rows.length-2,Math.floor(k/slices)),f=k/slices-j;
    const a=rows[Math.max(0,j-1)],b=rows[j],c=rows[j+1],d=rows[Math.min(rows.length-1,j+2)];
    const [x,y,z,ry,rz]=b.map((v,i)=>{
      const delta=c[i]-v,tangentA=(c[i]-a[i])*.5,tangentB=(d[i]-v)*.5;
      const s=delta===0?0:delta*Math.min(2,Math.max(0,tangentA/delta));
      const t=delta===0?0:delta*Math.min(2,Math.max(0,tangentB/delta));
      return v+s*f+(3*delta-2*s-t)*f*f+(s+t-2*delta)*f*f*f;
    });
    rings.push(Array.from({length:sections},(_,i)=>{
      const a=TAU*i/sections,l=i/3,one=Math.floor(l),two=(one+1)%n;
      const q=tone(j,one).lerp(tone(j,two),l-one).lerp(tone(j+1,one).lerp(tone(j+1,two),l-one),f);
      colors.push(q.r,q.g,q.b);
      const wrinkle=1+.009*Math.sin(a*6+x*2.355)+.007*Math.sin(a*13-x);
      return [x,y+Math.cos(a)*ry*wrinkle,z+Math.sin(a)*rz*wrinkle];
    }));
  }
  const node=sculpt(p,finish(0xffffff,'scales'),rings,false);
  node.geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
}
function alongY(p, rows, paint, n=12, flute=0) {
  const a=n===4 ? Math.SQRT2 : 1;
  loft(p,rows.map(([y,rx,rz=rx,x=0,z=0])=>Array.from({length:n},(_,i)=>{
    const ang=TAU*(i+.5)/n, f=a*(i%2?1:1-flute);
    return [x+rx*f*Math.cos(ang),y,z+rz*f*Math.sin(ang)];
  })),paint,true);
}

// Smoothed sections and a sculpted, ribbed edge for fabrics, skin and cast bronze.
function sculpt(p,c,rings,axisY=true){
  const n=rings[0].length,xyz=rings.flat(2),idx=[];
  const tri=axisY?(i,j,k)=>idx.push(i,k,j):(i,j,k)=>idx.push(i,j,k);
  for(let j=0;j<rings.length-1;j++)for(let i=0;i<n;i++){
    const a=i+j*n,b=((i+1)%n)+j*n;
    tri(a,b,a+n);tri(a+n,b,b+n);
  }
  const top=(rings.length-1)*n;
  for(let i=1;i<n-1;i++){tri(0,i+1,i);tri(top,top+i,top+i+1)}
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));geo.setIndex(idx);
  geo.computeVertexNormals();
  return mesh(p,geo,c);
}
function cloth(p,c,rows,amount=.05,n=40){
  const rings=rows.map(([y,rx,rz,x=0,z=0],j)=>Array.from({length:n},(_,i)=>{
    const a=TAU*i/n;
    const r=1+amount*(.41*Math.sin(a*11+y)+.47*Math.cos(a*7-y*1.5)+.32*Math.sin(a*4+y));
    return [x+Math.cos(a)*rx*r,y+.167*amount*Math.cos(6*a+j*.2),z+Math.sin(a)*rz*r];
  }));
  return sculpt(p,c,rings);
}
function castLimb(p,c,a,b,profile,n=14){
  const start=V(...a),delta=V(...b).sub(start),holder=group(p,...a);
  holder.quaternion.setFromUnitVectors(V(0,1,0),delta.clone().normalize());
  cloth(holder,c,profile.map(([t,r,w=r])=>[t*delta.length(),r,w]),.054,n);
}
const medallion=new THREE.IcosahedronGeometry(1,1);
function dab(p,c,x,y,z,a,b=a,d=a){
  const m=mesh(p,medallion,c,x,y,z);m.scale.set(a,b,d);return m;
}
const patinated=bronzeTone(0x5a5b51),softLight=bronzeTone(0x806e56),oxidized=bronzeTone(0x3b453e),blackBronze=bronzeTone(0x232827);
function portrait(p,male){
  const c=patinated;
  cloth(p,c,[[-.181,.036,.056,0,.071],[-.151,.079,.091,0,.054],[-.112,.108,.119,0,.03],
    [-.062,.122,.143,0,.012],[-.014,.139,.145,0,.006],[.035,.141,.147],
    [.092,.134,.139],[.15,.105,.113],[.186,.046,.054]],0,24);
  ball(p,oxidized,0,.064,-.048,.152,.159,.142);
  for(let i=0;i<21;i++){
    const a=TAU*i/21;
    const curl=dab(p,oxidized,.135*Math.cos(a),.058+.065*Math.sin(a),.139*Math.sin(a)-.037,.039,.053,.049);
    curl.rotation.set(.325,.53,a);
  }
  if(!male){
    ball(p,oxidized,0,.084,-.182,.079,.091,.085);
    for(let i=0;i<11;i++){
      const t=(i-5)/5;dab(p,patinated,t*.127,.18-.054*t*t,.049-.041*t*t,.029,.036,.054);
    }
  }
  for(const sign of [-1,1]){
    dab(p,c,.129*sign,-.036,-.011,.021,.051,.031);
    dab(p,blackBronze,.052*sign,.004,.133,.037,.012,.008);
    dab(p,c,.051*sign,.002,.141,.023,.008,.006);
    dab(p,oxidized,.052*sign,.004,.147,.006,.007,.004);
    dab(p,softLight,.053*sign,.026,.133,.043,.012,.012).rotation.z=-.123*sign;
    dab(p,c,.072*sign,-.039,.114,.041,.032,.015);
    dab(p,oxidized,.014*sign,-.057,.168,.011,.006,.006);
    if(male){
      dab(p,oxidized,.051*sign,-.089,.152,.063,.021,.021).rotation.z=-sign*.351;
      dab(p,oxidized,.106*sign,-.123,.117,.023,.054,.027).rotation.z=sign*.184;
    }
  }
  link(p,c,[0,.022,.136],[0,-.046,.171],.011,.021,7);
  dab(p,c,0,-.045,.168,.021,.016,.024);
  dab(p,oxidized,0,-.098,.151,.045,.008,.008);
  dab(p,c,0,-.106,.151,.031,.009,.012);
}
function glove(p,x,y,z,angle=0){
  const hand=group(p,x,y,z);
  hand.rotation.z=angle;
  dab(hand,patinated,0,0,0,.063,.082,.063);
  for(let i=0;i<4;i++){
    const y=.061-i*.037;
    dab(hand,patinated,-.017,y,.036,.069,.02,.029).rotation.z=-.263;
  }
  dab(hand,patinated,.057,.021,.022,.024,.053,.029).rotation.z=.566;
}
export function createMary() {
  const g=group();
  g.name='Mara Resavkinja';
  const limestone=0xc7c2ba, ash=0xa9a397, stone=polishedStone(0x8e8b83), trimStone=polishedStone(0xa9a79f), gray=0x434747;
  const bronze=patinated, aged=oxidized, shadow=blackBronze, polished=softLight;
  for(const [y,w,h,c] of [[0,4.25,.14,ash],[.14,3.74,.19,stone],[.33,3.28,.18,ash],
    [.51,2.78,.13,trimStone],[.64,2.49,.11,gray],[.75,2.35,1.72,stone],
    [2.47,2.38,.09,ash],[2.56,2.22,.09,limestone]]) box(g,c,0,y+h/2,0,w,h,w);
  alongY(g,[[2.65,1.09],[5.82,.84],[5.9,.8]],()=>trimStone,4);
  for(let i=0;i<4;i++){
    const f=group(g,0,0,0,i*PI/2);
    for(let j=0;j<2;j++){
      const x=j*.92-.46;
      box(f,gray,x,1.62,1.178,.888,1.57,.022);
      decal(f,plaque(13),x,1.62,1.192,.869,1.538);
    }
    // Pale stone inlays on each beveled corner.
    for(let j=0;j<11;j++){
      for(const sign of [-1,1]) trim(f,trimStone,sign*1.055,.886+.146*j,1.18,.045,.014,TAU,6);
    }
    if(i!==0)continue;
    const panel=group(f,0,4.14,.978);
    panel.rotation.x=-.079;
    box(panel,gray,0,.85,.008,.04,.34,.022);
    box(panel,gray,0,.885,.014,.21,.039,.026);
    letters(panel,'СВИЛАЈНАЦ',.71,.323,.007,.146,gray,.012);
    letters(panel,'1912-1918',.592,.052,.007,.122,gray,.012);
    for(const [yy,width] of [[-.137,.695],[-.176,.109],[-.215,.457]])box(panel,stone,0,yy,.006,width,.013,.011);
  }
  for(let i=0;i<4;i++){
    const f=group(g,0,0,0,i*PI/2);
    for(const x of [-2.14,0]){
      box(f,stone,x,.5,2.14,.32,1,.32);
      box(f,ash,x,1,2.14,.34,.075,.34);
      for(const base of [.56,.85]){
        for(let j=0;j<6;j++){
          const point=t=>[x+t*2.14,base-.147*Math.sin(PI*t),2.14];
          link(f,shadow,point(j/6),point((j+1)/6),.028,.028,5);
        }
      }
    }
  }
  box(g,aged,0,5.945,0,1.32,.11,1.11);
  for(const side of [-1,1]){
    ball(g,shadow,side*.21,6.067,side*.09,.29,.104,.48);
    ball(g,aged,side*.2,6.185,.155+side*.13,.14,.111,.27);
  }
  // A fluted apron over the flowing skirt, double belt and embroidered vest.
  cloth(g,bronze,[[6.204,.398,.324],[6.283,.379,.317],[6.408,.349,.313],
    [6.665,.317,.293,.018,.025],[6.928,.314,.266,.027,.008],[7.133,.291,.241,.043,.017],
    [7.307,.224,.185,.032],[7.389,.202,.167,.028]],.061,48);
  cloth(g,aged,[[6.235,.405,.329],[6.263,.401,.334],[6.317,.383,.326]],.081,48);
  cloth(g,bronze,[[7.302,.244,.221,.031],[7.429,.239,.205,.024],[7.637,.296,.248,.012,.029],
    [7.744,.32,.234],[7.821,.329,.183],[7.886,.217,.153],[7.917,.117,.102]],.114,48);
  cloth(g,aged,[[7.311,.263,.236,.037],[7.345,.25,.23,.038],[7.393,.253,.219,.026]],.039);
  for(const side of [-1,1]){
    link(g,aged,[side*.117,7.856,.156],[side*.077,7.653,.269],.019);
    link(g,aged,[side*.077,7.653,.269],[side*.101,7.356,.198],.021);
    link(g,aged,[side*.193,7.316,.146],[side*.258,6.32,.254],.012);
  }
  ball(g,polished,.04,7.327,.239,.078,.053,.027);
  col(g,aged,0,7.96,0,.105,.265,.118);
  const head=group(g,-.012,8.132,.026,-.13);
  head.rotation.x=.073;
  portrait(head,false);
  // Raised torch and laurel circlet in the lowered hand.
  const sleeve=group(g,-.773,7.724,.042);
  sculpt(sleeve,bronze,Array.from({length:11},(_,i)=>{
    const t=i/10,drop=.229-.111*t;
    return Array.from({length:32},(_,k)=>{
      const a=TAU*k/32,r=1+.128*Math.sin(8*a-t*3.21)+.054*Math.sin(4*a+t);
      return [.557*t,.082*t-drop+.093+Math.cos(a)*drop*r,.128*Math.sin(a)*r-.035*t];
    });
  }),false);
  castLimb(g,bronze,[-.739,7.729,.041],[-.784,8.329,.176],[[0,.091],[.328,.08],[.812,.051],[1,.059]]);
  glove(g,-.79,8.354,.172,-.059);
  const torch=group(g,-.796,8.401,.18);
  torch.rotation.z=.035;
  col(torch,shadow,0,.144,0,.029,.666,.045);
  cloth(torch,polished,[[.406,.044,.044],[.47,.071,.071],[.522,.152,.152],[.546,.159,.159]],.028);
  for(let i=0;i<6;i++) {
    const a=TAU*i/6;
    link(torch,i%2?bronze:aged,[.051*Math.cos(a),.5,.051*Math.sin(a)],
      [.14*Math.cos(a),.72+.08*Math.cos(3*a),.14*Math.sin(a)],.073,.008);
  }
  cloth(g,bronze,[[6.982,.129,.143,.406,.042],[7.084,.153,.151,.397,.046],
    [7.391,.157,.142,.403,.047],[7.533,.146,.135,.378],[7.762,.132,.122,.294],[7.842,.086,.069,.298]],.156);
  castLimb(g,bronze,[.452,7.403,.05],[.837,7.272,.216],[[0,.097],[.331,.091],[.749,.067],[1,.049]]);
  glove(g,.855,7.272,.226,.626);
  const wreath=group(g,.989,7.211,.328);
  wreath.rotation.order='ZXY';wreath.rotation.x=1.239;wreath.rotation.z=-.39;
  trim(wreath,aged,0,0,0,.249,.031);
  for(let i=0;i<16;i++){
    const a=TAU*i/16;
    ball(wreath,i%3===0?polished:bronze,.247*Math.cos(a),.247*Math.sin(a),0,.044,.076,.033).rotation.z=a-.5;
  }
  return assemble(g);
}

export const stonework={group,box,col,assemble,castMetal}
export function createChurch(){
  const g=group();
  g.name='Crkva Svetog Nikole';
  const plaster=0xf3e8cd, recess=0xdac9ad, trimColor=0xfff5dd, ledge=0xe1d6bd;
  const plinth=0x8f5141, roof=capTiles(0x994933), ridge=0xa75a44, eave=castMetal(0x484542);
  const glass=0x30404a, voidColor=0x232c32, black=0x3d3533, oak=0x804328, brass=castMetal(0xf9c974);
  const copper=bronzeTone(0x795542), patina=bronzeTone(0x54625a);
  function cross(p,x,y,z,size) {
    const t=group(p,x,y,z);
    t.scale.setScalar(size);
    col(t,brass,0,.62,0,.048,1.28,.042,8);
    ball(t,brass,0,.04,0,.119);
    link(t,brass,[-.35,.838,0],[.35,.838,0],.041);
    for(const [a,b] of [[0,1.29],[-.353,.838],[.353,.838]]) ball(t,brass,a,b,0,.076);
  }
  function arch(p,x,y,z,w,h,isDoor=false,shutters=false){
    const face=group(p,x,y,z), r=w/2, top=h-r, thick=w*.084;
    const frameColor=isDoor?oak:glass;
    const arc=Array.from({length:13},(_,i)=>[r*Math.cos(i*PI/12),top+r*Math.sin(i*PI/12)]);
    shapeXY(face,voidColor,[[-r,0],[r,0],...arc],.031,0);
    box(face,frameColor,0,top/2,.036,w-.124,top-.052,.035);
    if(!isDoor)decal(face,pane(2,0x7f929b),0,top/2,.055,w-.176,top-.083);
    for(const s of [-1,1]) {
      box(face,recess,s*(r+thick),top/2,.037,thick*2,top,.108);
      box(face,trimColor,s*(r+thick*1.41),top/2,.093,thick*.74,top,.12);
    }
    trim(face,recess,0,top,.048,r+thick,thick,PI,14);
    trim(face,trimColor,0,top,.126,r+thick*1.41,thick*.45,PI,14);
    box(face,black,0,top/2,.077,.057,top,.042);
    box(face,black,0,top,.077,w,.071,.042);
    if(isDoor){
      for(let i=0;i<9;i++)link(face,brass,[0,top,.081],[r*Math.cos(i*PI/8),top+r*Math.sin(i*PI/8),.081],.024);
      for(const s of [-1,1]){
        for(const j of [.25,.75]){
          box(face,black,s*r/2,j*top,.069,r*.787,top*.362,.024);
          box(face,oak,s*r/2,j*top,.085,r*.704,top*.326,.022);
        }
        ball(face,brass,s*.105,top*.46,.131,.071);
      }
    } else{
      const n=shutters?9:3;
      for(let i=1;i<=n;i++)box(face,black,0,i*top/(n+1),.06,w-.053,.049,.061);
      box(face,trimColor,0,0,.11,w*1.424,.13,.27);
    }
  }
  // Single nave and rear sanctuary.
  box(g,plaster,0,4.11,1,10.68,8.22,21);
  box(g,plinth,0,.38,1,10.97,.76,21.28);
  box(g,ledge,0,.813,1,11.09,.107,21.3);
  for(const [y,w,h,d,c] of [[7.905,10.91,.192,21.21,recess],[8.103,11.24,.21,21.55,plaster],
    [8.293,11.54,.175,21.88,trimColor],[8.453,11.97,.157,22.09,eave]]) box(g,c,0,y,1,w,h,d);
  shapeXY(g,roof,[[-6,8.53],[6,8.53],[0,11.26]],20.9,-10.015);
  link(g,ridge,[0,11.242,-10.02],[0,11.242,11.989],.118);
  cross(g,0,11.27,-8.57,.94);
  const apse=group(g,0,0,-9.32);
  for(const [y,r,h,rt,c] of [[3.32,4.32,6.64,4.32,plaster],[.38,4.47,.76,4.47,plinth],
    [6.65,4.49,.19,4.49,ledge],[6.84,4.63,.192,4.63,trimColor],
    [7,4.788,.13,4.788,eave],[7.942,4.788,1.782,.03,roof]]) col(apse,c,0,y,0,r,h,rt,16).rotation.y=PI/16;
  for(const yaw of [PI*.75,PI,PI*1.25])arch(group(apse,0,0,0,yaw),0,1.94,4.245,1.12,3.39);
  for(const s of [-1,1]){
    const side=group(g,s*5.34,0,1,s*PI/2);
    for(let j=0;j<28;j++)box(side,ledge,-10.16+j*.752,7.615,.079,.294,.428,.197);
    for(const x of [-9.64,-5.79,-1.94,1.94,5.79,9.64]){
      box(side,ledge,x,4.24,.04,.384,6.66,.16);
      box(side,trimColor,x,7.31,.148,.488,.154,.198);
    }
    for(const x of [-7.73,-3.85,0,3.85,7.73])arch(side,x,2.07,0,1.432,3.74);
    // Shallow choir chapels on both sides, with a hipped gable.
    const chapel=group(side,3.86,0,.142);
    box(chapel,plaster,0,3.282,.735,4.159,6.564,1.47);
    box(chapel,plinth,0,.38,.735,4.302,.76,1.59);
    box(chapel,trimColor,0,6.52,.767,4.426,.208,1.756);
    box(chapel,eave,0,6.691,.787,4.628,.137,1.839);
    shapeXY(chapel,roof,[[-2.327,6.749],[2.327,6.749],[0,7.94]],1.839,-.122);
    arch(chapel,0,1.89,1.471,1.332,3.38);
    for(const xx of [-9.85,9.85])downpipe(side,xx,8.14);
    link(g,eave,[s*5.981,8.53,-9.98],[s*5.981,8.53,10.773],.079,.079,10);
    const scroll=[[2.905,11.953],[3.104,11.341],[3.449,10.883],[3.996,10.403],[4.688,10.061],
      [5.421,9.863],[5.421,8.48],[2.905,8.48]].map(([x,y])=>[x*s,y]);
    shapeXY(g,plaster,scroll,1.138,10.827);
    for(let j=0;j<5;j++){
      link(g,ledge,[...scroll[j],12.023],[...scroll[j+1],12.023],.091,.091,6);
      link(g,eave,[...scroll[j],11.798],[...scroll[j+1],11.798],.089,.089,6);
    }
    box(g,trimColor,s*5.09,9.321,11.943,.591,1.646,.173);
    box(g,ledge,s*5.09,10.133,11.935,.709,.119,.436);
    ball(g,copper,s*5.09,10.481,11.891,.219,.28,.219);
    col(g,brass,s*5.09,10.811,11.891,.091,.366,.024);
  }
  // Western tower, horizontal string courses, relief and clock gallery.
  const tower=group(g,0,0,10.64);
  box(tower,plaster,0,4.152,0,6.564,8.304,6.583);
  box(tower,plinth,0,.38,0,6.729,.76,6.774);
  box(tower,plaster,0,14.103,0,5.962,11.84,5.962);
  for(const [y,w,h,c] of [[8.026,6.805,.177,ledge],[8.204,6.937,.225,trimColor],[8.403,7.133,.178,eave],
    [12.109,6.198,.151,ledge],[12.246,6.285,.126,eave],[19.543,6.185,.141,recess],[19.689,6.313,.155,plaster],
    [19.857,6.467,.187,trimColor],[20.052,6.586,.194,eave]]) box(tower,c,0,y,0,w,h,w);
  for(let j=0;j<4;j++) {
    const face=group(tower,0,0,0,j*PI/2);
    for(const x of [-2.588,2.588])box(face,ledge,x,15.915,3.017,.401,6.992,.102);
    arch(face,0,13.372,2.986,1.227,3.249,false,true);
    const clock=group(face,0,18.142,3.004);
    trim(clock,recess,0,0,.053,.746,.112);
    trim(clock,trimColor,0,0,.098,.832,.039);
    trim(clock,black,0,0,.08,.529,.065);
    col(clock,trimColor,0,0,.076,.498,.053,.498,24).rotation.x=PI/2;
    for(let i=0;i<12;i++){
      const a=i*PI/6;
      box(clock,black,.393*Math.sin(a),.393*Math.cos(a),.111,.047,.138,.017).rotation.z=-a;
    }
    link(clock,black,[0,0,.121],[-.238,.148,.121],.047);
    link(clock,black,[0,0,.136],[.248,.298,.136],.029);
    for(const x of [-2.724,2.724]){
      ball(face,copper,x,20.32,2.73,.173,.243,.173);
      col(face,brass,x,20.622,2.73,.081,.365,.017);
    }
  }
  const front=group(tower,0,0,3.294);
  for(const s of [-1,1]){
    for(let j=0;j<14;j++)box(front,ledge,s*2.83,1+j*.481,0,.594,.446,.205);
    box(front,ledge,s*1.842,9.981,-.29,.071,2.144,.131);
  }
  for(let i=-5;i<=5;i++)box(front,ledge,i*.518,7.581,.115,.291,.455,.199);
  arch(front,0,.16,0,1.976,3.91,true);
  box(front,ledge,0,.072,.423,3.24,.144,.896);
  const wheel=group(front,0,5.655,0);
  col(wheel,glass,0,0,.04,.758,.05,.758,20).rotation.x=PI/2;
  trim(wheel,recess,0,0,.126,.789,.11);
  trim(wheel,trimColor,0,0,.16,.922,.061);
  trim(wheel,brass,0,0,.103,.184,.046);
  for(let i=0;i<12;i++) {
    const a=i*PI/6;
    link(wheel,black,[.164*Math.cos(a),.164*Math.sin(a),.1],[.718*Math.cos(a),.718*Math.sin(a),.1],.031);
  }
  box(front,recess,0,10.121,-.269,1.326,2.241,.132);
  box(front,patina,0,10.121,-.189,.949,2.084,.066);
  trim(front,brass,0,10.637,-.139,.264,.033);
  ball(front,brass,0,10.622,-.115,.174,.229,.065);
  col(front,plinth,0,9.793,-.132,.36,1.211,.159,8);
  box(front,trimColor,0,11.268,-.212,2.48,.136,.215);
  // Distinctive copper ogee cap, square in plan with a chamfered lantern.
  const topRows=[[20.14,3.274],[20.457,2.379],[20.726,2.017],[21.14,1.757],[21.518,1.69],
    [21.71,1.791],[22.309,2.342],[22.646,2.484],[22.976,2.541],[23.241,2.513],[23.478,2.422],
    [23.829,2.184],[24.313,1.743],[24.724,1.383],[24.939,1.196]];
  alongY(tower,topRows,j=>j===3?eave:copper,4);
  for(let i=0;i<4;i++){
    const facet=group(tower,0,0,0,i*PI/2);
    for(let j=0;j<topRows.length-1;j++){
      const [y,r]=topRows[j],[b,q]=topRows[j+1];
      for(const u of [-1,-.5,0,.5])link(facet,eave,[u*r,y,r+.008],[u*q,b,q+.008],.019,.019,5);
    }
  }
  box(tower,eave,0,24.95,0,2.867,.26,2.867);
  box(tower,patina,0,26.181,0,2.281,2.243,2.281);
  for(let j=0;j<4;j++){
    const f=group(tower,0,0,0,j*PI/2);
    box(f,0x748c91,0,26.19,1.154,1.379,1.942,.053);
    for(const x of [-.981,.981])box(f,copper,x,26.204,1.166,.173,2.28,.172);
  }
  box(tower,eave,0,27.295,0,2.892,.187,2.892);
  alongY(tower,[[27.375,1.433],[28.056,.637],[28.974,.156]],()=>copper,4);
  cross(tower,0,28.976,0,1.364);
  g.scale.set(13.9/14.398,1,25.6/28.821);
  g.position.z=-.351;
  return assemble(g);
}

// Custom relief lettering, in a 4 x 6 workshop grid.
const glyphs={
  'П':'00064640','Р':'00063645433303','И':'06004640','О':'010516364541301001',
  'Д':'00163640 0040 000a 404a','Њ':'0006 03233342413020 2026','А':'002640 1232',
  'Ч':'06041343 4640','К':'0006 0346 1340','Ц':'06004046 404a','Е':'46060040 0333',
  'Н':'0006 0343 4046','Т':'0646 2620','С':'461605011040','В':'00063645433303 3342413000',
  'Л':'0011264640','Ј':'4641301001',' ':'',
  '1':'042620 0040','9':'003041453616051343','2':'0516364544330040',
  '8':'13334445361605041302011030414233','-':'0333'
};
function letters(p,line,x,y,z,size,color=0xfffaf1,depth=.118){
  const scale=size/6;
  for(let j=0;j<line.length;j++){
    const x0=x+(6.42*j-line.length*6.42+1.1)*scale;
    for(const chain of glyphs[line[j]].split(' ')){
      for(let i=0;i<chain.length-2;i+=2){
        const num=n=>chain[n]==='a'?-1:Number(chain[n]);
        const ax=num(i), ay=num(i+1), dx=num(i+2)-ax, dy=num(i+3)-ay;
        const b=box(p,color,x0+(ax+dx*.5)*scale,y+(ay+dy*.5)*scale,z,
          scale*(Math.hypot(dx,dy)+1.06),scale*1.14,depth);
        b.rotation.z=Math.atan2(dy,dx);
      }
    }
  }
}

function townSign(p){
  const g=group(p,-1.35,.484,9.51);
  box(p,0xf7f2e3,-1.35,.242,9.61,4.184,.484,1.562);
  // Sculptural СВИ / ЛАЈ / НАЦ, as seen on the lawn at the museum.
  const square=[[0,0],[1,0],[1,1],[0,1]];
  const rect=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
  const chars=[
    [0xab1b7f,[[1,1],[.18,1],[0,.825],[0,.175],[.18,0],[1,0],[1,.393],[.475,.393],[.475,.607],[1,.607]]],
    [0xf34965,[[0,0],[.852,0],[1,.149],[1,.409],[.917,.506],[1,.591],[1,.844],[.852,1],[0,1]],
      [rect(.409,.187,.19,.19),rect(.409,.624,.19,.19)]],
    [0xffb1c3,[[0,0],[.421,0],[.6,.289],[.6,0],[1,0],[1,1],[.58,1],[.398,.709],[.398,1],[0,1]]],
    [0xff818e,[[0,0],[.34,0],[.585,.529],[.585,0],[1,0],[1,1],[.287,1],[0,.519]]],
    [0xffb71b,[[0,0],[.357,0],[.44,.127],[.56,.127],[.643,0],[1,0],[1,1],[0,1]],
      [[[.5,.398],[.303,.59],[.303,.711],[.39,.773],[.5,.697],[.61,.773],[.697,.711],[.697,.59]]]],
    [0x39c66b,[[0,0],[.694,0],[1,1],[.582,1],[.405,.439],[0,.439]]],
    [0x009d80,[[0,0],[.396,0],[.396,.207],[.604,.207],[.604,0],[1,0],[1,1],[.604,1],[.604,.793],[.396,.793],[.396,1],[0,1]]],
    [0x65b3e6,[[0,0],[.357,0],[.44,.127],[.56,.127],[.643,0],[1,0],[1,.857],[.857,1],[.143,1],[0,.857]],
      [[[.365,.487],[.64,.487],[.57,.69],[.43,.69]]]],
    [0x56ded0,[[0,.154],[.593,.154],[.593,0],[1,0],[1,1],[.608,1],[.608,.608],[.381,.608],[.381,1],[0,1]]]
  ];
  for(let i=0;i<chars.length;i++){
    const cell=group(g,((i%3)-1.496)*1.169,(2-Math.floor(i/3))*1.167,0);
    cell.scale.setScalar(1.159);
    const [c,pts,holes]=chars[i];
    shapeXY(cell,c,pts,.721,-.36,holes);
  }
}

function sauropod(p){
  const g=group(p,-12.14,.193,9.219);
  const moss=0x648455, sage=0x8da261, shade=0x3a614e, hide=0xc4ba77, nail=0xf4e2b4;
  const sections=[
    [-7.24,1.81,-.143,.049,.045],[-6.662,2.041,-.334,.104,.106],
    [-5.76,2.239,-.62,.211,.201],[-4.531,2.474,-.677,.323,.306],
    [-3.253,2.785,-.471,.523,.511],[-2.171,2.963,-.23,.971,.872],
    [-1.591,3,0,1.278,1.097],[-.677,3.049,0,1.503,1.331],[.469,3.057,0,1.521,1.373],
    [1.476,2.975,0,1.384,1.223],[2.289,3.037,0,1.071,.931],[2.887,3.276,0,.793,.717],
    [3.927,3.495,0,.704,.608],[5.085,3.828,.079,.573,.538],[6.175,4.319,.164,.527,.445],
    [7.638,5.181,.388,.466,.39],[8.43,5.616,.569,.421,.371],[9.144,5.814,.72,.416,.321],
    [9.689,5.88,.84,.431,.361],[10.229,5.811,.913,.49,.427],[10.658,5.587,1.049,.389,.348],
    [11.026,5.359,1.162,.244,.283],[11.125,5.319,1.176,.174,.187]
  ];
  alongX(g,sections,(j,i,n)=>{
    const s=Math.min(i,n-i-1);
    return s===0?shade:s<3?moss:s===3?sage:hide;
  });
  for(let i=4;i<sections.length-4;i++){
    const [x,y,z,r]=sections[i], [u,v,w,q]=sections[i+1];
    const count=Math.max(1,Math.ceil((u-x)/.34));
    for(let j=0;j<count;j++) {
      const t=j/count, a=x+t*(u-x), b=y+r+(v+q-y-r)*t-.048, c=z+t*(w-z);
      link(g,0xd6c39d,[a,b,c],[a-.095,b+.267*r**.36,c],.112,.013,5);
    }
  }
  for(const s of [-1,1]) {
    for(const front of [-1,1]){
      const x=front*1.618+.155*s,z=s*.815,w=front>0?.431:.571;
      ball(g,moss,x,2.376,z,w*1.348,1.062,w);
      link(g,moss,[x,2.465,z],[x+.208*front,1.178,z*1.193],w*1.136,w*.829,11);
      link(g,moss,[x+.208*front,1.217,z*1.193],[x+.139*front,.287,z*1.24],w*.838,w*.826,11);
      col(g,sage,x+.139*front,.19,z*1.24,w*1.067,.389,w*.812,11);
      for(let i=-1;i<2;i++)ball(g,nail,x+.139*front+w*(.947-Math.abs(i)*.146),.092,z*1.24+i*w*.379,.106,.116,.105);
    }
    ball(g,shade,10.34,5.934,.975+s*.365,.137,.119,.058);
    ball(g,0xedbb47,10.361,5.92,.975+s*.407,.088,.083,.042);
    ball(g,0x181a21,10.389,5.938,.975+s*.437,.049,.053,.021);
    ball(g,shade,10.905,5.461,1.116+s*.279,.076,.052,.031);
    link(g,0x384237,[10.604,5.487,1.057+s*.349],[11.102,5.231,1.171+s*.199],.021);
  }
  g.traverse(m=>{if(m.isMesh&&!m.userData.kind)m.userData.kind='scales'});
  return g;
}

export function createMuseum(){
  const root=group(),g=group(root,0,0,12.51);
  root.name='Prirodnjački centar Svilajnac';
  g.scale.x=57.55/46.846;
  const white=0xe4e4de, sill=0xc3c0b4, concrete=0xcebea5, charcoal=castMetal(0x55565b);
  const clay=0xe7804f, grout=0xad6441, frame=castMetal(0x6e7575);
  const glass=[0x738e90,0x70888c,0x749196,0x6c828b];
  box(g,white,0,5.32,-13.3,46.846,10.64,30.72);
  box(g,charcoal,0,10.716,-13.3,47.023,.152,30.741);
  box(g,sill,0,.342,-13.3,47.007,.684,30.741);
  function windows(p,x,y,z,w,h,n,m){
    box(p,frame,x,y,z,w+.192,h+.164,.081);
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const tone=glass[(i*17+j*9+Math.floor(x+30))%4];
      const u=x+((i+.5)/n-.5)*w,v=y+((j+.5)/m-.5)*h;
      box(p,0x192c35,u,v,z+.055,w/n-.074,h/m-.064,.062);
      decal(p,pane(2,tone),u,v,z+.088,w/n-.112,h/m-.103);
    }
  }
  const rear=group(g,0,0,-28.66,PI);
  windows(rear,0,7.461,.035,42.43,2.576,22,2);
  for(let i=-2;i<=2;i++)windows(rear,i*8.45,2.44,.033,5.9,2.654,4,2);
  for(const s of [-1,1]){
    const side=group(g,s*23.423,0,-13.3,s*PI/2);
    for(let j=0;j<19;j++){
      box(side,sill,(j-9)*1.54,5.4,.019,.093,10.48,.151);
    }
    windows(side,0,6.49,.154,26.127,1.53,17,1);
    for(const x of [-9.124,-3.11,3.11,9.124])windows(side,x,2.54,.135,3.84,3.047,3,1);
    for(const x of [-14.82,14.82])downpipe(side,x,10.24);
  }
  for(let i=-11;i<=11;i++)box(g,sill,i*2.03,5.3,2.079,.04,10.54,.047);
  for(let j=1;j<8;j++)box(g,sill,0,1.33*j,2.08,46.71,.037,.044);
  windows(g,-17.632,6.527,2.131,10.24,2.946,6,1);
  box(g,white,-18.531,2.8,2.777,9.448,5.603,1.726);
  box(g,clay,-18.531,5.021,3.652,9.567,1.187,.059);
  for(let j=0;j<4;j++)box(g,grout,-18.531,4.457+j*.311,3.688,9.567,.017,.021);
  box(g,nickel,-18.531,5.627,3.606,9.587,.107,.219);
  for(let j=0;j<8;j++)box(g,nickel,-23.246+j*1.348,6.025,3.541,.041,.886,.041);
  box(g,nickel,-18.531,6.477,3.548,9.587,.041,.057);
  windows(g,8.208,3.865,2.116,8.52,7.541,5,2);
  for(const [x,w] of [[-4.886,19.58],[17.418,11.964]]){
    box(g,clay,x,6,-4.015,w,12,15.31);
    box(g,charcoal,x,12.091,-4.015,w+.185,.183,15.517);
    for(let j=1;j<38;j++)box(g,grout,x,j*12/38,3.645,w,.016,.016);
    const count=Math.round(w/1.265);
    for(let j=1;j<count;j++)box(g,grout,x-w/2+j*w/count,6,3.647,.018,12,.021);
    for(const d of [-1,1]){
      box(g,white,x+d*(w/2-.056),6,-4.071,.124,11.989,15.314);
    }
    const ac=group(g,x-1.6,12.203,-2.486);
    box(ac,sill,0,.509,0,3.457,1.019,2.316);
    for(let j=0;j<5;j++)box(ac,charcoal,0,.19+j*.153,1.174,3.189,.065,.057);
  }
  letters(g,'ПРИРОДЊАЧКИ ЦЕНТАР',3.58,10.405,3.782,.791);
  letters(g,'СВИЛАЈНАЦ',3.58,9.035,3.782,.791);
  windows(g,-14.103,2.184,3.698,17.701,4.139,9,2);
  windows(g,14.012,4.522,3.703,.933,8.856,1,5);
  windows(g,19.099,7.953,3.71,6.377,2.557,4,2);
  box(g,white,8.132,4.714,4.011,6.512,1.05,3.973);
  box(g,charcoal,8.132,4.125,4.016,6.516,.135,3.989);
  for(const x of [5.218,11.05]){
    box(g,white,x,2.056,5.675,.173,4.111,.173);
  }
  for(const x of [7.208,9.074]){
    box(g,white,x,1.608,2.267,1.716,3.216,.121);
    box(g,0x263645,x,1.526,2.342,1.578,3.043,.062);
    decal(g,pane(2,0x72838d),x,1.526,2.375,1.527,3.024);
    decal(g,plaque(14),x,1.908,2.38,.584,.514);
    box(g,0xeae6d9,x,1.314,2.4,.048,.971,.076);
  }
  // Lawn and clipped hedges sit beyond the contrasting entry terrace.
  box(g,concrete,0,.076,7.612,46.841,.151,11.756);
  box(g,0x779448,-9.442,.164,9.34,20.768,.061,6.715);
  for(const [x,w] of [[-10.76,4.668],[3.893,2.546],[17.244,9.51]]){
    const z=x>12?7.64:5.696;
    box(g,0xe0d5bc,x,.449,z,w,.62,2.288);
    box(g,0x524d36,x,.784,z,w-.338,.097,1.961);
    box(g,0x45592e,x,1.058,z,w-.593,.591,1.45);
    const tx=x>12?x+1.98:x-.214;
    col(g,0x624a34,tx,2.232,z,.137,3.061,.078);
    for(let i=0;i<6;i++){
      const ax=tx+.466*Math.cos(i), az=z+.433*Math.sin(i);
      dab(g,[0x68852e,0x7a9938,0x557638][i%3],ax,3.813+i*.172,az,.633,.919,.623);
      const twig=group(g,ax,0,az,i);
      decal(twig,finish(0xefeddd,'foliage'),0,3.933+i*.197,0,1.947,2.411);
    }
  }
  for(let i=0;i<3;i++){
    const x=-15+i*14.42;
    box(g,0xb5b4aa,x,11.352,-19.943,6.523,1.351,3.702);
    for(let j=-1;j<=1;j++){
      col(g,nickel,x+j*1.89,12.052,-19.943,.852,.063);
      col(g,iron,x+j*1.89,12.092,-19.943,.719,.043);
    }
  }
  sauropod(g);
  const monument=group(g,0,0,1.31);monument.scale.x=1/g.scale.x;
  townSign(monument);
  return assemble(root);
}

export function createDino(){
  const g=group();
  g.name='Tiranosaurus iz Dino parka';
  const rust=0xa55437, tan=0xc8794d, sand=0xeaaa6c, belly=0xf0c593;
  const umber=0x664336, stripe=0x433638, dark=0x241d24, cream=0xfcead1;
  const body=[
    [-7.277,2.481,-.867,.048,.049],[-6.751,2.663,-.904,.091,.092],
    [-6.014,2.921,-.846,.147,.132],[-5.26,3.184,-.675,.197,.175],[-4.42,3.41,-.516,.248,.221],
    [-3.57,3.557,-.44,.323,.287],[-2.75,3.639,-.317,.401,.388],[-1.916,3.692,-.182,.519,.459],
    [-1.2,3.7,-.114,.635,.536],[-.52,3.676,-.065,.754,.654],[.194,3.572,-.021,.941,.767],
    [.842,3.408,0,1.144,.911],[1.484,3.31,0,1.269,1.024],[2.187,3.16,0,1.25,1.108],
    [2.741,3.119,0,1.217,1.043],[3.289,3.152,0,1.107,.949],
    [3.83,3.321,.012,.951,.817],[4.242,3.554,.025,.804,.724],
    [4.685,3.856,.055,.749,.658],[5.055,4.125,.092,.823,.672]
  ];
  // Interleave irregular narrow bands along the dorsal ridge.
  const skin=[];
  for(let i=0;i<body.length-1;i++){
    const a=body[i],b=body[i+1];
    skin.push(a,a.map((x,j)=>x+(b[j]-x)*(.223+.092*Math.sin(i*8.2))));
  }
  skin.push(body.at(-1));
  alongX(g,skin,(j,i,n)=>{
    const s=Math.min(i,n-1-i);
    if(j%2===0 && s<(j%6===0?3:2)) return s===0?stripe:umber;
    return [rust,rust,tan,tan,sand,belly,belly][s];
  },14);
  const leg=(s)=>{
    const shift=s*.523, kneeX=1.939+shift, ankleX=.713+shift;
    ball(g,tan,1.358+shift*.317,3.09,s*.832,.763,1.229,.565).rotation.z=.367;
    link(g,tan,[1.345+shift*.317,3.069,s*.817],[kneeX,1.982,s*.967],.613,.421,11);
    ball(g,tan,kneeX,2.04,s*.975,.441,.443,.388);
    link(g,rust,[kneeX,2.126,s*.949],[ankleX,1.064,s*1.052],.414,.231,10);
    ball(g,rust,ankleX,1.055,s*1.052,.249,.249,.233);
    link(g,umber,[ankleX,1.088,s*1.052],[ankleX+.367,.241,s*1.077],.224,.202,9);
    ball(g,umber,ankleX+.578,.177,s*1.077,.421,.177,.297);
    for(let k=-1;k<=1;k++){
      const toe=[ankleX+1.141-Math.abs(k)*.142,.127,s*1.077+k*.303];
      link(g,umber,[ankleX+.467,.192,s*1.077+k*.126],toe,.153,.11);
      link(g,dark,toe,[toe[0]+.257,.04,toe[2]+k*.097],.115,.009);
    }
    ball(g,tan,3.56,3.157,s*.784,.259,.342,.239);
    link(g,tan,[3.639,3.119,s*.811],[3.433,2.542,s*1.057],.192,.134);
    link(g,tan,[3.433,2.542,s*1.057],[3.966,2.611,s*1.104],.137,.096);
    for(const offset of [-.075,.075]){
      link(g,rust,[3.956,2.605,s*1.104+offset],[4.157,2.555,s*1.104+offset*1.386],.078,.057);
      link(g,dark,[4.157,2.555,s*1.104+offset*1.386],[4.214,2.345,s*1.104+offset*1.525],.066,.003);
    }
  };
  leg(1);leg(-1);
  const skull=group(g,4.743,4.141,.091,-.279);
  const head=[
    [-.13,-.011,0,.527,.544],[.203,.054,0,.742,.733],[.63,.073,0,.719,.751],
    [.918,.097,0,.641,.661],[1.367,.082,0,.463,.556],[1.98,.129,0,.363,.479],
    [2.265,.104,0,.321,.421],[2.442,.062,0,.251,.312],[2.504,.039,0,.141,.189]
  ];
  alongX(skull,head,(j,i,n)=>{
    const s=Math.min(i,n-1-i);
    return s===0?(j<3?umber:rust):s<=2?tan:s===3?rust:s===4?umber:0x762c31;
  });
  const jaw=group(skull,.467,-.418,0);
  jaw.rotation.z=-.304;
  alongX(jaw,[[-.26,-.049,0,.193,.454],[.127,.016,0,.274,.547],[.412,.067,0,.263,.5],
    [.827,.041,0,.228,.446],[1.477,.072,0,.183,.399],[1.751,.12,0,.149,.336],[1.871,.16,0,.106,.254]],
    (j,i,n)=>[0x813b40,0x7a3439,sand,sand,belly,belly][Math.min(i,n-1-i)]);
  ball(jaw,0xb95255,1.016,.244,0,.699,.138,.272);
  for(const s of [-1,1]){
    ball(skull,umber,.846,.373,s*.565,.271,.206,.134).rotation.z=-.167;
    ball(skull,0xffb432,.887,.357,s*.675,.102,.103,.063);
    ball(skull,dark,.909,.354,s*.725,.044,.075,.029);
    ball(skull,cream,.947,.39,s*.739,.019);
    link(skull,rust,[.437,.654,s*.427],[1.179,.418,s*.564],.168,.079);
    ball(skull,umber,2.164,.232,s*.406,.091,.051,.027).rotation.z=.179;
    for(let i=0;i<11;i++){
      const t=i/10, x=.896+1.465*t, z=s*(.434-.133*t);
      const y=-.304+.218*t-.093*Math.cos(t*PI*2)*.34;
      link(skull,cream,[x,y+.082,z],[x-.037,y-.134-.063*Math.sin(t*PI),z],.068,.007,6);
      link(jaw,cream,[.405+t*1.338,.192,z*.849],[.377+t*1.338,.371+.051*Math.cos(t*2*PI),z*.879],.052,.004,6);
    }
  }
  g.traverse(m=>{if(m.isMesh&&!m.userData.kind)m.userData.kind='scales'});
  return assemble(g);
}

// Architectural details specific to the two facades on Trg Mare Resavkinje.
// Each wall has recessed window openings with separate mullions, sills and blinds.
const ivory=0xeae6da,frameIvory=0xf2eee5, iron=castMetal(0x5d5b5b), nickel=castMetal(0xa49e92);
const recess=0x584937, ashlar=0xc6bba3,thick=.202;
function limestoneStrip(p,x,y,z,w,h,d,c=ivory){
  if(w>.003&&h>.003)box(p,c,x,y,z,w,h,d);
}
function apartment(p,x,y,w,h,seed,white=false,shutter=true,split=w>1.49){
  const f=group(p,x,y,0),trim=white?frameIvory:0x56382b;
  const c=white?0xbdb5a8:0x6b5541;
  box(f,recess,0,h/2,-.182,w,h,.033);
  box(f,trim,0,h/2,-.151,w-.044,h-.017,.051);
  const slot=Math.floor(hash(seed+.23)*4);
  const bars=split?(w>2.26?3:2):1,span=(w-.108)/bars;
  for(let i=0;i<bars;i++){
    const u=(i-(bars-1)*.5)*span;
    decal(f,pane(slot),u,h/2,-.122,span-.046,h-.144);
    if(i>0)box(f,trim,u-span/2,h/2,-.109,.066,h-.073,.032);
  }
  box(f,c,0,.008,-.055,w+.068,.057,.296);
  box(f,white?ivory:iron,0,.036,-.051,w+.076,.013,.294);
  if(shutter){
    const amount=[0,.135,.72,.97,.92,.288,.03,.024][Math.floor(hash(seed+.87)*8)];
    box(f,white?ivory:ashlar,0,h-.034,-.049,w+.031,.139,.136);
    if(amount>.05){
      const height=amount*(h-.065);
      box(f,finish(white?0xf6f1e7:0xe1d4c1,'roller'),0,h-.078-height/2,-.066,w-.032,height,.023);
      box(f,c,0,h-.078-height,-.067,w-.009,.037,.039);
    }
  }
}
function skinLevel(p,left,right,y,h,base,openings){
  let last=left;
  const patch=(x,w,bottom,size)=>limestoneStrip(p,x,bottom+size/2,-thick/2,w,size,thick,base);
  for(const [x,w,b,height,seed,white=false,roller=true] of openings.sort((a,b)=>a[0]-b[0])){
    const x0=x-w/2;
    if(x0<last-.001||x+w/2>right+.001)continue;
    patch((x0+last)/2,x0-last,y,h);
    patch(x,w,y,b);
    patch(x,w,y+b+height,h-b-height);
    apartment(p,x,y+b,w,height,seed,white,roller);
    last=x+w/2;
  }
  patch((last+right)/2,right-last,y,h);
}
function serviceUnit(p,x,y,side=1){
  const g=group(p,x,y,.225);
  box(g,ivory,0,0,0,.924,.599,.39);
  decal(g,plaque(11),0,0,.199,.876,.563);
  for(const s of [-1,1]){
    box(g,iron,s*.31,-.33,0,.046,.052,.526);
    box(g,iron,s*.31,-.23,-.194,.046,.321,.052);
  }
  link(g,0x8c8882,[side*.45,-.01,0],[side*.58,-.219,.04],.023);
  link(g,0x8c8882,[side*.58,-.219,.04],[side*.744,-.276,-.252],.023);
}
function bottleRail(p,x,y,z,h,r=.08,n=7){
  const stem=group(p,x,y,z);
  alongY(stem,[[0,r],[h*.098,r],[h*.14,r*.635],[h*.227,r*.75],[h*.361,r],
    [h*.75,r*.419],[h*.84,r*.71],[h*.907,r*.682],[h,r*.96]],()=>ivory,n);
}
function downpipe(p,x,h){
  col(p,iron,x,h/2,.107,.075,h,.075,8);
  for(let y=1.01;y<h;y+=2.982)box(p,0x61584e,x,y,.092,.195,.054,.195);
  link(p,iron,[x,h,.107],[x,h+.372,.416],.088);
}
function deck(p,y,r,start,end,thickness,c,n=20){
  const arc=Array.from({length:n+1},(_,i)=>{
    const a=start+(end-start)*i/n;
    return [r*Math.sin(a),-r*Math.cos(a)];
  });
  const slab=shapeXY(p,c,[[0,0],...arc],thickness,0);
  slab.rotation.x=-PI/2;slab.position.y=y;
}
function band(p,y,h,r,start,end,c,n=24){
  return mesh(p,new THREE.CylinderGeometry(r,r,h,n,1,true,start,end-start),c,0,y+h/2,0);
}
function surround(p,y,h,r,a0,a1,count,slot=2){
  const d=(a1-a0)/count,length=2*Math.tan(d/2)*r;
  for(let k=0;k<count;k++){
    const a=a0+d*(k+.5),bay=group(p,Math.sin(a)*r,y,Math.cos(a)*r,a);
    box(bay,frameIvory,0,h/2,0,length+.016,h,.069);
    decal(bay,pane(slot),0,h/2,.037,length-.083,h-.107);
    box(bay,0xb7ada1,length/2,h/2,.029,.046,h,.07);
    if(h>1.7)box(bay,ivory,0,h-.322,.051,length,.053,.05);
  }
}
function roundBalcony(p,y,x,z,r,a0,a1,h,kind,gold){
  const b=group(p,x,y,z),arc=a1-a0;
  deck(b,.026,r,a0,a1,.181,ashlar);
  band(b,.093,.131,r+.006,a0,a1,gold);
  band(b,.209,.154,r-.015,a0,a1,gold);
  deck(b,.351,r,a0,a1,.051,ivory);
  const n=Math.max(4,Math.ceil(arc*r/.242));
  if(kind==='glazed'){
    band(b,.363,.642,r-.038,a0,a1,gold);
    surround(b,.986,h-.953,r-.076,a0,a1,Math.ceil(arc*r/.856),2);
    band(b,.998,.046,r+.003,a0,a1,ivory);
  }else{
    let s=a0,e=a1;
    if(kind==='solid'){
      s=a0+arc*.37;e=a1-arc*.109;
      band(b,.383,.659,r-.016,a0,s,gold);
      band(b,.383,.659,r-.016,e,a1,gold);
    }
    if(kind!=='metal'){
      for(let j=0;j<n;j++){
        const a=a0+arc*(j+.5)/n;
        if(a>s-.05&&a<e+.05)bottleRail(b,Math.sin(a)*(r-.109),.391,Math.cos(a)*(r-.109),.603,.076,6);
      }
      band(b,.96,.089,r,a0,a1,ivory);
      band(b,1.049,.052,r+.014,a0,a1,gold);
    }else{
      band(b,.396,.694,r-.016,a0,a1,gold);
    }
    for(let j=0;j<=3;j++){
      const a=a0+arc*j/3;col(b,nickel,Math.sin(a)*(r-.068),1.133,Math.cos(a)*(r-.068),.019,.246,.019,6);
    }
    band(b,1.246,.043,r-.066,a0,a1,nickel);
  }
  for(const a of [a0,a1]){
    const side=group(b,0,0,0,a);
    box(side,gold,0,.591,r*.5,.126,.981,r);
  }
  return b;
}
function foliageTexture(){
  return tileCanvas('thuja',256,512,(ctx,w,h)=>{
    const rand=random(177);
    for(let k=0;k<5900;k++){
      const t=Math.pow(rand(),.69),spread=(.088+.9*t**.62)*w*.5;
      const x=w/2+(rand()+rand()-1)*spread,y=t*(h-43)+23;
      const phase=(x-w/2)/w;
      ctx.strokeStyle=['#638746','#98ac60','#526c38','#304b32','#6b8947'][k%5];
      ctx.lineWidth=2.4+rand()*3.4;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+phase*82+rand()*11-6,y-12-rand()*18);ctx.stroke();
    }
  },false);
}
function shrubs(p,x,z,id){
  const f=group(p,x,0,z),c=castMetal(0x848887);
  alongY(f,[[.02,.221],[.081,.237],[.117,.205],[.472,.295],[.502,.326],[.537,.326]],()=>c,18);
  col(f,0x53402e,0,.544,0,.288,.037);
  for(let k=0;k<12;k++){
    const a=k*PI/6;
    link(f,0xa9a89c,[Math.sin(a)*.201,.095,Math.cos(a)*.201],[Math.sin(a)*.314,.48,Math.cos(a)*.314],.022,.018,5);
  }
  col(f,0x3f542c,0,1.159,0,.231,1.199,.067,9);
  for(let k=0;k<5;k++){
    const t=group(f,0,0,0,k*PI/5+id);
    decal(t,finish(k%2?0xc9cda8:0xf2ebd9,'foliage'),0,1.271,0,.811,1.633);
  }
}
function shopfront(p,left,right,h,style,bays,seed=0){
  const w=right-left,cx=(left+right)/2,span=w/bays;
  const base=style==='clad'?0x49484a:style==='wood'?0x71412e:0x313132;
  const frame=style==='wood'?0x513223:0x29272a,trim=castMetal(0x514f51);
  box(p,base,cx,h/2,-.132,w,h,.242);
  box(p,frame,cx,.137,.012,w,.274,.058);
  const bottom=style==='clad'?.717:.393,top=h-.899;
  for(let j=0;j<bays;j++){
    const x=left+(j+.5)*span,door=j===Math.floor(bays*.38);
    const a=door?.104:bottom,H=top-a;
    box(p,frame,x,(a+top)/2,-.003,span-.191,H,.089);
    const columns=door?2:span>2.79?3:1;
    const ww=(span-.326)/columns;
    for(let k=0;k<columns;k++){
      const u=x+(k-(columns-1)/2)*ww;
      decal(p,pane(4+(j*3+k+seed)%4),u,(a+top)/2,.047,ww-.037,H-.127);
      if(door){
        const s=k===0?1:-1;
        col(p,nickel,u+s*(ww/2-.128),1.184,.137,.024,.786,.024,7);
        for(const y of [.819,1.553])box(p,nickel,u+s*(ww/2-.128),y,.09,.028,.032,.131);
      }
    }
    if(door)box(p,polishedStone(0x695f55),x,.055,.211,span+.07,.11,.464);
    box(p,trim,x,top+.026,.084,span-.09,.099,.156);
    if(style==='wood')box(p,base,x,top-.514,.067,span-.101,.086,.084);
    if(j>0)box(p,base,x-span/2,h*.486,.031,.177,h*.94,.119);
    if(j%2===0){
      box(p,iron,x,top+.297,.077,.111,.199,.186);
        col(p,finish(0xffebbd,'lamp'),x,top+.23,.161,.051,.127,.056,7);
    }
  }
  for(let j=0;j<3;j++)box(p,trim,cx,h-.73+j*.23,.005,w,.016,.041);
  box(p,ashlar,cx,h-.11,.124,w+.108,.218,.466);
  box(p,ivory,cx,h-.106,.339,w+.128,.099,.096);
  box(p,nickel,cx,h+.022,.314,w+.137,.031,.121);
}
function finial(p,x,y,z,r,h,c){
  const base=group(p,x,y,z);
  col(base,iron,0,.053,0,r+.068,.117,r+.042,28);
  const rows=Array.from({length:13},(_,j)=>[.094+h*Math.sin(j*PI/24),Math.max(.016,r*Math.cos(j*PI/24))]);
  alongY(base,rows,()=>c,32);
  for(let k=0;k<12;k++){
    const a=TAU*k/12;
    const point=([y,r])=>[(r+.011)*Math.sin(a),y,(r+.011)*Math.cos(a)];
    for(let j=0;j<rows.length-1;j+=2)link(base,iron,point(rows[j]),point(rows[j+2]),.023,.023,5);
  }
  col(base,iron,0,h+.311,0,.039,.516,.017,8);
}
function rooftop(p,w,d,y,slope,mansard=false){
  const r=group(p,0,y,0);
  if(!mansard)alongY(r,[[0,w/2+.308,d/2+.333],[slope,w/2-d*.438,d*.077]],()=>capTiles(0x985442),4);
  for(let i=0;i<5;i++){
    const x=(i-2)*w*.162,z=(i%2-.5)*d*.346;
    box(r,0xa5644f,x,1.306,z,.618,2.611,.722);
    box(r,ashlar,x,2.611,z,.74,.119,.84);
    for(let k=0;k<4;k++)box(r,0x7a4c3e,x,2.099+k*.106,z,.619,.016,.728);
  }
  const rod=group(r,w*.247,2.215,-d*.127);
  col(rod,iron,0,.821,0,.023,3.23,.021,6);
  link(rod,iron,[-.929,1.721,0],[.724,1.721,0],.023);
  for(let i=0;i<6;i++)link(rod,iron,[-.81+i*.261,1.721,-.34],[-.81+i*.261,1.721,.34],.016,.016,5);
}

function balconyRail(p,x,y,w){
  const railing=group(p,x,y);
  const metal=castMetal(0x8e8949);
  box(railing,ivory,0,.08,.391,w,.159,.813);
  box(railing,metal,0,1.074,.754,w,.042,.055);
  for(let i=0;i<=14;i++)box(railing,metal,(i/14-.5)*w,.603,.754,.021,.914,.023);
  for(const side of [-1,1]){
    box(railing,metal,side*w/2,1.074,.377,.042,.042,.754);
    for(let i=0;i<4;i++)box(railing,metal,side*w/2,.603,.164*i,.021,.914,.023);
  }
}
function atticArch(p,x,y,w,height,light){
  const trim=light?ivory:iron;
  const a=group(p,x,y,.015);
  const arcPoints=Array.from({length:17},(_,i)=>[w*.5*Math.cos(i*PI/16),height*Math.sin(i*PI/16)]);
  shapeXY(a,0x384d59,arcPoints,.048,0);
  for(let j=0;j<16;j++)link(a,trim,[...arcPoints[j],.041],[...arcPoints[j+1],.041],.04,.04,6);
  for(const s of [-1,1])box(a,trim,s*w*.148,height*.466,.057,.053,height*.928,.039);
  box(a,trim,0,0,.031,w+.169,.094,.179);
}
function chimneyCap(p,x,z,y){
  const f=group(p,x,y,z);
  box(f,0xa1513c,0,.858,0,.576,1.712,.652);
  box(f,0x857468,0,1.769,0,.714,.116,.791);
  box(f,0x4c443f,0,1.847,0,.413,.052,.457);
}
function balconyPanel(p,x,y){
  const g=group(p,x,y);
  box(g,0x3e4140,0,.833,.24,.78,.292,.164);
  for(let i=0;i<12;i++){
    const a=i*2.397,c=i%2===0?0xa94236:0xf4aa9b;
    const node=mesh(g,new THREE.DodecahedronGeometry(1),i%3?0x5c7336:c,Math.cos(a)*.365,1.039+hash(i)*.098,.28+Math.sin(a)*.064);
    node.scale.set(.092,.107,.103);
  }
}
function bladeSign(p,x,y,z,w,h,slot,yaw=0){
  const g=group(p,x,y,z,yaw);
  box(g,0x373532,0,0,-.066,w+.055,h+.041,.136);
  decal(g,plaque(slot),0,0,.006,w,h);
}
export function createPrestige(width=31,depth=13){
  const g=group();
  g.name='Prestige • Trg Mare Resavkinje';
  const w=31,d=13,h0=3.783,h=3.042,eaves=h0+4*h,hip=eaves+1.741;
  const yellow=0xe4bf7e,ochre=0xdb9e48,warm=0xf1cf92;
  const front=group(g,0,0,d*.5),left=group(g,-w*.5,0,0,-PI/2),
    rear=group(g,0,0,-d*.5,PI),right=group(g,w*.5,0,0,PI/2);
  box(g,0x594b3f,0,hip/2,0,w-thick*2,hip,d-thick*2);
  for(const [p,span] of [[front,w],[left,d],[right,d],[rear,w]]){
    const side=p===left||p===right,r=span*.5-(side?.196:0);
    // Recess the displays by 6 cm on the narrow side and rear pavements.
    // The terrace and the main entrance retain their original local frame.
    const shop=p===left||p===rear?group(p,0,0,-.06):p;
    shopfront(shop,-r,r,h0,'clad',side?5:11,p===front?0:1);
    for(let i=0;i<4;i++){
      const y=h0+i*h,base=i<2?yellow:ochre;
      let openings=[];
      if(p===front){
        openings.push([-14.241,1.739,.224,2.338,14+i,false,false],[-10.551,1.186,.971,1.541,31+2*i],[-8.126,1.186,.971,1.541,36+i]);
        for(let k=0;k<3;k++){
          const x=-3.778+k*7.455;
          openings.push([x,2.872,.194,2.311,i*11+k,true,false]);
          openings.push([x+3.648,1.381,.954,1.579,i*41-k]);
        }
      }else if(p===left){
        openings=[[4.874,1.726,.239,2.337,25+i,false,false],[.294,2.45,.12,2.394,44+i,false,false],
          [-4.483,1.121,.882,1.64,64+i]];
      }else{
        const count=side?4:9;
        for(let j=0;j<count;j++){
          const x=(j-(count-1)/2)*(span/count);
          openings.push([x,1.701,.875,1.673,341+i*31+j,false]);
        }
      }
      skinLevel(p,-r,r,y,h,base,openings);
      box(p,warm,0,y+.014,.015,r*2,.081,.067);
      box(p,0xbc8a4e,0,y-.047,.008,r*2,.036,.053);
      if(p===left)balconyRail(p,.294,y,3.056);
    }
    for(const [dy,height,depth,color] of [[-.029,.107,.398,warm],[.051,.089,.451,ashlar],[.111,.051,.489,iron]])
      box(p,color,0,eaves+dy,depth/2-.059,r*2+.427,height,depth);
    box(p,warm,0,eaves+.915,-.092,r*2,1.686,.208);
    const arches=side?3:5;
    for(let j=0;j<arches;j++){
      const x=(j-(arches-1)/2)*span/arches;
      if((p===front&&j===0)||(p===left&&j===arches-1))continue;
      atticArch(p,x,eaves+.341,2.39,1.048,false);
    }
    box(p,iron,0,hip-.05,.107,r*2+.571,.124,.444);
    // The last rear drain follows a mullion beyond the sidewalk bend.
    for(const x of side?[-3.068,2.482]:[-11.912,1.141,8.649,p===rear?3.5*w/11:14.888])downpipe(p,x,eaves-.34);
  }
  const curvedStart=-PI*.513,curvedEnd=.124;
  const cornerX=-13.11,cornerZ=-2.324,cornerR=3.56;
  for(let i=0;i<4;i++){
    const y=h0+h*i;
    roundBalcony(front,y,cornerX,cornerZ,cornerR,curvedStart,curvedEnd,h,
      ['solid','solid','solid','glazed'][i],yellow);
    for(let j=0;j<3;j++){
      const x=-3.778+7.455*j;
      const panels=[['solid','glazed','metal','glazed'],['metal','solid','glazed','solid'],['solid','metal','solid','glazed']];
      roundBalcony(front,y,x,-1.01,2.25,-1.111,1.111,h,panels[j][i],yellow);
      if(i===0&&j===1)balconyPanel(front,x,y+.251);
    }
  }
  const corner=group(front,cornerX,eaves,cornerZ);
  deck(corner,0,3.768,curvedStart,curvedEnd,.168,ashlar);
  band(corner,.159,.155,3.712,curvedStart,curvedEnd,warm);
  surround(corner,.305,1.192,3.338,curvedStart,curvedEnd,8,2);
  deck(corner,1.482,3.565,curvedStart,curvedEnd,.189,warm);
  band(corner,1.657,.085,3.593,curvedStart,curvedEnd,iron);
  const cornice=group(front,cornerX,h0-.277,cornerZ);
  deck(cornice,.032,3.829,curvedStart,curvedEnd,.249,ivory);
  band(cornice,.061,.048,3.837,curvedStart,curvedEnd,ashlar);
  band(cornice,.273,.039,3.853,curvedStart,curvedEnd,iron);
  const labelAngle=-.638;
  bladeSign(front,cornerX+Math.sin(labelAngle)*3.671,h0+.576,cornerZ+Math.cos(labelAngle)*3.671,3.493,.986,8,labelAngle);
  for(const [x,y] of [[-6.733,4.31],[-1.178,3.262],[5.971,8.153],[13.357,13.82],[13.536,4.909],[-1.483,11.337]])serviceUnit(front,x,y);
  serviceUnit(left,-1.586,4.577,-1);
  for(const x of [-10.044,-6.889,-.348,2.692,5.844,10.916,13.938])shrubs(front,x,.688,x);
  // The rear corner borders the sidewalk. Keep the shop door at -2.52
  // clear and distribute the same four planters along the wider section.
  for(const x of [-1.012,.595,2.316,4.131])shrubs(left,x,.611,x);
  maraTerrace27(front,{group,mesh,box,col,link,finish,castMetal,decal,T:THREE});
  const awning=group(left,-.361,3.505,.265);awning.rotation.x=.174;
  box(awning,0xd8c9b8,0,-.041,.479,11.917,.085,1.018);
  box(awning,0xb49c83,0,-.119,.982,11.926,.171,.036);
  for(let i=-2;i<=2;i++)box(awning,nickel,2.815*i,-.114,.482,.049,.046,.979);
  rooftop(g,w,d,hip,1.742);
  // The rounded corner projects from the shop cornice. Retain the whole
  // roof silhouette without a cylinder through the storefront and walkway.
  const tower=group(g,-w/2+1.832,0,-d/2+2.194);
  col(tower,warm,0,(eaves+h0)/2,0,2.293,eaves-h0,2.293,28);
  col(tower,ashlar,0,eaves+.032,0,2.582,.281,2.582,28);
  col(tower,ochre,0,eaves+.844,0,2.161,1.568,2.224,28);
  col(tower,ivory,0,hip+.231,0,2.294,.644,2.294,28);
  surround(tower,hip+.499,.895,2.086,-PI,PI,24,1);
  finial(tower,0,hip+1.374,0,2.195,1.879,castMetal(0x514e49));
  g.scale.set(width/w,1,depth/d);
  return assemble(g);
}

// The second building is distinguished by a tall, glazed stair drum and
// three different mansard silhouettes. Keep the proportions independent
// of the modest lot-to-lot adjustments during OSM placement.
function lanternBay(p,x,y0,levels,r,seed,glazed=true){
  const g=group(p,x,y0,0);
  const terracotta=[0xbb6c4e,0xbf907a,0xc99263];
  const height=3.047;
  for(let i=0;i<levels;i++){
    const y=i*height;
    const rim=terracotta[i%3];
    const count=3,a0=-1.376,a1=1.376,angle=(a1-a0)/count;
    for(let j=0;j<count;j++){
      const a=a0+angle*(j+.5),side=group(g,r*Math.sin(a),y,r*Math.cos(a),a);
      const width=2*Math.tan(angle/2)*r;
      box(side,rim,0,.524,0,width+.082,1.053,.158);
      box(side,ashlar,0,1.083,.012,width+.121,.064,.181);
      if(glazed||i===0||i===2){
        box(side,ivory,0,2.048,-.142,width+.052,1.892,.21);
        decal(side,pane((j+seed)%4),0,2.056,-.032,width-.082,1.801);
        if(j===1&&i===0)box(side,finish(0xf7f4ea,'roller'),0,2.036,-.014,width-.08,1.856,.014);
      }else{
        box(side,iron,width/2,2.041,0,.048,1.996,.049);
      }
      box(side,0x846c5a,0,height-.045,0,width+.091,.087,.17);
    }
    deck(g,y,1.069*r,a0,a1,.079,0xb4a490,3);
    if(!glazed&&i===1){
      balconyPanel(g,0,.921+y,r-.134);
      box(g,0x603e2a,0,y+1.927,-.063,1.469,1.914,.161);
      decal(g,pane(1),0,y+1.951,.026,1.332,1.716);
    }
  }
  finial(g,0,height*levels,0,1.145*r,.942,castMetal(0x665751));
}
function mansardWindow(p,x,y,z,w){
  const f=group(p,x,y,z);
  box(f,0x664333,0,.914,.074,w+.184,1.825,.999);
  box(f,0x4c3329,0,.873,.577,w,1.757,.043);
  decal(f,pane(2),0,.852,.603,w-.132,1.548);
  box(f,0x5c4031,0,.881,.629,.052,1.608,.052);
  const blind=hash(x+y)*.767+.322;
  box(f,finish(0x8e5a43,'roller'),0,1.721-blind*.5,.657,w-.057,blind,.049);
  box(f,0xa67c57,0,1.783,.661,w+.129,.213,.163);
  box(f,iron,0,1.937,.207,w+.336,.098,1.266);
  box(f,nickel,0,.137,.571,w+.108,.084,.234);
}
function cupolaShaft(p,y){
  const g=group(p,0,y,-2.019);
  const cream=0xe6d9bc,bar=0xd3b991;
  const a0=-1.173,a1=1.173,n=5,r=3.374;
  for(let i=0;i<4;i++){
    const y=i*3.047;
    deck(g,y,r+.116,a0,a1,.149,bar,10);
    for(let k=0;k<n;k++){
      const angle=(a1-a0)/n,a=a0+(k+.5)*angle,span=2*r*Math.tan(angle/2);
      const s=group(g,r*Math.sin(a),y,r*Math.cos(a),a);
      box(s,cream,0,.518,-.074,span+.084,.928,.249);
      box(s,ivory,0,1.841,-.081,span+.029,1.953,.146);
      if(i===3)box(s,finish(0xd1cabc,'roller'),0,1.836,.018,span-.354,1.704,.062);
      else decal(s,pane((i+1)%4),0,1.847,.001,span-.336,1.747);
      box(s,ivory,0,.924,.042,span-.174,.073,.173);
      box(s,bar,0,2.872,-.05,span+.074,.34,.186);
      box(s,cream,0,2.994,.014,span+.079,.091,.16);
      if(i<3)box(s,ivory,0,1.866,.046,.049,1.721,.057);
    }
    if(i>=2){
      deck(g,y-.033,r+.379,a0,a1,.151,ivory,12);
      band(g,y+.106,.061,r+.389,a0,a1,iron,12);
    }
  }
  const attic=4*3.047;
  col(g,castMetal(0x65574f),0,attic+.388,0,3.689,.811,3.026,32);
  col(g,ivory,0,attic+1.643,0,3.069,1.763,3.069,32);
  for(let k=0;k<11;k++){
    const a=-1.727+k*.345;
    const bay=group(g,3.082*Math.sin(a),attic+.826,3.082*Math.cos(a),a);
    box(bay,0x475564,0,.513,0,.791,.948,.09);
    box(bay,frameIvory,0,.452,.063,.045,.839,.038);
    atticArch(bay,0,.93,.822,.409,true);
  }
  finial(g,0,attic+2.501,0,3.117,2.132,castMetal(0x6e4940));
}
export function createDome(width=32,depth=12){
  const g=group();
  g.name='Kupola • Trg Mare Resavkinje';
  const w=32,d=12,h0=3.677,h=3.047;
  const tile=finish(0xe5d8c3,'clinker'),terracotta=0xb88761,clay=capTiles(0xb35438),roofBase=h0+h*2;
  const front=group(g,0,0,d/2),back=group(g,0,0,-d/2,PI);
  box(g,0x524847,0,roofBase/2,0,w-2*thick,roofBase,d-2*thick);
  for(let side of [-1,1]){
    const wall=group(g,side*w/2,0,0,side*PI/2);
    shopfront(wall,-5.813,5.813,h0,side===1?'wood':'onyx',4);
    for(let i=0;i<2;i++){
      const y=h0+i*h,openings=[];
      for(let j=0;j<3;j++)openings.push([(j-1)*3.75,2.015,.953,1.517,316+i*9+j*2,true]);
      skinLevel(wall,-5.801,5.801,y,h,tile,openings);
      box(wall,terracotta,0,y+.089,.047,11.708,.241,.217);
      box(wall,ivory,0,y+.243,.041,11.756,.071,.161);
    }
    downpipe(wall,5.226,roofBase-.274);
    serviceUnit(wall,-1.856,h0+1.914);
    box(wall,ivory,0,roofBase,.141,d+.59,.256,.748);
    box(wall,iron,0,roofBase+.145,.249,d+.875,.117,.624);
    const wing=group(g,side*10.076,0,0);
    const face=group(wing,0,0,d/2);
    shopfront(face,-5.891,5.891,h0,side>0?'wood':'onyx',4,2);
    for(let i=0;i<2;i++){
      const y=h0+i*h;
      skinLevel(face,-5.924,5.924,y,h,tile,[[-3.464,2.022,.917,1.591,i*9+69+side,true],
        [3.464,2.022,.917,1.591,67+i*13+side,true],[0,1.661,.662,1.891,341+i]]);
      box(face,terracotta,0,y+.09,.017,11.877,.235,.142);
      box(face,0xe2c698,0,y+.251,0,11.852,.083,.109);
    }
    serviceUnit(face,side<0?1.849:-1.86,h0+1.731);
    downpipe(face,side*5.668,roofBase-.277);
    for(const x of [-3.464,3.464])mansardWindow(face,x,roofBase+.589,-.216,2.041);
    box(wing,ivory,0,roofBase,0,12.761,.259,d+1.118);
    box(wing,iron,0,roofBase+.161,0,12.818,.117,d+1.141);
    alongY(wing,[[roofBase+.219,6.376,6.541],[roofBase+3.314,5.384,5.338],
      [roofBase+4.861,1.447,.401]],()=>clay,4);
    for(const z of [-1,1])box(wing,iron,0,roofBase+3.323,z*5.29,10.773,.109,.151);
    chimneyCap(wing,-2.328*side,-.276,roofBase+4.892);
    chimneyCap(wing,1.271*side,2.099,roofBase+4.083);
    lanternBay(face,0,h0,3,.992,side+1,side===-1);
    for(const x of [-4.286,-1.288,4.412])shrubs(face,x,.609,x*side);
    if(side===-1){
      bladeSign(face,0,3.094,.389,4.832,.731,9);
      box(face,iron,0,2.683,.354,11.948,.127,.848);
      for(const x of [-4.071,-2.962,1.849,2.988]){
        const b=group(face,x,0,.851);
        const chair=0xc15532;
        for(const s of [-1,1])for(const t of [-1,1])box(b,chair,.165*s,.347,t*.165,.041,.682,.041);
        box(b,chair,0,.707,0,.432,.074,.441);
        box(b,chair,0,.901,-.181,.419,.412,.061);
        box(b,iron,0,.271,.161,.419,.03,.035);
      }
    }else{
      const veranda=group(face,0,0,.294);
      const wood=0x70402d;
      for(let j=-4;j<=4;j++)box(veranda,wood,j*1.422,1.344,.493,.085,2.668,.085);
      box(veranda,wood,0,.279,.446,11.61,.552,.101);
      box(veranda,wood,0,2.569,.496,11.61,.144,.111);
      box(veranda,0x544036,0,2.784,.307,11.926,.17,1.31).rotation.x=.334;
      for(let j=-7;j<=7;j++)box(veranda,0x996346,j*.749,.279,.509,.062,.54,.042);
      bladeSign(face,0,3.708,1.259,4.482,1.218,10);
    }
  }
  shopfront(back,-w/2,w/2,h0,'clad',10,1);
  for(let j=0;j<2;j++){
    const openings=Array.from({length:9},(_,i)=>[(i-4)*3.579,1.957,.969,1.566,3+i+j*19,true]);
    skinLevel(back,-w/2,w/2,h0+j*h,h,tile,openings);
    box(back,terracotta,0,h0+j*h+.092,.017,w,.172,.096);
  }
  for(const x of [-15.471,-3.427,4.033,15.471])downpipe(back,x,roofBase-.351);
  shopfront(front,-4.151,4.151,h0,'onyx',3);
  for(const s of [-1,1]){
    const x=s*3.596;
    box(front,0x3e3d3f,x,h0+4.576,-.121,1.181,9.337,.278);
    for(let i=0;i<5;i++){
      decal(front,pane(2,0x8d9eab),x,h0+i*1.82+.879,.021,1.016,1.719);
      box(front,ivory,x,h0+i*1.82,.061,1.096,.059,.122);
    }
  }
  const drum=group(g,0,0,-1.475);
  box(drum,0xe6d5b8,0,12.75,0,6.526,6.28,9.129);
  box(drum,0xd5c6ad,0,16.833,0,6.094,2.279,9.111);
  for(let i=0;i<2;i++)for(const sign of [-1,1]){
    const side=group(drum,sign*(i===0?3.267:3.057),0,0,sign*PI/2);
    for(let j=0;j<3;j++){
      const x=(j-1)*2.72;
      box(side,0x5d5a58,x,14.471+i*2.578,.018,1.406,1.488,.17);
      decal(side,pane((j+1)%4),x,14.471+i*2.578,.112,1.264,1.365);
    }
  }
  for(const y of [15.879,18.013])box(drum,iron,0,y,0,6.789,.163,9.794);
  alongY(drum,[[18.107,3.371,4.855],[19.683,.241,3.216]],()=>capTiles(0x835040),4);
  chimneyCap(drum,1.18,-2.217,19.337);
  cupolaShaft(front,h0);
  g.scale.set(width/w,1,depth/d);
  return assemble(g);
}

// An unarmed interpretation of the civic portrait in Kriva čaršija.
export function createStevan(){
  const g=group();g.name='Stevan Sinđelić • Kriva čaršija';
  const black=polishedStone(0x302f2d),cap=polishedStone(0x484744);
  box(g,black,0,.857,0,1.812,1.714,1.689);
  box(g,black,0,.051,0,1.86,.102,1.74);
  box(g,cap,0,1.851,0,2.093,.277,1.923);
  box(g,polishedStone(0x5a5754),0,2.003,0,2.051,.035,1.878);
  decal(g,plaque(12),0,1.093,.849,1.697,.783);
  const f=group(g,0,2.012,0,1.027);
  cloth(f,patinated,[[.006,.453,.761],[.062,.433,.719],[.109,.31,.621],
    [.146,.251,.542],[.174,.19,.481]],.101,36);
  const s=group(f,0,.106,.026);
  const boots=[[-.132,-.319,-.18,.021],[.139,.211,.219,.384]];
  for(const [x,z,kx,kz] of boots){
    const boot=group(s,x,.05,z);
    ball(boot,oxidized,0,.053,.083,.092,.072,.214);
    dab(boot,blackBronze,0,.023,.088,.096,.026,.213);
    dab(boot,patinated,0,.073,.273,.055,.043,.044);
    castLimb(s,oxidized,[x,.137,z],[kx,.551,kz],[[0,.086],[.08,.098],[.33,.091],[.64,.111],
      [.86,.12],[.943,.116],[1,.13]]);
    castLimb(s,softLight,[x,.137,z],[kx,.551,kz],[[.846,.119],[.914,.125]],12);
    ball(s,patinated,kx,.581,kz,.126,.135,.138);
    const hip=[x*.819,.979,-.016];
    castLimb(s,patinated,[kx,.544,kz],hip,[[0,.124],[.108,.13],[.214,.143],[.298,.131],
       [.493,.174],[.719,.187],[.91,.169],[1,.174]],22);
    castLimb(s,oxidized,[kx,.544,kz],hip,[[.108,.131],[.13,.138]],14);
  }
  const torso=group(s,0,.967,0,-.219);
  cloth(torso,patinated,[[-.121,.209,.161],[-.021,.251,.176],[.112,.203,.129],
    [.264,.227,.154,0,.024],[.394,.262,.158,0,.043],[.503,.277,.146,0,.022],
    [.581,.213,.129],[.619,.104,.111]],.057);
  cloth(torso,oxidized,[[.014,.245,.174],[.089,.229,.162],[.142,.224,.153]],.124);
  cloth(torso,softLight,[[.115,.236,.159],[.129,.236,.156]],.061);
  for(const side of [-1,1]){
    const hem=group(torso,side*.188,0,-.037);
    cloth(hem,oxidized,[[.031,.108,.211],[.083,.108,.201],[.29,.077,.192],[.51,.088,.161],[.554,.06,.118]],.062,28);
    link(torso,softLight,[side*.095,.114,.161],[side*.169,.512,.148],.016,.012);
    for(let k=0;k<9;k++){
      const a=PI*k/8;
      dab(hem,softLight,.104*Math.sin(a)*side,.061,.199*Math.cos(a),.016,.016,.017);
    }
  }
  for(let i=0;i<5;i++)dab(torso,softLight,.017,.177+i*.077,.169+.032*Math.sin(i*.801),.019);
  col(torso,patinated,0,.635,.031,.089,.243,.098);
  const head=group(torso,0,.762,.053,-.31);head.rotation.x=-.034;
  head.scale.setScalar(.898);portrait(head,true);
  for(const side of [-1,1]){
    const shoulder=[side*.236,.457,.015],elbow=[side*.356,.204,side>0?-.008:.172],
      cuff=[side*.322,.086,side>0?.137:.346],hand=[side*.281,.043,side>0?.189:.436];
    ball(torso,patinated,...shoulder,.128,.119,.152);
    castLimb(torso,patinated,shoulder,elbow,[[0,.128],[.192,.133],[.278,.124],[.651,.114],[.912,.117],[1,.119]],22);
    ball(torso,patinated,...elbow,.118,.113,.114);
    castLimb(torso,patinated,elbow,cuff,[[0,.109],[.556,.096],[1,.119]],18);
    castLimb(torso,softLight,elbow,cuff,[[.8,.112],[.923,.116]],17);
    link(torso,patinated,cuff,hand,.074,.057);
    glove(torso,...hand,side*.354);
  }
  s.scale.setScalar(.979);
  return assemble(g);
}

// Flush splash pad at Kriva čaršija. The optional smaller basin fits the park
// by the municipal hall. Update a single uniform and the vertical water columns.
export function createFountain(civic=false){
  const g=group(),r=civic?2.5:5,base=civic?.411:0;
  g.name=civic?'Fontana • Opština':'Fontana • Kriva čaršija';
  const rim=polishedStone(0x3c4144),paving=finish(0xa5a59f,'clinker');
  if(civic){
    col(g,0xc0b7a3,0,.184,0,r,.368,r,56);
    col(g,0xebddc6,0,.391,0,r,.106,r,56);
    const edge=mesh(g,new THREE.TorusGeometry(2.335,.126,6,64),0xe2d6c2,0,.433,0);
    edge.rotation.x=PI/2;edge.scale.z=.514;
  }else{
    col(g,rim,0,.012,0,r,.024,r,96);
    col(g,0x525758,0,.016,0,r-.098,.025,r-.098,96);
    col(g,rim,0,.023,0,r-.298,.027,r-.298,96);
    for(let j=0;j<112;j++){
      const a=j*TAU/112;
      box(g,0x858481,Math.sin(a)*4.797,.032,Math.cos(a)*4.797,.012,.009,.19).rotation.y=a;
    }
  }
  const basin=civic?2.163:4.519;
  col(g,paving,0,base+.026,0,basin,.035,basin,88);
  const emitters=[],jets=[],spray=[],foam=[];
  const rand=random(84);
  const rings=civic?[[1,0,1.34],[12,.894,1.156]]:[[1,0,2.55],[6,1.171,2.396],[10,2.47,1.864],[16,3.632,1.369]];
  for(let k=0;k<rings.length;k++){
    const [count,radius,height]=rings[k];
    for(let j=0;j<count;j++){
      const angle=TAU*(j/count+.018*k),x=Math.sin(angle)*radius,z=Math.cos(angle)*radius;
      const phase=angle+k*.71;
      emitters.push([x,z,height,phase]);
      col(g,iron,x,base+.042,z,.099,.022,.099,12);
      col(g,finish(0xffdfae,'lamp'),x,base+.053,z,.062,.012,.062,8);
      for(let i=0;i<157;i++){
        jets.push(x,base+.065,z);
        spray.push(rand(),angle+TAU*rand(),height,phase);
        foam.push(rand(),rand(),rand());
      }
    }
  }
  const out=assemble(g);
  const pool=new THREE.Mesh(new THREE.CircleGeometry(basin-.035,88),new THREE.MeshStandardMaterial({
    color:civic?0x48878a:0x7d9797,transparent:true,opacity:civic?.81:.52,metalness:.44,roughness:.149,
    envMapIntensity:1.08,depthWrite:false
  }));
  pool.position.y=base+.049;pool.rotation.x=-PI/2;pool.receiveShadow=true;
  out.add(pool);
  const phaseWave={value:0},led={value:0};
  if(!civic){
    pool.material.opacity=.64
    pool.material.onBeforeCompile=s=>{
      s.uniforms.phaseWave=phaseWave;s.uniforms.led=led
      s.fragmentShader='uniform float phaseWave, led;\n'+s.fragmentShader
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        vec2 w=vUv*2.-1.;
        float r=length(w);
        float phi=atan(w.y,w.x);
        vec2 p=vec2(2.41*w.y+1.57*w.x,3.56*w.y-1.47*w.x);
        float amp=sin(r*122.-phaseWave*4.9+sin(phi*7.))*.014;
        vec2 ripple=sin(p*24.+phaseWave*2.96)*.012+w*amp;
        normal=normalize(normal+mat3(viewMatrix)*vec3(ripple.x,0.,ripple.y));
      `).replace('#include <opaque_fragment>',`
        float rings=abs(fract(r*29.)-.5);
        float joint=1.-smoothstep(.025,.103,rings);
        float d=1.-smoothstep(0.,12.,length(vViewPosition));
        outgoingLight*=1.-d*.417*joint;
        outgoingLight+=vec3(1.,.668,.285)*led*max(.0,amp*5.);
        #include <opaque_fragment>
      `)
    }
    pool.material.defines={USE_UV:''}
    const halos=new THREE.BufferGeometry()
    halos.setAttribute('position',new THREE.Float32BufferAttribute(emitters.flatMap(([x,z])=>[x,.075,z]),3))
    const flare=new THREE.ShaderMaterial({
      uniforms:{led},blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,
      vertexShader:`void main(){vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=clamp(270./max(.7,-p.z),2.,75.);}`,
      fragmentShader:`uniform float led;void main(){float q=max(0.,1.-2.*length(gl_PointCoord-.5));gl_FragColor=vec4(1.,.715,.473,led*q*q*q);}`
    })
    const lights=new THREE.Points(halos,flare);lights.renderOrder=3;out.add(lights)
  }
  const particles=new THREE.BufferGeometry();
  particles.setAttribute('position',new THREE.Float32BufferAttribute(jets,3));
  particles.setAttribute('signal',new THREE.Float32BufferAttribute(spray,4));
  particles.setAttribute('flow',new THREE.Float32BufferAttribute(foam,3));
  particles.boundingSphere=new THREE.Sphere(V(0,1,0),r+.717);
  const uniforms=THREE.UniformsUtils.merge([THREE.UniformsLib.fog,{seconds:{value:0}}]);
  const water=new THREE.ShaderMaterial({
    uniforms,fog:true,transparent:true,depthWrite:false,
    vertexShader:`
      #include <fog_pars_vertex>
      attribute vec4 signal;
      attribute vec3 flow;
      uniform float seconds;
      varying vec2 sheen;
      void main() {
        float phase=signal.w;
        float lift=signal.z*(.766+.136*sin(seconds*1.593+phase)+.088*cos(seconds*2.321-phase));
        float age=fract(signal.x+seconds*(1.31/sqrt(signal.z)+flow.x*.137));
        float y=4.*age*(1.-age)*lift*(.86+.206*flow.y);
        float a=signal.y+.19*sin(seconds*2.7+phase);
        float spread=(.017+age*age*.283)*(.336+flow.z*.858);
        if(flow.z>.81){spread+=.139*age;y*=.137;}
        vec3 p=position+vec3(cos(a)*spread,y,sin(a)*spread);
        vec4 mvPosition=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mvPosition;
        gl_PointSize=clamp((10.+flow.x*11.)*projectionMatrix[1][1]/max(.45,-mvPosition.z),.8,30.);
        sheen=vec2(flow.y,(.45+.41*flow.x)*(1.-.67*age));
        #include <fog_vertex>
      }`,
    fragmentShader:`
      #include <fog_pars_fragment>
      varying vec2 sheen;
      void main(){
        vec2 uv=gl_PointCoord-.5;
        float radius=length(uv*vec2(1.41,1.));
        if(radius>.5)discard;
        vec3 color=mix(vec3(.42,.73,.91),vec3(1.83,1.949,2.021),sheen.x);
        gl_FragColor=vec4(color,sheen.y*(1.-smoothstep(.12,.5,radius)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`
  });
  const points=new THREE.Points(particles,water);points.name='Vodena magla';points.renderOrder=2;out.add(points);
  const streams=new THREE.InstancedMesh(new THREE.CylinderGeometry(.017,.034,1,7),
    new THREE.MeshStandardMaterial({color:0xa5ced7,metalness:.29,roughness:.104,transparent:true,opacity:.475,
      depthWrite:false,envMapIntensity:1.246}),emitters.length);
  streams.boundingSphere=new THREE.Sphere(V(0,1,0),r+.72);streams.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  streams.name='Mlazevi';streams.renderOrder=1;out.add(streams);
  const mat=new THREE.Matrix4();
  out.userData.update=t=>{
    uniforms.seconds.value=t;phaseWave.value=t;led.value=.178+.89*dusk;
    for(let i=0;i<emitters.length;i++){
      const [x,z,h,phase]=emitters[i];
      const lift=h*(.766+.136*Math.sin(t*1.593+phase)+.088*Math.cos(t*2.321-phase))*.78;
      mat.makeScale(1,lift,1);mat.setPosition(x,base+.052+lift*.5,z);streams.setMatrixAt(i,mat);
    }
    streams.instanceMatrix.needsUpdate=true;
  };
  out.userData.update(0);
  return out;
}

// Civic signage and the filling station share a small generated sheet.
const graphic=i=>finish(0xffffff,'graphic',i);
function publicSheet(){
  return tileCanvas('resava',1024,1024,ctx=>{
    function fill(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
    function text(s,y,h,w,c,face='Arial',weight=700){
      ctx.save();ctx.font=weight+' '+h+'px '+face;ctx.fillStyle=c;
      ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.translate(128,y);ctx.scale(w/ctx.measureText(s).width,1);ctx.fillText(s,0,0);ctx.restore();
    }
    function star(x,y,r){
      ctx.beginPath();
      for(let j=0;j<10;j++){
        const v=j%2?r*.438:r;
        ctx.lineTo(x+Math.sin(j*PI/5)*v,y-Math.cos(j*PI/5)*v);
      }
      ctx.closePath();ctx.fillStyle='#ffda40';ctx.fill();
    }
    const blue='#164788',red='#d93329',ivory='#f4f5ed';
    for(let i=0;i<16;i++){
      ctx.save();ctx.translate((i%4)*256,Math.floor(i/4)*256);
      fill(0,0,256,256,blue);
      if(i===0){
        ctx.save();ctx.transform(1,0,-.031,1,4,0);text('NIS PETROL',134,158,237,'white','Arial',900);ctx.restore();
      }else if(i===1){
        fill(0,0,256,256,'#18396e');
        text('NIS PETROL',56,49,223,ivory);
        fill(6,98,244,14,red);
        text('Drive Cafe',169,44,189,'white');text('СВИЛАЈНАЦ',222,19,187,ivory);
      }else if(i===2){
        fill(0,0,256,256,'#14222d');
        for(let j=0;j<3;j++){
          const c=['#4aa36c','#72bdce','#ce9453'][j];
          fill(12,22+j*77,15,56,c);
          text(['ЕВРО 95','ДИЗЕЛ','ТНГ'][j],51+j*77,29,156,ivory);
        }
      }else if(i>=3&&i<=5){
        text(String(i-2),141,187,97,'#fff');
      }else if(i===6){
        fill(0,0,256,256,'#282d36');
        for(let j=0;j<3;j++){
          fill(24,21+j*79,209,56,'#0b1718');
          text(['0.00  RSD','0.00  L',' 95  ЕВРО'][j],49+j*79,37,179,'#afcdb0','Consolas');
        }
      }else if(i===7){
        fill(0,0,256,256,red);
        text('NIS',100,114,199,'#fff');text('PETROL',196,44,185,'#fff');
      }else if(i===8){
        fill(0,0,256,86,'#c12e38');fill(0,86,256,86,'#183a6b');fill(0,172,256,84,'white');
        fill(54,82,56,86,'#f2e3b4');fill(56,85,52,79,'#b62735');
        ctx.fillStyle='#f7f4e9';ctx.beginPath();ctx.moveTo(61,151);ctx.lineTo(64,101);ctx.lineTo(81,119);ctx.lineTo(101,101);ctx.lineTo(102,151);
        ctx.lineTo(83,131);ctx.closePath();ctx.fill();fill(72,107,21,37,'#b42735');fill(81,107,4,37,'white');fill(72,123,21,5,'white');
        fill(64,63,34,14,'#d5ac46');fill(72,55,17,19,'#dfb03f');fill(79,44,4,15,'#e0af45');
      }else if(i===9){
        fill(0,0,256,256,'#173a77');
        fill(93,71,72,111,'#fffde6');
        fill(98,76,62,102,'#ebbf49');fill(101,79,56,96,'#426097');
        for(let k=0;k<3;k++){
          fill(107+k*16,106,11,38,'#e4d3ba');fill(105+k*16,102,14,10,'#ac5034');
        }
        for(let k=0;k<16;k++)fill(104+k*3,154+Math.sin(k*.538)*6,5,6,'#f1efdc');
      }else if(i===10){
        fill(0,0,256,256,'#153783');
        ctx.save();ctx.translate(127,129);ctx.scale(1,1.4);
        for(let j=0;j<12;j++)star(59*Math.sin(j*PI/6),59*Math.cos(j*PI/6),8.16);
        ctx.restore();
      }else if(i===11){
        fill(0,0,256,256,'#173c71');
        text('РЕПУБЛИКА СРБИЈА',69,20,209,ivory,'Georgia');
        text('ОПШТИНА',121,28,181,ivory,'Georgia');
        text('СВИЛАЈНАЦ',163,33,215,ivory,'Georgia');
        fill(44,202,168,3,'#bfb076');
      }else if(i===12){
        fill(0,0,256,256,'#826448');fill(9,9,238,238,'#a27f52');
        text('ОПШТИНА',117,23,148,'#3f3129','Georgia');
        text('СВИЛАЈНАЦ',153,29,177,'#3f3129','Georgia');
      }else if(i===13||i===14){
        fill(0,0,256,256,'#201f22');
        text(i===13?'РАДНИЧКИ':'СВИЛАЈНАЦ',136,152,232,'#df3739','Arial',900);
      }else if(i===15){
        fill(0,0,256,256,'#b92832');
        fill(10,11,236,234,'#251d1d');fill(13,14,230,228,'#bd272d');
        text('ФК РАДНИЧКИ',66,23,161,'#ffdfbd','Arial',900);
        text('БОЈАЧА',132,64,186,'#fff5dc','Arial',900);
        text('С В И Л А Ј Н А Ц',194,23,163,'#fff3d8','Georgia',500);
      }
      ctx.restore();
    }
  },false);
}
// Thin rippled flags. Geometry is wind-shaped at rest and also accepts the
// game's time source when updates are enabled near the player.
function flags(parent,list){
  const positions=[],uv=[],indices=[],motion=[];
  for(const [x,y,z,w,h,yaw,slot] of list){
    const columns=18,rows=5,base=positions.length/3;
    for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){
      const u=i/columns,v=j/rows;
      const rx=u*w,rz=0;
      positions.push(x+Math.cos(yaw)*rx+Math.sin(yaw)*rz,y-v*h-.12*w*u*u,z-Math.sin(yaw)*rx+Math.cos(yaw)*rz);
      motion.push(u,v,yaw,x*.79);
      uv.push(((slot%4)+.014+.972*u)/4,(3-Math.floor(slot/4)+.986-.972*v)/4);
      if(i&&j){
        const a=base+j*(columns+1)+i;
        indices.push(a-1,a,a-columns-1,a-1,a-columns-1,a-columns-2);
      }
    }
  }
  const geo=new THREE.BufferGeometry(),pos=new THREE.Float32BufferAttribute(positions,3);
  pos.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position',pos);geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(indices);
  const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map:publicSheet(),side:THREE.DoubleSide,roughness:.924}));
  m.castShadow=true;m.receiveShadow=true;m.name='Zastave';parent.add(m);
  parent.userData.update=t=>{
    for(let i=0;i<pos.count;i++){
      const j=i*4,u=motion[j],v=motion[j+1],yaw=motion[j+2],q=motion[j+3];
      const f=u*10.66+v*1.8-t*3.54+q;
      const a=u*(.18*Math.sin(f)+.046*Math.sin(f*2.195));
      pos.setXYZ(i,positions[i*3]+Math.sin(yaw)*a,positions[i*3+1]+.079*u*Math.sin(f*.58),positions[i*3+2]+Math.cos(yaw)*a);
    }
    pos.needsUpdate=true;geo.computeVertexNormals();
  };
  parent.userData.update(0);
}
export function createFuel(){
  const g=group();g.name='NIS Petrol • Benzinska stanica';
  const blue=0x164789,red=0xc43931,white=0xe8e8e4,shadow=0x2d3337,chrome=castMetal(0x939aa3);
  const glow=finish(0xf9fcfd,'lamp');
  const silk=[];
  const canopy=group(g,0,0,-.731);
  box(canopy,white,0,4.557,0,19.953,.344,10.481);
  box(canopy,blue,0,5.011,0,19.999,.657,10.525);
  box(canopy,red,0,4.64,0,20,.124,10.525);
  box(canopy,chrome,0,5.368,0,19.998,.057,10.52);
  for(let j=0;j<21;j++)box(canopy,0xb3b4b4,0,4.382,(j-10)*.495,19.86,.018,.021);
  for(const s of [-1,1]){
    const long=group(canopy,0,0,s*5.263,s===1?0:PI);
    decal(long,graphic(0),-6.667,5.023,.004,3.88,.527);
    const short=group(canopy,s*10,0,0,s*PI/2);
    decal(short,graphic(0),.052,5.023,.004,3.88,.527);
  }
  for(const x of [-8.71,-3.043,3.043,8.71])for(const z of [-3.95,0,3.95]){
    box(g,iron,x,4.346,z,.732,.082,.416);
    box(g,glow,x,4.299,z,.619,.017,.322);
  }
  for(let j=0;j<3;j++){
    const x=(j-1)*6,station=group(g,x,0,0);
    box(station,0xb1afa8,0,.116,0,1.56,.232,6.8);
    box(station,0xf5c33b,0,.131,0,1.566,.08,6.809);
    box(station,chrome,0,2.306,0,.422,4.179,.422);
    box(station,blue,0,1.005,0,.526,1.592,.516);
    for(const s of [-1,1]){
      const pump=group(station,0,0,s*1.652,s===1?0:PI);
      box(pump,shadow,0,.306,0,.828,.191,1.218);
      box(pump,blue,0,.776,0,.711,.941,1.131);
      box(pump,white,0,1.352,0,.73,.713,1.101);
      box(pump,shadow,0,1.729,0,.773,.086,1.195);
      for(const k of [-1,1]){
        const f=group(pump,k*.371,0,0,k*PI/2);
        decal(f,graphic(6),0,1.369,.003,.79,.514);
        decal(f,graphic(0),0,.852,.001,.789,.178);
        for(let t=0;t<3;t++)box(f,[0x4d9949,0x383534,0xe9bb49][t],-.257+.256*t,1.048,.013,.168,.056,.033);
      }
      for(let t=0;t<2;t++){
        const side=t===0?-1:1;
        box(pump,t===0?0x276750:0x393b3e,.195*side,1.409,.61,.117,.238,.118);
        const hose=new THREE.CatmullRomCurve3([
          V(.192*side,1.315,.632),V(.29*side,.818,.69),V(.272*side,.456,.647),
          V(.194*side,.401,.601),V(.153*side,.721,.548)
        ]);
        mesh(pump,new THREE.TubeGeometry(hose,12,.022,6,false),0x292b2f);
      }
      const sign=group(station,0,3.73,s*.232,s===1?0:PI);
      box(sign,blue,0,0,0,.776,.831,.114);
      decal(sign,graphic(j+3),0,0,.061,.673,.787);
      for(const k of [-1,1]){
        col(station,0xe3a933,.514*k,.614,3.082*s,.072,.778,.072,8);
        col(station,shadow,.514*k,.841,3.082*s,.075,.104,.075,8);
      }
    }
    if(j!==1){
      col(station,chrome,0,1.824,-3.109,.032,3.284,.032,8);
      silk.push([x,3.446,-3.109,.704,1.38,.187,7]);
    }
  }
  const pylon=group(g,9,0,5);
  box(pylon,shadow,0,.283,0,1.733,.566,.546);
  box(pylon,blue,0,3.273,0,1.69,5.604,.487);
  box(pylon,red,0,4.229,0,1.724,.136,.511);
  for(const yaw of [0,PI]){
    const f=group(pylon,0,0,0,yaw);
    decal(f,graphic(1),0,5.113,.246,1.6,1.593);
    decal(f,graphic(2),0,3.052,.248,1.493,1.992);
    box(f,white,0,1.116,.246,1.317,.063,.023);
  }
  const out=assemble(g);flags(out,silk);return out;
}

// Opštinska uprava on Trg heroja. The central brass doors and tall portico
// stand proud of two rose-coloured wings over a high, dark basement.
export function createTownHall(width=42.8,depth=19.9){
  const g=group(),w=42.8,d=19.9,h=11.472;
  g.name='Opštinska uprava • Trg heroja';
  const plinth=polishedStone(0x51423d),rose=0xe2b7a9,pink=0xd7ad9e,light=0xf7f3e8;
  const cut=0xb28479,brown=0x4c3531,wood=0x734d35,gold=castMetal(0xcaa36a),trim=0xdfd9ca;
  const front=group(g,0,0,d/2);
  box(g,0x624d46,0,h*.498,0,w-thick*2,h*.996,d-thick*2);
  function ornament(p,x,y,high=false,center=false){
    const f=group(p,x,y,0);
    const height=high?2.445:2.112;
    box(f,light,0,height*.5,-.089,.061,height,.055);
    box(f,light,0,height*.68,-.077,1.279,.079,.055);
    for(const side of [-1,1]){
      box(f,trim,side*.689,height/2,.041,.094,height,.109);
      box(f,light,side*.752,height/2,.041,.061,height,.142);
    }
    box(f,ivory,0,-.031,.061,1.673,.089,.201);
    box(f,light,0,height+.013,.042,1.621,.116,.148);
    box(f,trim,0,height+.104,.074,1.657,.077,.219);
    if(center)return;
    box(f,light,0,height+.411,.042,1.542,.557,.136);
    box(f,light,0,height+.734,.048,1.677,.117,.195);
    for(let j=-1;j<=1;j++){
      if(high)col(f,rose,j*.419,height+.411,.127,.104,.036,.104,16).rotation.x=PI/2;
      else box(f,pink,j*.406,height+.411,.126,.217,.211,.036);
    }
    if(high){
      shapeXY(f,light,[[-.912,height+.801],[.912,height+.801],[.593,height+1.021],[-.593,height+1.021]],.145,.007);
      box(f,light,0,height+1.331,.045,1.16,.694,.122);
    } else{
      box(f,trim,0,height+1.04,.044,1.736,.451,.143);
      box(f,brown,0,height+1.04,.124,1.398,.299,.047);
    }
  }
  function facade(p,left,right,bays,side=false){
    const span=right-left,cx=(left+right)/2,pitch=span/bays;
    const slots=Array.from({length:bays},(_,i)=>left+pitch*(i+.5));
    const ground=slots.map((x,j)=>[x,1.312,.711,2.112,346+j,true,false]);
    const upper=slots.map((x,j)=>[x,1.312,.692,2.445,537+j,true,false]);
    box(p,plinth,cx,.531,-.072,span,1.062,.372);
    box(p,brown,cx,1.111,.029,span,.134,.248);
    skinLevel(p,left,right,1.173,4.386,pink,ground);
    skinLevel(p,left,right,5.559,5.912,rose,upper);
    for(let i=0;i<7;i++){
      const y=1.408+i*.508;
      if(y<1.88||y>4.01)box(p,cut,cx,y,.006,span,.025,.023);
      else for(let j=0;j<=bays;j++){
        const l=j===0?left:slots[j-1]+.772,r=j===bays?right:slots[j]-.772;
        box(p,cut,(l+r)/2,y,.006,r-l,.024,.017);
      }
    }
    for(const [y,hh,proj,c] of [[5.284,.112,.088,trim],[5.622,.578,.035,brown],[5.988,.133,.115,ivory],
      [10.213,.118,.11,ivory],[10.671,.822,.063,brown],[11.077,.121,.214,ivory],
      [11.194,.128,.285,trim],[11.324,.148,.385,light],[11.438,.078,.482,iron]]){
      box(p,c,cx,y,proj*.5,span+(y>10.99?.522:0),hh,proj);
    }
    for(let j=0;j<slots.length;j++){
      const x=slots[j];
      ornament(p,x,1.884);
      ornament(p,x,6.251,true);
      box(p,light,x,5.57,.097,1.811,.937,.143);
      box(p,brown,x,5.62,.183,1.484,.497,.042);
      box(p,iron,x,5.419,.235,.385,.136,.173).rotation.x=-.284;
      box(p,light,x,10.686,.133,1.221,.817,.182);
      box(p,trim,x,10.287,.154,1.435,.123,.22);
      if(!side&&j%2===1){
        serviceUnit(p,x+1.348,7.192);
        if(j%4===1)serviceUnit(p,x-1.355,3.419,-1);
      }
      if(j!==slots.length-1){
        const mid=x+pitch/2;
        box(p,iron,mid,.488,.132,.729,.392,.059);
        for(let n=-2;n<=2;n++)box(p,0x2b2624,mid,.49+n*.068,.177,.649,.027,.035);
      }
    }
    downpipe(p,left+.231,11.054);
    if(!side)downpipe(p,right-.231,11.054);
  }
  for(const s of [-1,1]){
    facade(group(g,s*w/2,0,0,s*PI/2),-d/2+.205,d/2-.205,5,true);
    facade(front,s===-1?-w/2:4.03,s===-1?-4.03:w/2,4);
  }
  facade(group(g,0,0,-d/2,PI),-w/2,w/2,10);
  const portico=group(front,0,0,1.244);
  box(portico,rose,0,6.095,-.824,8.174,12.19,1.231);
  box(portico,pink,0,2.754,-.099,8.192,5.508,.211);
  box(portico,plinth,0,.544,-.675,8.232,1.09,1.534);
  box(portico,wood,0,1.884,.04,3.411,2.874,.095);
  const arc=Array.from({length:21},(_,i)=>[1.702*Math.cos(PI*i/20),3.239+.956*Math.sin(PI*i/20)]);
  shapeXY(portico,0x4c453a,arc,.105,.01);
  for(let i=0;i<20;i++){
    link(portico,gold,[...arc[i],.109],[...arc[i+1],.109],.041);
    if(i%4===0)link(portico,gold,[0,3.241,.113],[...arc[i],.113],.023);
  }
  for(let i=0;i<=6;i++){
    const a=PI*i/6;
    link(portico,cut,[1.772*Math.cos(a),3.243+.997*Math.sin(a),.013],
      [2.341*Math.cos(a),3.243+1.693*Math.sin(a),.013],.013,.013,5);
  }
  for(let i=0;i<5;i++){
    const y=1.378+i*.451;
    for(const s of [-1,1])box(portico,cut,s*2.945,y,.014,2.258,.028,.017);
  }
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.811;
    box(portico,gold,x,2.066,.103,.816,2.347,.094);
    decal(portico,pane(2,0xc3aa83),x,2.198,.154,.707,1.816);
    box(portico,gold,x,2.528,.176,.731,.054,.049);
    if(i===1||i===2)box(portico,gold,x,1.934,.197,.056,.439,.119);
  }
  box(portico,gold,0,3.271,.122,3.417,.122,.094);
  for(let j=0;j<6;j++){
    const z=1.259-j*.201;
    box(portico,0xb8afa1,0,.081+j*.155,z,3.579,.162,.23);
    box(portico,ivory,0,.155+j*.155,z+.108,3.622,.027,.035);
  }
  for(const s of [-1,1]){
    box(portico,plinth,s*1.984,.542,.721,.429,1.084,1.388);
    box(portico,polishedStone(0x63534b),s*1.984,1.117,.721,.481,.072,1.411);
    box(portico,iron,s*2.374,2.724,.025,.893,.637,.088);
    decal(portico,graphic(s>0?11:12),s*2.374,2.724,.079,.856,.606);
    box(portico,light,s*3.728,4.811,.041,.518,.959,.132);
    box(portico,pink,s*3.728,4.911,.127,.299,.298,.036);
  }
  skinLevel(portico,-4.091,4.091,5.461,6.866,rose,[-2.039,0,2.039].map((x,j)=>[x,1.312,1.123,2.445,103+j,true,false]));
  for(let j=-1;j<=1;j++){
    const x=j*2.039;
    ornament(portico,x,6.584,true,true);
    box(portico,light,x,6.021,.048,2.049,1.041,.151);
    box(portico,brown,x,6.053,.136,1.257,.537,.033);
    box(portico,iron,x,5.862,.19,.436,.137,.139);
  }
  for(let j=0;j<4;j++){
    const x=(j-1.5)*2.039;
    box(portico,light,x,8.332,.075,.312,5.877,.174);
    box(portico,trim,x,10.793,.131,.425,.181,.212);
    box(portico,light,x,6.533,.132,.479,.141,.229);
  }
  for(const [y,height,w,z,c] of [[5.479,.176,8.422,.176,light],[9.814,.082,6.433,.133,light],
    [10.186,.091,6.411,.139,light],[10.96,.156,8.38,.176,light],
    [11.551,1.046,8.192,.08,brown],[12.104,.164,8.411,.217,light],
    [12.275,.186,8.686,.32,trim],[12.408,.159,8.964,.414,light]]){
    box(portico,c,0,y,z*.5,w,height,z);
  }
  for(let j=0;j<4;j++){
    const x=(j-1.5)*2.039;
    for(const s of [-1,1])box(portico,light,x+.21*s,11.551,.135,.165,1.072,.157);
  }
  const clay=capTiles(0xa25541);
  alongY(g,[[h,21.93,10.451],[h+2.954,11.891,.18]],()=>clay,4);
  box(g,wood,0,h+2.931,0,23.712,.172,.266);
  const cap=group(portico,0,0,-2.877);
  alongY(cap,[[12.479,4.533,3.349],[13.899,.047,.553]],()=>clay,4);
  for(const s of [-1,1]){
    link(g,wood,[s*21.93,h,-10.452],[s*11.891,h+2.96,-.18],.073);
    link(g,wood,[s*21.93,h,10.452],[s*11.891,h+2.96,.18],.073);
  }
  col(portico,iron,-3.769,14.629,-.289,.024,5.039,.016,6);
  const standards=[];
  for(let i=0;i<3;i++){
    const x=(i-1)*2.021;
    link(portico,gold,[x,5.752,.069],[x,7.851,1.383],.033,.024);
    ball(portico,gold,x,7.865,1.403,.048);
    standards.push([x*width/w,7.792,(d/2+2.584)*depth/d,1.462,.849,-.118,8+i]);
  }
  g.scale.set(width/w,1,depth/d);
  const out=assemble(g);flags(out,standards);return out;
}

// FK Radnički, Stadion Bojača. Local z follows the long axis of the GIS pitch.
// The west clubhouse replaces the imported FK Radnički footprint 398033592.
function turfTexture(){
  return tileCanvas('bojača',768,1152,(ctx,w,h)=>{
    const image=ctx.createImageData(w,h),bytes=image.data;
    const clumps=periodicNoise(71,394,1.12),fields=periodicNoise(12,735,.737),
      cuts=periodicNoise(37,187,4.1),rand=random(5412);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const u=x/w,v=y/h,px=u*73.4-36.7,pz=v*109-54.5;
      const a=clumps(u,v)-.5,b=fields(u,v)-.5,c=cuts(u,v)-.5;
      const mow=5.1*Math.tanh(Math.sin((pz+51.66)*PI/5.74)*7.2);
      const coarse=a*21+b*22+c*13+(rand()-.5)*29;
      const wear=Math.max(Math.exp(-px*px/55-(Math.abs(pz)-50)**2/16),
        .652*Math.exp(-(px*px+pz*pz)/18))*.75;
      const worn=sat(wear+.147*a+.149*b-.021);
      const i=(x+w*y)*4;
      bytes[i]=95+mow+coarse+worn*74;
      bytes[i+1]=131+mow+coarse*1.037+worn*17;
      bytes[i+2]=60+mow+coarse*.815+worn*38;
      bytes[i+3]=255;
    }
    ctx.putImageData(image,0,0);
  },false);
}
function pitchStripe(g,x,z,width,depth,y=.038,color=0xeee9d8){
  decal(g,color,x,y,z,width,depth).rotation.x=-PI/2;
}
function stadiumNets(){
  const vertices=[],uv=[],index=[];
  function quad(a,b,c,d,w,h){
    const k=vertices.length/3;
    vertices.push(...a,...b,...c,...d);
    uv.push(0,0,w,0,w,h,0,h);index.push(k,k+1,k+2,k,k+2,k+3);
  }
  for(const s of [-1,1]){
    const z=51.66*s;
    quad([-3.665,0,z+s*1.968],[3.665,0,z+s*1.968],[3.665,2.428,z+s*.961],[-3.665,2.428,z+s*.961],57,20);
    quad([-3.665,2.428,z],[3.665,2.428,z],[3.665,2.428,z+s*.961],[-3.665,2.428,z+s*.961],57,8);
    for(const side of [-1,1]){
      const x=side*3.662;
      quad([x,0,z],[x,0,z+s*1.968],[x,2.428,z+s*.961],[x,2.428,z],12,20);
    }
  }
  const geom=new THREE.BufferGeometry();
  geom.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geom.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geom.setIndex(index);geom.computeVertexNormals();
  const map=tileCanvas('mreža',128,128,ctx=>{
    ctx.fillStyle='#edeae4';ctx.fillRect(0,0,4,128);ctx.fillRect(0,0,128,4);
  });
  const nets=new THREE.Mesh(geom,new THREE.MeshBasicMaterial({map,transparent:true,opacity:.792,
    depthWrite:false,side:THREE.DoubleSide}));
  nets.name='Mreže';return nets;
}
function clubHouse(g){
  const paint=0xaf2730, oxide=0x852125,roof=capTiles(0x914432),black=0x26232a;
  const hall=group(g,-57.45,0,-10.5,PI/2);
  const facade=group(hall,0,0,4.925);
  box(hall,paint,0,1.805,0,51.57,3.61,9.85);
  box(hall,black,0,.888,0,51.62,.423,9.901);
  box(hall,0x696054,0,.132,0,51.668,.264,9.942);
  box(hall,iron,0,3.642,0,52.07,.215,10.292);
  alongY(hall,[[3.741,26.217,5.193],[5.73,24.867,.119]],()=>roof,4);
  box(hall,0x914333,0,5.691,0,49.702,.181,.235);
  for(let j=-2;j<=2;j++){
    const x=j*9.911;
    downpipe(facade,x+1.736,3.298);
    box(hall,0x925241,x+.762,5.332,-.547,.512,1.243,.532);
    box(hall,0x725a4a,x+.762,5.985,-.547,.593,.114,.617);
  }
  const annex=group(g,-63.5,0,-28,PI/2);
  box(annex,0xa13a32,0,1.81,0,16.54,3.62,2.442);
  box(annex,black,0,.884,0,16.586,.409,2.49);
  box(annex,roof,0,3.992,.016,16.946,.216,3.128).rotation.x=-.312;
  for(let j=-2;j<=2;j++){
    const x=j*3.069;
    box(annex,ivory,x,2.161,-1.246,1.838,1.39,.063);
    const rear=group(annex,x,2.161,-1.293,PI);
    decal(rear,pane(1),0,0,0,1.738,1.288);
    box(rear,ivory,0,0,.019,.052,1.298,.036);
  }
  const back=group(hall,0,0,-4.936,PI);
  for(let j=0;j<9;j++){
    const x=-6.021+j*3.767;
    box(back,ivory,x,2.198,.04,1.844,1.276,.102);
    decal(back,pane(j%3),x,2.194,.094,1.738,1.147);
    box(back,ivory,x,2.181,.116,.059,1.159,.027);
  }
  for(const side of [-1,1]){
    const end=group(hall,25.795*side,0,0,side*PI/2);
    box(end,black,0,1.343,.041,2.061,2.488,.062);
    for(const x of [-.468,.468]){
      box(end,0x7b382e,x,1.311,.082,.893,2.327,.054);
      decal(end,pane(2),x,1.775,.111,.681,.928);
    }
  }
  // Open concrete terraces in club colours. Five rows, two banks, 40 places per row.
  for(const side of [-1,1]){
    const stand=group(facade,side*13.116,0,0);
    const seat=[0xae2730,0xb02b2f,0xa92a2e,0xb82d34];
    for(let row=0;row<5;row++){
      const top=.34*(row+1),z=4.84-1.016*row;
      box(stand,row%2?black:paint,0,top*.5,z,21.094,top,1.056);
      box(stand,0x6a6059,0,top-.021,z,21.108,.052,1.073);
      for(let i=0;i<40;i++){
        const x=(i-19.5)*.488;
        box(stand,seat[(i+row*3)%4],x,top+.021,z+.227,.471,.041,.478);
      }
      for(const s of [-1,1]){
        box(stand,0xb4aea1,s*10.173,top-.085,z+.343,.716,.177,.366);
      }
    }
    for(let j=0;j<=7;j++){
      const x=(j-3.5)*2.99;
      col(stand,black,x,.589,5.161,.026,1.167,.026,7);
    }
    link(stand,black,[-10.47,1.174,5.161],[10.47,1.174,5.161],.036);
    for(const end of [-10.456,10.456]){
      link(stand,black,[end,1.174,5.161],[end,2.638,.272],.032);
      link(stand,black,[end,1.72,.272],[end,2.638,.272],.033);
    }
  }
  box(facade,oxide,0,1.401,.042,4.873,2.809,.076);
  box(facade,black,0,1.303,.107,2.442,2.606,.136);
  for(const x of [-.579,.579]){
    box(facade,0x34343b,x,1.248,.203,1.036,2.493,.061);
    decal(facade,pane(2),x,1.794,.244,.869,1.111);
    box(facade,nickel,x*.254,1.141,.274,.036,.409,.046);
  }
  const canopy=group(facade,0,0,2.39);
  for(let i=-2;i<=2;i++){
    const x=i*1.89;
    col(canopy,nickel,x,3.51,.304,.064,3.821,.064,8);
    link(canopy,iron,[x,5.462,-1.643],[x,5.652,1.683],.046);
  }
  box(canopy,nickel,0,5.56,0,8.445,.074,3.497).rotation.x=-.057;
  box(canopy,black,0,3.018,1.788,13.688,.976,.146);
  decal(canopy,graphic(13),-4.126,3.018,1.866,5.214,.897);
  decal(canopy,graphic(14),4.126,3.018,1.866,5.214,.897);
  decal(canopy,graphic(15),0,3.018,1.868,2.896,.923);
  for(const x of [-1.721,1.721]){
    col(facade,redSteel,x,1.276,3.992,.056,2.552,.056,8);
    col(facade,redSteel,x,1.276,8.587,.056,2.552,.056,8);
    link(facade,redSteel,[x,2.519,3.992],[x,2.519,8.587],.046);
    for(let i=0;i<15;i++)col(facade,redSteel,x,1.239,4.019+i*.304,.014,2.439,.014,5);
  }
  box(facade,0xb2a590,0,.021,5.526,3.359,.042,10.798);
  box(g,0xb2a590,-41.613,.023,-5.129,3.364,.046,13.621);
  box(g,0xb2a590,-38.305,.024,0,3.288,.048,3.364);
  for(const s of [-1,1]){
    const bench=group(g,-37.2,0,7*s,PI/2);
    for(let j=0;j<4;j++)box(bench,0x956947,0,.531,-.249+j*.156,6.352,.076,.139);
    for(const i of [-2.75,-.921,.921,2.75]){
      box(bench,black,i,.264,0,.084,.527,.471);
      box(bench,iron,i,.466,0,.11,.077,.616);
    }
  }
}
const redSteel=castMetal(0xd02c30);
export function createStadium(){
  const g=group();g.name='Stadion Bojača • FK Radnički';
  const halfW=33.49,halfD=51.66,chalk=0xece8d6,h=.039;
  for(const s of [-1,1]){
    pitchStripe(g,s*halfW,0,.125,halfD*2);
    pitchStripe(g,0,s*halfD,halfW*2,.125);
    const post=castMetal(0xf6f4e9);
    link(g,post,[-3.665,2.441,s*halfD],[3.665,2.441,s*halfD],.057,.057,10);
    for(const end of [-1,1]){
      const x=end*3.665;
      col(g,post,x,1.226,s*halfD,.058,2.453,.058,10);
      link(g,post,[x,2.439,s*halfD],[x,2.439,s*(halfD+.96)],.03);
      link(g,post,[x,2.439,s*(halfD+.96)],[x,.034,s*(halfD+1.969)],.031);
      link(g,post,[x,.041,s*halfD],[x,.041,s*(halfD+1.969)],.038);
      const angle=Math.atan2(s,-end);
      mesh(g,new THREE.RingGeometry(.947,1.053,12,1,angle-PI/4,PI/2),chalk,end*halfW,h,s*halfD).rotation.x=-PI/2;
      col(g,ivory,end*halfW,.817,s*halfD,.018,1.634,.018,7);
      const flag=group(g,end*halfW,1.572,s*halfD,s*.256);
      shapeXY(flag,0xe4aa2b,[[0,0],[.488,-.151],[0,-.296]],.012,0);
    }
    for(const [half,depth] of [[20.16,16.5],[9.16,5.5]]){
      pitchStripe(g,0,s*(halfD-depth),half*2,.113);
      for(const x of [-half,half])pitchStripe(g,x,s*(halfD-depth*.5),.114,depth);
    }
    col(g,chalk,0,h,s*(halfD-11),.146,.009,.146,16);
    const f=Math.acos(5.5/9.15);
    mesh(g,new THREE.RingGeometry(9.089,9.211,40,1,s*PI/2-f,2*f),chalk,0,h,s*(halfD-11)).rotation.x=-PI/2;
  }
  pitchStripe(g,0,0,66.98,.119);
  mesh(g,new THREE.RingGeometry(9.09,9.21,96),chalk,0,h,0).rotation.x=-PI/2;
  col(g,chalk,0,h,0,.159,.008,.159,20);
  clubHouse(g);
  const out=assemble(g);
  const turfMap=turfTexture();
  const turf=new THREE.Mesh(new THREE.PlaneGeometry(73.4,109),new THREE.MeshStandardMaterial({
    map:turfMap,bumpMap:turfMap,bumpScale:.189,roughness:.976,envMapIntensity:.593
  }));
  turf.rotation.x=-PI/2;turf.position.y=.024;turf.receiveShadow=true;turf.name='Travnjak';
  out.add(turf,stadiumNets());
  return out;
}

export function createRail(){
 const root=group()
 const stone=0xb39c72,edging=0x887454,sill=0x795341,brown=0x51392f
 function arch(p,x,y,z,w,h,entry=false){
  const a=group(p,x,y,z),r=w*.5,spring=h-r
  const arc=Array.from({length:15},(_,i)=>[r*Math.cos(i*PI/14),spring+r*Math.sin(i*PI/14)])
  shapeXY(a,0x261e1b,[[-r,0],[r,0],...arc],.06,0)
  box(a,entry?brown:0x364749,0,spring/2,.07,w-.08,spring,.05)
  if(spring>.24)decal(a,pane(3,0x49585d),0,spring*.5,.105,w-.25,spring-.15)
  for(let u of [-.5,0,.5])box(a,0x402a20,u*r,spring/2,.132,.057,spring,.058)
  box(a,brown,0,spring*.4,.13,w,.095,.055)
  box(a,sill,0,spring,.122,w,.075,.066)
  for(let i=0;i<14;i++){
   let angle=PI*(i+.5)/14
   const rad=r+.075
   box(a,i===6||i===7?0xd0b687:edging,rad*Math.cos(angle),spring+rad*Math.sin(angle),.076,.155,rad*.226,.14).rotation.z=angle
  }
  for(let side of [-1,1])box(a,edging,side*(r+.07),spring*.5,.06,.142,spring,.117)
  if(entry){
   for(let i=0;i<3;i++)box(a,0x807a70,0,-.091-i*.158,.34+.285*i,w+.85,.18,.72)
   for(let i of [-1,1])box(a,brown,i*w*.22,.37,.12,w*.4,.74,.09)
  }
 }
 function wing(x,z,w,d,h,slope){
  let a=group(root,x,0,z)
  box(a,stone,0,h*.5,0,w,h,d)
  box(a,0x887c6c,0,.41,0,w+.11,.82,d+.115)
  box(a,sill,0,h-.26,0,w+.205,.23,d+.23)
  box(a,edging,0,h-.084,0,w+.65,.18,d+.67)
  alongY(a,[[h,w*.5+.53,d*.5+.53],[h+slope,Math.max(.6,w*.5-d*.33),.24]],()=>capTiles(0x9e5839),4)
  box(a,sill,0,h+slope,0,Math.max(1,w-d*.65),.17,.52)
  for(let s of [-1,1]){
    box(a,iron,0,h+.08,s*(.5*d+.453),w+1.05,.107,.12)
    for(let t of [-1,1])col(a,iron,(w*.5-.21)*t,h*.5,s*(d*.5+.14),.063,h,.063,7)
  }
  for(let i=1;i<w-1;i+=1.44)for(let s of [-1,1]){
    box(a,brown,i-w*.5,h-.28,s*(d*.5+.21),.14,.165,.49)
  }
  return a
 }
 // The long wing fits between the two surveyed edges at -4.1 and +6.66.
 // Scale the complete wing, including window sills and metal downpipes.
 for(let [x,z,w] of [[-19.3,-.4,15.3],[20.52,1.24,34.3]]){
  let low=wing(x,z,w,10.8,4.63,2.03)
  if(x>0)low.scale.z=.95
  for(let i=0;i<Math.floor(w/3.35);i++){
   const xx=(i-(Math.floor(w/3.35)-1)/2)*3.35
   if(i%3===0)arch(low,xx,1.04,5.41,1.89,2.66)
   else{
    box(low,edging,xx,2.21,5.427,1.73,2.01,.14)
    decal(low,pane(1,0xa3b0af),xx,2.23,5.51,1.52,1.76)
    box(low,0x68412d,xx,2.23,5.525,.061,1.75,.063)
    box(low,0x967a58,xx,1.174,5.536,1.868,.134,.351)
   }
   box(low,0x49392e,xx,2.19,-5.42,1.72,1.95,.117)
   box(low,0x4b6061,xx,2.2,-5.49,1.53,1.78,.063)
  }
  for(const n of [-1,1]){
   box(low,sill,n*w*.235,6.28,.9,.56,3.43,.75);box(low,0x756757,n*w*.235,7.94,.9,.74,.18,.89)
  }
 }
 let hall=wing(-4.11,-3.83,14.7,12.11,8.91,2.21)
 for(let n=0;n<8;n++)arch(hall,(n-3.5)*1.62,6.81,6.06,.85,.82)
 const porch=wing(12.94,6.58,9.4,3.26,4.58,1.31)
 arch(porch,0,.49,1.665,4.4,3.67,true)
 for(let s of [-1,1]){
  box(porch,sill,s*3.75,.985,1.67,1.49,.33,.138)
  box(porch,edging,s*4.38,2.09,1.68,.44,4.17,.26)
 }
 const upper=group(root,12.94,4.12,3.9)
 box(upper,stone,0,1.95,0,9.35,3.9,5.3)
 for(let n=0;n<6;n++)arch(upper,(n-2.5)*1.32,2.45,2.666,.68,.66)
 box(upper,sill,0,3.86,0,9.82,.18,5.85)
 alongY(upper,[[4,5.17,3.06],[5.52,2.4,.11]],()=>capTiles(0x97503a),4)
 return assemble(root)
}
