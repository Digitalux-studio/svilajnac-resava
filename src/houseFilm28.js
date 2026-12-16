// Recorded as movements against the same doors, flight and room collision as play.
// One tick is 1/60 s. The recorder takes every second tick, even on a slow GPU.
export function* houseFilm28(g,report){
 const w=g.walk28,p=g.p,world=g.disaster.structures
 const plan=w.plan,d=plan.doors28[0],steps=plan.flights[0].path
 const sash=plan.sections(1)[0].windowCuts[8].frame28
 const {sin,cos,PI,min,max,hypot,round,atan2}=Math
 const dir=(a,b)=>atan2(a.x-b.x,a.z-b.z)
 const at=(q,h,side=0)=>({x:q.x+h*q.nx+side*q.u,z:q.z+h*q.nz+side*q.v})
 const forward=atan2(d.nx,d.nz),back=forward+PI
 const pane=atan2(-sash.nx,-sash.nz)
 const one=at(sash,-1.78,.45),two=at(sash,-1.78,-.45)
 const yaw=(a,b)=>atan2(sin(b-a),cos(b-a))
 let look=forward,tilt=-.045,i=0
 function cue(text){report(text)}
 function advance(input,action=false){
   g.held=input?{walk21:input}:{}
   p.angle+=max(-.036,min(.036,yaw(p.angle,look)*.101))
   p.pitch+=(tilt-p.pitch)*.107
   g.tap=action;g.tick(1/60)
   if(!g.hp||++i>3600)throw Error('Obilazak je prekinut. Pokušaj ponovo.')
 }
 function* wait(t,facing=look,pitch=tilt,tap=false){
   look=facing;tilt=pitch
   for(let j=0;j<round(t*60);j++){advance(null,tap&&!j);yield}
 }
 function* go(to,pitch,face,pace=.78){
   let j=0,lost=0
   const from={...p},L=hypot(from.x-to.x,from.z-to.z)
   for(;;){
     let dx=p.x-to.x,dz=p.z-to.z,h=hypot(dx,dz)
     if(h<.003)return
     if(++j>500||lost>8)throw Error('Putanja se promenila. Pokušaj ponovo.')
     const heading=atan2(dx,dz),s=w.inside,k=max(0,min(1,1-h/L))
     tilt=typeof pitch==='function'?pitch(k):pitch
     look=typeof face==='function'?face(k):face??dir(from,to)
     const strength=typeof pace==='function'?pace(k):pace
     const speed=(!s?3.85:s.onStair?1.84:2.32)
     advance({heading,strength:min(strength,h*60/speed)})
     if(hypot(p.x-to.x,p.z-to.z)>=h-.0001)lost++;else lost=0
     yield
   }
 }
 const pan=(a,b,start=.22,end=.88)=>k=>{
   const t=min(1,max(0,(k-start)/(end-start)))
   return a+yaw(a,b)*t*t*(3-2*t)
 }
 function assertFloor(level){
   if(level!==w.inside?.floor||w.inside?.onStair)throw Error('Putanja se promenila. Pokušaj ponovo.')
 }
 function* demo(){
   const up=dir(steps[0],steps[2]),mid=dir(steps[3],steps[4]),over=dir(steps[5],steps[7])
   const lounge=dir(steps[7],one)
   const rise=dir(steps[7],steps[5]),down=dir(steps[2],steps[0]),turn=dir(steps[4],steps[3])
   cue('Ulaz sa ulice')
   yield* wait(1.14,forward,.135)
   yield* go(at(d,1.76),k=>.135-.22*k,forward,k=>min(.78,.34+k*3))
   yield* go(steps[0],k=>-.078+.17*k,forward,.73)
   assertFloor(0)
   cue('Stepenište')
   yield* go(steps[1],.126,up)
   yield* go(steps[2],k=>.14-.255*k,up)
   yield* go(steps[3],-.184,pan(up,mid,0,.94),.55)
   yield* go(steps[4],-.083,pan(mid,over,.22,.96),.61)
   yield* go(steps[5],.089,over,.61)
   yield* go(steps[6],k=>.096-.24*k,over)
   yield* go(steps[7],-.217,pan(over,lounge,0,1),.63)
   assertFloor(1)
   cue('Dnevna soba')
   yield* wait(.92,lounge,-.16)
   yield* go(one,k=>-.135+.143*k,pan(lounge,pane,.38,.86),k=>min(.78,.38+(1-k)*2.55))
   yield* wait(.73,pane,.008)
   cue('Pogled na ulicu')
   yield* wait(.74,pane,.008,true)
   if(world.glass.size!==1)throw Error('Putanja se promenila. Pokušaj ponovo.')
   yield* wait(.83,pane,.008,true)
   if(world.glass.size!==1)throw Error('Putanja se promenila. Pokušaj ponovo.')
   yield* go(two,-.01,pane,.528)
   yield* wait(.38,pane,.008)
   yield* wait(.94,pane,.008,true)
   if(world.glass.size!==2||world.hp[plan.item.id]!==100)throw Error('Putanja se promenila. Pokušaj ponovo.')
   yield* wait(.59,pane-.18,-.122)
   yield* wait(.52,pane-.61,-.052)
   const backRoom=dir(two,steps[7])
   yield* wait(.62,backRoom,-.176)
   yield* go(steps[7],k=>-.133-.21*k,pan(backRoom,rise,.53,.97))
   cue('Povratak na ulicu')
   yield* wait(.67,rise,-.715)
   yield* go(steps[6],-.708,rise,.60)
   yield* go(steps[5],-.68,rise)
   yield* go(steps[4],-.57,pan(rise,turn,0,1),.57)
   yield* go(steps[3],-.58,pan(turn,down,.15,.89),.61)
   yield* go(steps[2],-.61,down,.62)
   yield* go(steps[1],k=>-.55+.42*k,down)
   yield* go(steps[0],-.11,down)
   assertFloor(0)
   yield* go(at(d,4.62),-.096,back,.74)
   assertFloor(undefined)
   cue('Svilajnac')
   yield* wait(.81,back+1.31,-.082)
   yield* go(at(d,8.85),k=>-.083+.25*k,pan(back+1.31,back+PI,0,.69),.57)
   yield* wait(1.46,forward,.17)
   while(i%2)yield* wait(.017)
 }

 yield* demo()
}
