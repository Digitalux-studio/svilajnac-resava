import {nearLots28,inside27,town27} from './cityIndex27.js'
import {entrance28,entrances28} from './entrances28.js'

// Search keeps the recorded address pin and public street directions.
// Only the optional on-foot arrival uses a confirmed footprint in the game.
export function address28(place){
 if(!place?.number||place.unit)return
 const city=town27()
 const existing=city.items[city.lookup.get(place.osmid)]
 if(existing&&entrance28(existing))return existing
 return footprint28(place)
}
function footprint28(place){
 if(!Number.isFinite(place.x)||!Number.isFinite(place.z))return
 let match
 for(const a of nearLots28(place.x,place.z,.012,[])){
   if(!inside27(a.f,place.x,place.z)||!entrance28(a))continue
   if(match&&match!==a)return
   match=a
 }
 return match
}
// A map click can resolve an unnumbered building. Do not invent an
// address or move the original pin. Two disconnected wings may each
// have their own street entrance, so use the nearer of the available doors.
export function pinEntrance28(pin,a=footprint28(pin)){
 if(!a)return
 const score=d=>(pin.x-d.x)**2+(pin.z-d.z)**2
 const door=entrances28(a).reduce((a,b)=>score(b)<score(a)?b:a)
 return {x:door.x+1.08*door.nx,z:door.z+1.08*door.nz,entry28:a,
   door28:door,eye:entranceView28(a,8.94,door).eye,origin28:pin}
}
export function entranceView28(a,distance=8.94,preferred){
 const d=preferred&&entrances28(a).includes(preferred)?preferred:entrance28(a)
 if(!d)return
 // Keep a shared address on its own side of the space between doors.
 // Beyond the bisector a neighbour might be selected at spawn and the
 // player would see that interior first. The capsule sweep can shorten
 // this distance further when there is a fence or a parked vehicle.
 for(const b of nearLots28(d.x,d.z,2*distance,[]))for(const q of entrances28(b)){
   const x=q.x-d.x,z=q.z-d.z,along=x*d.nx+z*d.nz
   if(along<=0)continue
   const half=(x*x+z*z)/(2*along)
   if(half<distance+.07)distance=Math.max(1.16,half-.07)
 }
 return {gate28:d,eye:[d.x+d.nx*distance,d.z+d.nz*distance,d.x,d.z,1.49]}
}
export function looking28(p,w){
 const d=w.closest?.door
 return !!(d&&w.distance<5.4&&
    (p.x-d.x)*Math.sin(p.angle)+(p.z-d.z)*Math.cos(p.angle)>w.distance*.53)
}
