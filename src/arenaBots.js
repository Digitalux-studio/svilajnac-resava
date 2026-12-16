// Only the host runs this controller. A bot submits the same movement,
// cooldown and arcade pulse requests as any other player.
const {min,max,hypot,round,ceil,sin,cos,atan2,abs}=Math
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const clamp=(x,n)=>max(-n,min(x,n))

// A reverse search per objective, sharing one terrain graph among all teams.
// Cache each edge both ways. Search work is spread across simulation ticks.
function navigation(zones,air){
  const xs=zones.map(z=>z.x),zs=zones.map(z=>z.z),cell=3
  const x0=min(...xs)-60,z0=min(...zs)-60
  const width=ceil((max(...xs)-x0+60)/cell),height=ceil((max(...zs)-z0+60)/cell)
  const n=width*height,valid=new Uint8Array(n),known=new Uint8Array(n),edges=new Uint8Array(n)
  const offset=[1,width+1,width,width-1,-1,-width-1,-width,1-width]
  const x=i=>x0+i%width*cell,z=i=>z0+Math.floor(i/width)*cell
  const index=u=>round((u.z-z0)/cell)*width+round((u.x-x0)/cell)
  const a={},b={},jobs=[],fields=[]
  // A ray sampled once per metre can miss a clipped corner that stops
  // movement. Use finer tests when smoothing a route around an obstacle.
  function clear(from,to,spacing){
    const n=ceil(dist(from,to)/spacing)
    for(let i=1;i<n;i++){
      if(!air.clear(from.x+(to.x-from.x)*i/n,from.z+(to.z-from.z)*i/n))return false
    }
    return true
  }
  function free(i){
    if(i<width||i>=n-width||i%width===0||i%width===width-1)return false
    if(!valid[i])valid[i]=air.clear(x(i),z(i))?1:2
    return valid[i]===1
  }
  function links(i){
    if(known[i]===255)return edges[i]
    a.x=x(i);a.z=z(i)
    for(let d=0;d<8;d++){
      const bit=1<<d
      if(known[i]&bit)continue
      const j=i+offset[d],reverse=1<<((d+4)%8)
      known[i]|=bit;known[j]|=reverse
      if(!free(j))continue
      b.x=x(j);b.z=z(j)
      if(clear(a,b,.5)){edges[i]|=bit;edges[j]|=reverse}
    }
    return edges[i]
  }
  // Collapses can only open routes. Keep explored costs, and relax only
  // shorter paths from a newly opened edge. A cell can occupy one queue slot.
  function enqueue(f,i){
    if(f.queued[i])return
    if(!f.active){f.active=true;jobs.push(f)}
    f.queued[i]=1;f.queue[f.end++%n]=i
  }
  function request(goal){
    if(fields[goal.id])return fields[goal.id]
    const cost=new Uint16Array(n),queue=n<65536?new Uint16Array(n):new Uint32Array(n)
    const f={cost,queue,queued:new Uint8Array(n),read:0,end:0}
    const center=index(goal)
    // Seed the entire inner circle, including separate accessible entrances.
    for(let r=-2;r<=2;r++)for(let c=-2;c<=2;c++){
      const i=center+r*width+c
      if(free(i)){cost[i]=1;enqueue(f,i)}
    }
    fields[goal.id]=f
    return f
  }
  function openLot(a){
    const left=max(1,Math.floor((a.l-x0)/cell)-2),right=min(width-2,ceil((a.r-x0)/cell)+2)
    const top=max(1,Math.floor((a.t-z0)/cell)-2),bottom=min(height-2,ceil((a.b-z0)/cell)+2)
    for(let row=top;row<=bottom;row++)for(let col=left;col<=right;col++){
      const i=col+row*width
      if(valid[i]===2)valid[i]=0
      if(known[i]===edges[i])continue
      known[i]=edges[i]
      for(const f of fields)if(f?.cost[i])enqueue(f,i)
    }
  }
  function expand(){
    if(!jobs.length)return
    const start=performance.now()
    for(let block=0;block<32&&jobs.length;block++){
      const f=jobs[0],{cost,queue}=f
      for(let k=0;k<64&&f.read<f.end;k++){
        const i=queue[f.read++%n],mask=links(i)
        f.queued[i]=0
        for(let d=0;d<8;d++)if(mask&(1<<d)){
          const j=i+offset[d]
          if(!cost[j]||cost[j]>cost[i]+1){cost[j]=cost[i]+1;enqueue(f,j)}
        }
      }
      if(f.read>=f.end){
        f.active=false;f.read=f.end=0;jobs.shift()
      }
      if(performance.now()-start>1.3)break
    }
  }
  function waypoint(u,state,recover){
    const goal=state.goal,{cost}=request(goal),center=index(u)
    let score=Infinity,best=-1
    const reach=recover?2:1
    for(let r=-reach;r<=reach;r++)for(let c=-reach;c<=reach;c++){
      const i=center+r*width+c
      if(!cost[i])continue
      b.x=x(i);b.z=z(i)
      if(recover&&dist(u,b)<3)continue
      const s=cost[i]+dist(u,b)/4
      if(s<score&&clear(u,b,.25)){score=s;best=i}
    }
    if(best<0){state.x=goal.x;state.z=goal.z;return}
    // Look ahead a few cells to avoid zig-zag motion along long streets.
    for(let k=0;k<3&&!recover;k++){
      const mask=links(best)
      let next=best,closest=Infinity
      for(let d=0;d<8;d++)if(mask&(1<<d)){
        const j=best+offset[d]
        if(!cost[j]||cost[j]>=cost[best])continue
        b.x=x(j);b.z=z(j)
        const s=dist(goal,b)
        if(s<closest&&clear(u,b,.25)){closest=s;next=j}
      }
      if(next===best)break
      best=next
    }
    state.x=x(best);state.z=z(best)
  }
  return {expand,waypoint,openLot}
}

export function botController({people,air,zones,drones,fleet,open,input,structures}){
  const states=new Map()
  const nav=navigation(zones,air)
  let layout=structures?.layoutRevision
  const used=[new Uint8Array(zones.length),new Uint8Array(zones.length)]
  let seed=31337
  function random(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296
  }
  function plan(u,s,now){
    const assigned=used[u.team]
    if(s.goal)assigned[s.goal.id]--
    let best=Infinity,goal
    for(const z of zones){
      const own=z.owner===u.team,alert=own&&(z.contested||z.progress>0)
      const guard=(u.id+Math.floor(now/52))%6===0&&own
      const cost=dist(u,z)+assigned[z.id]*(guard&&!alert?145:58)+random()*31+
        (alert?-145:guard?55:own?570:0)-(s.goal===z?60:0)
      if(cost<best){best=cost;goal=z}
    }
    assigned[goal.id]++
    s.goal=goal;s.nextPlan=now+4+random()*3;s.path=0;s.owner=goal.owner
  }
  function notice(u,s,now){
    let best=42,focus
    function consider(v,extra){
      const d=dist(u,v)+extra
      if(d<best&&open(u,v)){best=d;focus=v}
    }
    for(const v of people.values())if(v.team!==u.team&&v.hp&&v.active&&v.immune<=now){
      consider(v.car>=0?fleet[v.car]:v,v===s.focus?-4:0)
    }
    for(const d of drones)if(d.hp&&d.team!==u.team)consider(d,15)
    if(s.goal.owner!==u.team&&s.goal.hp)consider(s.goal,28)
    if(s.focus!==focus){
      s.focus=focus
      s.react=now+.54+random()*.54
    }
    s.scan=now+.24+random()*.17
  }
  function play(u,s,now,dt){
    const fresh=u.life!==s.life
    if(fresh){
      s.life=u.life;s.focus=null;s.nextPlan=0;s.scan=now+random()*.27
      s.check=now+1.35;s.lastX=u.x;s.lastZ=u.z
    }
    if(now>=s.nextPlan||s.goal.owner!==s.owner)plan(u,s,now)
    if(now>=s.scan)notice(u,s,now)
    const held=dist(u,s.goal)<s.goal.radius*.83
    // Spread first route requests across several host updates, including
    // when a large group joins at once. Movement starts immediately.
    if(fresh&&!held){
      s.x=s.goal.x;s.z=s.goal.z;s.held=false;s.path=now+random()*.37
    }
    if(now>=s.path||held!==s.held){
      s.held=held
      if(held){
        const angle=u.id*2.4+now*.18
        s.x=s.goal.x+cos(angle)*6;s.z=s.goal.z+sin(angle)*6
        s.path=now+1.45
      }else{
        const recover=now>=s.check&&hypot(u.x-s.lastX,u.z-s.lastZ)<1.3
        if(now>=s.check){
          s.check=now+1.35;s.lastX=u.x;s.lastZ=u.z
        }
        nav.waypoint(u,s,recover)
        s.path=now+(recover?1:.28+random()*.21)
      }
    }
    const dx=s.x-u.x,dz=s.z-u.z,d=hypot(dx,dz)
    const focus=s.focus
    const speed=(held?2.75:focus?4.1:5.9)*s.pace
    const step=min(dt*speed,d)/max(.01,d)
    let vx=dx*step,vz=dz*step
    // Personal space keeps a group from collapsing into one sprite.
    for(const other of people.values())if(other!==u&&other.hp){
      const x=u.x-other.x,z=u.z-other.z,r2=x*x+z*z
      if(r2<4){
        const w=dt*(4-r2)/max(.32,r2)
        vx+=x*w;vz+=z*w
      }
    }
    const k=min(1,dt*6.5/max(.001,hypot(vx,vz)))
    const m=s.message
    m.x=u.x;m.z=u.z
    air.move(m,vx*k,vz*k)
    const target=focus||s
    const tx=target.x-m.x,tz=target.z-m.z
    const delta=tx*tx+tz*tz<.01?0:atan2(-tx,-tz)-u.yaw
    const turn=atan2(sin(delta),cos(delta))
    m.a=u.yaw+clamp(turn,dt*5.4);m.life=u.life;m.fire=undefined
    if(focus&&abs(turn)<.28&&now>=s.react&&now>=u.next&&now>=u.ready&&open(m,focus)){
      const miss=.74+.061*hypot(tx,tz)
      const x=tx+(2*random()-1)*miss,z=tz+(2*random()-1)*miss
      const y=(focus.y??1.2)-m.y+(random()-.5)*miss
      const length=hypot(x,y,z)
      if(length>.01)m.fire=[x/length,y/length,z/length]
    }
    input(u.id,m)
  }
  return (now,dt)=>{
    while(layout<structures?.layoutRevision){
      const a=structures.fallen[layout++]
      nav.openLot(a)
      if(a.annexes)for(const b of a.annexes)nav.openLot(b)
    }
    nav.expand()
    for(const u of people.values())if(u.bot&&u.hp){
      let s=states.get(u.id)
      if(!s){
        s={pace:.87+random()*.17,message:{y:1.55,c:-1,active:true,k:u.id%4}}
        states.set(u.id,s)
      }
      play(u,s,now,dt)
    }
  }
}
