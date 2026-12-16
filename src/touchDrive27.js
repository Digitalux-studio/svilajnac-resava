// The visible thumb follows the same circle as walking. The car gets a
// longer travel for fine corrections, even on the smallest screens.
const {abs,sign,min,max,hypot,exp}=Math
const unit=x=>min(1,max(0,x))
const smooth=(a,b,x)=>{const t=unit((x-a)/(b-a));return t*t*(3-2*t)}
const extent=(x,dead)=>unit((x-dead)/(1-dead))
const released={steer:0,throttle:0,reverse:0,brake:0}

// Same square and westbound exit as the garage. Start on the right of
// the 7.5 m road with a sightline past the blue car, clear of oncoming AI.
const maraStart={x:.25,z:10.45,angle:1.655}
export function touchStart27(g){
 return g.touchAim&&g.mode==='free'&&!g.strolling&&!g.story?.active&&!g.story?.live?maraStart:null
}

export function pad27(rect,car){
 const radius=rect.width*.275
 return {x:rect.left+rect.width*.5,y:rect.top+rect.height*.5,
   radius,travel:car?rect.width*.345:radius}
}

// Do not normalize the axes together. A diagonal push keeps the forward
// request. Straight travel tolerates natural sideways drift of the thumb.
export function stickDrive27(out,x,y,braking){
 const turn=extent(abs(x),.18+.105*smooth(.08,.8,abs(y)))
 out.steer=turn?sign(x)*turn*(.86+.14*turn):0
 const across=smooth(.32,.9,abs(x))
 const gas=extent(-y,.15+.08*across),reverse=extent(y,.26+.16*across)
 const radial=unit(hypot(gas,turn))
 out.throttle=braking?0:gas+(radial-gas)*.75*smooth(.1,.59,gas)
 out.reverse=braking?0:reverse
 out.brake=+braking
 return out
}

// A released stick should let a parking manoeuvre settle. Keep physical
// keyboards in charge on hybrid devices whenever a driving key is held.
export function mobileDrive27(g,k){
 if(g.touchDrive21)return g.touchDrive21
 if(!g.touchAim||k.KeyW||k.ArrowUp||k.KeyS||k.ArrowDown||k.KeyA||k.ArrowLeft||k.KeyD||k.ArrowRight||k.Space)return null
 return released
}

// Convert the gesture at the fixed physics rate, even when there have
// been no new pointer events. A sideways push never launches a parked car.
export function pedal27(touch,speed){
 if(touch.brake)return 0
 const v=abs(speed),raw=unit(touch.throttle||0)-unit(touch.reverse||0)
 const side=smooth(.28,.85,abs(touch.steer||0))*smooth(.8,2.25,v)
 const coast=side*(speed<0?.18:min(.37,.14+v*.022))
 if(!raw)return sign(speed)*coast
 if(speed*raw<0)return raw
 const q=abs(raw),target=raw<0?q*(1.15+5.25*q):q*(2.35+8*q+33*q*q*q)
 // A small deliberate push gives walking pace. Back off the accelerator
 // as that pace is reached. Full forward travel keeps the original top end.
 const power=q+.085*(1-q)*smooth(0,.12,q)
 const taper=unit((target+.1-v)/max(.22,min(.95,target*.1)))
 return sign(raw)*max(coast,power*taper)
}

export function touchBrake27(touch,demand,speed){
 if(touch.brake)return unit(touch.brake)
 if(demand||touch.throttle||touch.reverse||!speed)return 0
 return .34*(1-smooth(1.6,3.8,abs(speed)))
}

// Quicker lock at parking speed, quieter corrections on open roads.
// Returning to centre has its own response to avoid a lingering turn.
export function rack27(turn,key,v,dt){
 const fast=smooth(5,22,v)
 const target=key*(1-.25*fast*(1-abs(key)))
 const reset=turn*key<0||abs(key)<abs(turn)
 const delta=target-turn
 const limit=dt*(reset?11.5:7.3-2.5*fast)
 const step=delta*(1-exp(-dt*(reset?25:18-5*fast)))
 return abs(delta)<.001?target:turn+min(limit,max(-limit,step))
}

export function lock27(v,limit,race){
 const parking=1-smooth(2,7,v)
 return min(.568+.067*parking,limit*(race?1:1-.14*smooth(5,18,v)))
}
