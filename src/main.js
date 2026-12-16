import {arena,onlineHUD} from './arena.js'
import {record28} from './reel28.js'
import {bindInvites} from './arenaInvite.js'
import {Governor21,profiles21,valid21,level21} from './display21.js'
import tour15 from './tour15.json'
import {mountTour27,tourHeader27} from './premiere27.js'
import {createPatrol} from './patrol10.js'
import looks9 from './looks10.json'
import looks8 from './looks8.json'
import {park} from './drive5.js'
import {pad27,stickDrive27} from './touchDrive27.js'
import {modelNames as models} from './layout.js'
import {Story,visits} from './campaign.js'
import {campaignUI} from './phone26.js'
import {encounter} from './encounter26.js'
import looks11 from './looks11.json'
import looks7 from './looks7.json'
import tour from './street-tour.json'
import {town27} from './cityIndex27.js'
import {steerStair28} from './stairSteer28.js'
import {entranceView28,looking28} from './doorView28.js'
import {shopRoom27} from './roomGallery27.js'
import {Visit,interiors} from './rooms.js'
import {localPath} from './walk-route.js'
import {directory,frontAt,trail} from './retail.js'
import {View} from './view.js'
import {Game,initPhysics,dist,wrap,angleTo,clamp} from './simulation.js'
import {Sound} from './sound.js'
import {MapUI} from './map.js'
import {tasks,race,where,ground,data,sites,nearest,datum} from './layout.js'
import {Vector3} from 'three'

Object.assign(looks7,looks8,looks9,looks11)
const $=s=>document.getElementById(s)
const show=(s,b)=>{const el=$(s);if(el.hidden===!!b)el.hidden=!b}
const word=(s,v)=>{const el=$(s);if(el.textContent!==String(v)){knownMarkup.delete(el);el.textContent=v}}
const knownMarkup=new WeakMap()
const html=(s,v)=>{const el=$(s);if(knownMarkup.get(el)!==v){knownMarkup.set(el,v);el.innerHTML=v}}
const screen=$('screen'),audio=new Sound(),touch=matchMedia('(pointer:coarse)').matches
const pad=n=>String(n).padStart(2,'0'),clock=t=>pad(Math.floor(t/60))+':'+pad(Math.floor(t%60))+'.'+pad(Math.floor(t*100)%100)
const read=k=>{try{return localStorage.getItem('resava.'+k)}catch{return null}}
const write=(k,v)=>{try{localStorage.setItem('resava.'+k,String(v))}catch{}}
let menu='home',from='home',view,g,map,muted=read('muted')==='true',hitUntil=0,noticeUntil=0,flash=0,fxTime=0,lockFailed=false,drag=false
const marker=new Vector3()
const savedProfile=read('display21'),governor=new Governor21()
let profile=valid21(savedProfile)?savedProfile:touch?'mobile':'full'
const rateChoice=read('rate21')
let rate=rateChoice!==null&&['30','60','0'].includes(rateChoice)?Number(rateChoice):profiles21[profile].limit
let q=level21(profile),sky=Number(read('sun')??1),rain=Number(read('rain')??1),debug=read('debug')==='true'
const loadMsg=s=>document.querySelector('#loading span').textContent=s
const next=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
let settingSerial=0,film12=read('film12')!=='false'
function displayInfo21(){
 const pixels=screen.width+' × '+screen.height
 word('render21',pixels)
 word('stamp21','V28 · '+(profile==='full'?'FULL HD':profiles21[profile].name.toUpperCase()))
 word('frame21',rate?rate+' FPS':'MAX FPS')
}
async function settings(force=false){
 const token=++settingSerial
 if(view.level!==q||force||view.profile!==profile){
   governor.reset()
   view.setLevel(q,profile)
 }
 for(const b of document.querySelectorAll('[data-profile]'))b.setAttribute('aria-pressed',String(b.dataset.profile===profile))
 for(const b of document.querySelectorAll('[data-rate]'))b.setAttribute('aria-pressed',String(Number(b.dataset.rate)===rate))
 displayInfo21()
 $('film12').checked=film12;view.setFilm(film12)
 view.wet=rain?.86:0
 if(g)g.wet=!!rain
 for(let kind of ['sky','rain'])for(let b of document.querySelectorAll('[data-'+kind+']'))
   b.setAttribute('aria-pressed',''+(Number(b.dataset[kind])===({q,sky,rain})[kind]))
 $('numbers').checked=debug;view.focusAllowed=$('portrait').checked=read('portrait8')!=='false'
 word('budget',profiles21[profile].description)
 if(view.atmo.index!==sky){
   const requested=sky
   try{await view.atmo.sky(requested)}
   catch(error){
     if(requested!==sky)return
     if(view.atmo.index<0)throw error
     sky=view.atmo.index;write('sun',sky)
     for(const b of document.querySelectorAll('[data-sky]'))b.setAttribute('aria-pressed',String(Number(b.dataset.sky)===sky))
     word('budget','Osvetljenje još nije preuzeto. Proveri vezu i pokušaj ponovo.')
   }
 }
 if(token===settingSerial&&menu==='settings')redraw()
}
// Free play only. Both cars have the same collision envelope. Swap their
// transforms at rest so the radar, route and all six colliders stay valid.
function nextCar(){
 const a=g.driving
 if(view.door||!a||g.mode!=='free')return
 if(Math.hypot(a.speed,a.side)>.42){notice('Zaustavi auto pre promene',1.6);return}
 const b=g.cars[(a.tune+1)%g.cars.length]
 const pos={x:a.x,z:a.z,angle:a.angle}
 Object.assign(a,{x:b.x,z:b.z,angle:b.angle});Object.assign(b,pos)
 for(const c of [a,b]){park(c);g.place(c)}
 g.enter(b);g.world.step()
 view.prevDrive=null;lastMap=-1
 notice('Resava '+models[b.tune]+'   ·   '+(b.tune+1)+' / '+g.cars.length,1.68)
}
function cycleCamera(){
 if(g.mode!=='free'&&!g.driving)return
 if(g.driving)g.viewMode=(g.viewMode+1)%(g.mode==='free'?3:2)
 else g.viewMode=(g.viewMode+1)%3
 g.orbit=g.orbitY=0
 notice(g.viewMode===2?'Pogled iz vazduha':g.viewMode===1?(g.driving?'Pogled preko haube':'Pogled iz trećeg lica'):g.driving?'Pogled iza auta':'Pogled iz prvog lica',1.4)
}
function notice(s,d=2.2){word('notice',s);noticeUntil=g.t+d}
function emit(type,data){
 if(type==='campaignHome'||type==='campaignShop'){phone?.open(type==='campaignHome'?'home':'shop');return}
 if(type==='impact23'){view?.marks?.mark(g,data);return}
 if(type==='travel'){view.forceCity12=true;patrol?.cancel();if(story&&!visits.includes(data))story.cancel(g);view.cancelDoor();view.chase=g.p.angle;view.prevDrive=null;lastMap=-1}
 if(type==='sound')audio.play(data)
 if(type==='notice')notice(data)
 if(type==='hurt')flash=.39
 if(type==='tag'||type==='beam'&&data.hit)hitUntil=g.t+.102
 if(type==='finish')end(data)
 if(view)view.effect(type,data)
}
function soundIcon(){audio.mute(muted);$('volumeB').querySelector('use').setAttribute('href',muted?'#muted':'#volume');$('volumeB').setAttribute('aria-pressed',String(!muted))}
// An intentional unlock may finish after the player has already picked the next stop.
let exitRequested=false
function release(){
  g.touchDrive21=null
  drag=false;g.tap=false;g.jumpBuffered=false;g.held={};$('stick').firstElementChild.style.transform=''
  if(document.pointerLockElement===screen&&!exitRequested){exitRequested=true;document.exitPointerLock()}
}
function lock(){
 if(touch||document.pointerLockElement===screen)return
 try{
   const p=screen.requestPointerLock()
   if(p?.catch)p.catch(()=>{lockFailed=true})
 }catch{lockFailed=true}
}
function setMenu(name){
 view?.walkRooms.channel.pause(!!name)
 if(name)audio.patrol.silence()
 if(menu==='atlas'&&name==='home'&&g.mode!=='home')g.reset('home')
 if(name==='home'){
   patrol?.cancel();menuClock=0;stop=streetStop=lookIndex=buildingIndex=lastHouse20=-1
   if(view.quality<1){governor.reset();view.quality=1;view.resize();displayInfo21()}
 }
 clean=false
 if(!name){governor.reset(governor.step);last=0;deadline=0;acc=0;lastInput=performance.now();avg=1/(rate||60);statStart=0;statFrames=0;word('perf','')}
 menu=name
 show('settings',name==='settings');show('perf',debug&&!name)
 if(name==='settings')settings()
  show('home',name==='home');show('shade',name==='home')
 show('toolbar',name==='home'||name==='pause'||name==='end')
 show('hud',!name)
 show('overlay',!!name&&name!=='home')
 show('guide',name==='guide');show('atlas',name==='atlas')
 show('tourPanel',name==='tour');show('depthPanel',name==='depth');show('storePanel',name==='store')
 if(name==='tour'){
   tourHeader27(from==='home')
 }else if($('theater27')?.open)$('theater27').close()
 show('pausePanel',name==='pause'||name==='end')
 show('again',!g.disaster?.online)
 word('quit',g.disaster?.online&&name==='pause'?'Napusti meč':'Glavni meni')
 document.querySelector('#pausePanel .atlas').hidden=!!g.disaster?.online
 if(name)release()
 else {document.activeElement?.blur();lock()}
 if(name==='atlas'){
   view.cancelDoor()
   if(from==='home')g.reset('free')
   map.open(g)
 }
 if(name==='pause'){
   show('tourPause',g.mode==='free'&&!room&&!view.door&&!story.live&&!patrol.active)
   show('patrolPause',g.mode==='free'&&!room&&!view.door&&!story.live);word('heading','Pauza');show('resume',true)
   if(g.disaster?.online){
     word('heading','Meč je u toku')
     word('detail','Zone '+(g.disaster.count||'')+'  ·  Isključenja '+g.disaster.kills.join(' – ')+(g.disaster.dedicated||g.disaster.id?'  ·  Pauza ne zaustavlja meč':'  ·  Tvoj izlazak zatvara sobu'))
     return
   }
   word('detail',g.disaster?'Disaster   ·   Talas '+g.disaster.wave+' / 3   ·   '+g.score+' P':story.active?'Tuđi dug · '+story.job.title:g.mode==='free'?where(g.p.x,g.p.z):g.mode==='mission'?g.target.title+'  •  '+g.score+' poena':'Kapije  '+g.phase+' / '+race.length+'  •  '+clock(g.t))
 }
}
let story,patrol,lobby,phone
function start(mode,arrival){
 patrol?.cancel()
 const shift=mode==='shift',life=mode==='story'||shift
 if(life)mode='walk'
 story.reset()
 leaveShop()
 audio.start();g.reset(mode,arrival);if(mode==='walk')g.viewMode=1;lastMap=-1;hitUntil=noticeUntil=flash=0;view.clear();setMenu('')
 audio.play('select')
 if(mode==='disaster')notice(touch?'Drži ◉ za impulse  ·  F za izlazak':'Miš usmerava  ·  Klik ili Q za impulse  ·  F za izlazak',5)
 if(mode==='race')notice('Prati žute kapije  ·  V vraća auto uz +3 s',3.8)
 if(mode==='mission')notice('Isključi dronove i prekini signal u tri zone',4)
 if(life){story.resume(g);if(shift)story.followShift(g)}
 else if(mode==='walk')notice(touch?'Priđi vratima i prođi kroz njih':'Kroz vrata uđi peške  ·  E za lokal  ·  M mapa  ·  B kamera',4.6)
 if(mode==='free')notice(touch?'Dodirni mapu i izaberi odredište':'M mapa   ·   B kamera   ·   O foto-patrola   ·   K pogledi',4)
}
function end(ok){
 show('patrolPause',false);show('resume',false)
 if(g.disaster?.online){
   show('tourPause',false);word('heading',g.disaster.result);word('detail',g.disaster.summary)
   setMenu('end');return
 }
 if(g.disaster){
   const record=Math.max(g.score,Number(read('bestDisaster12'))||0)
   write('bestDisaster12',record)
   word('heading',ok?'Tri talasa odbijena':'Štit je pao')
   word('detail',Math.floor(g.t)+' s   ·   '+g.disaster.drops+' isključenja   ·   '+g.score+' P   ·   Rekord '+record+' P')
   setMenu('end');return
 }
 word('heading',ok?g.mode==='race'?'Cilj!':'Grad je slobodan':'Signal izgubljen')
 const key=g.mode==='race'?'bestRaceV6':'bestMission',prev=Number(read(key))
 if(ok&&(!prev||g.t<prev))write(key,g.t)
 const text=g.mode==='race'?'Svih '+race.length+' kapija  •  '+clock(g.t):g.score+' poena  •  '+clock(g.t)+'  •  Preciznost '+Math.round(g.hits*100/Math.max(1,g.fired))+'%'
 word('detail',text+(ok?'  ·  Rekord '+clock(Math.min(prev||Infinity,g.t)):''))
 setMenu('end')
}
function back(){
 if(menu==='store')setMenu('')
 else if(menu==='tour'||menu==='depth'||menu==='atlas'||menu==='settings'||menu==='guide')setMenu(from)
 else if(menu==='pause')setMenu('')
 else if(!menu)setMenu('pause')
 else if(menu==='end')goHome()
}
function goHome(){if(story.active)story.saveGame(g);story.reset();leaveShop();menuClock=0;view.clear();g.reset('home');setMenu('home')}
function open(name){if(name==='atlas')leaveShop();from=menu;setMenu(name)}
function look(x,y){
 if(menu||view.door)return
 lastInput=performance.now()
 if(room){
   const p=room.pos,r=touch?.0045:.0024
   p.angle-=clamp(x,-330,330)*r
   p.pitch=clamp(p.pitch-clamp(y,-330,330)*r,-1.24,1.26)
   return
 }
 if(g.driving){
   g.orbit=clamp(g.orbit-clamp(x,-240,240)*.0043,-Math.PI,Math.PI)
   g.orbitY=clamp(g.orbitY+clamp(y,-100,100)*.004,g.disaster?-1.4:-.45,1)
   g.lookTime=g.t+(drag?.gain ? .52 : 1.7);return
 }
 const sensitivity=g.zoom?.00155:touch?.005:.00265
 g.p.angle-=clamp(x,-330,330)*sensitivity
 g.p.pitch=clamp(g.p.pitch-clamp(y,-330,330)*sensitivity,-1.24,1.26)
}
function key(code,on){
 if(menu)return
 lastInput=performance.now()
 if(on){
    if(story.active&&code==='KeyC'&&!room){phone.open();return}
    if(story.active&&!room&&!view.door&&!g.driving&&['fire','KeyQ','KeyX','KeyG'].includes(code)){
      encounter(g,code==='KeyG'?'take':code==='KeyX'?'brawl':'attack')
      return
    }
    if(g.disaster){
      if(g.disaster.waiting||!g.hp)return
      if(code==='KeyV'||/^Digit[1-7]$/.test(code)){g.disaster.select(code==='KeyV'?undefined:Number(code.slice(-1))-1);return}
      if(code==='KeyN'&&g.disaster.online){g.disaster.cycle();return}
    }
    if(!room&&g.walk28.inside){
      if(code==='KeyL'||code==='light27'){
        const on=view.walkRooms.light()
        audio.play('select');notice(on?'Uključeno svetlo':'Ugašeno svetlo',.91);return
      }
      if(code==='KeyT'){
        if(view.walkRooms.channel.available){audio.play('select');view.walkRooms.channel.toggle()}
        return
      }
      if(code==='KeyB'||code==='KeyF'||code==='KeyE'&&g.walk28.interior)return
    }
    if(room&&code==='KeyE')return serve()
    if(room&&code==='KeyF')return leaveShop(true)
    if(room&&code!=='KeyH'){g.held[code]=on;return}
    if(g.mode==='free'&&patrol.active){
      if(code==='KeyU'){patrol.cancel();notice('Foto-patrola je prekinuta. Pečati su sačuvani.');return}
      if(['KeyG','KeyE','KeyY','KeyZ','KeyN','KeyL','KeyR','KeyT','KeyJ'].includes(code)){notice('U prekida foto-patrolu');return}
    }
    if(code==='Space'&&!g.driving)g.jumpBuffered=true
    if(code==='KeyX'&&g.mode==='free'&&!g.driving){g.slowWalk=!g.slowWalk;notice(g.slowWalk?'Lagani hod  ·  X za brži korak':'Brži korak  ·  X za lagani hod');return}
    if(code==='KeyG'&&g.mode==='free'&&!g.driving){
      const next=nextShop()
      if(next)map.onRoute(next)
      else notice('Obišao si svih 12 stanica čaršije')
      return
    }
    if(code==='KeyE'&&g.mode==='free'&&!g.driving){
      const shop=frontAt(g.p)
      if(shop){showShop(shop);return}
      if(g.walk28.closest?.door&&g.walk28.distance<10)notice('Priđi vratima i uđi peške',1.75)
    }
    if(code==='KeyJ'&&g.mode==='free'){streetAt(streetStop+1);return}
   if(code==='KeyT'&&g.mode==='free'){visit((stop+1)%sites.length);return}
    if(code==='KeyH'&&g.mode==='free'){clean=!clean;show('hud',!clean);show('perf',!clean&&debug);return}
    if(!view.door&&['KeyY','KeyZ','KeyL'].includes(code)&&story.atDecision(g)){
      noticeUntil=0
      if(phone.open('decision'))return
    }
    if(code==='KeyL'&&!view.door&&g.mode==='free'){story.drive(g);return}
    if(code==='KeyR'&&!view.door&&g.mode==='free'&&!g.driving){story.repeat(g);return}
    if(!story.active&&story.live&&story.driver&&(code==='KeyN'||code==='KeyV'&&!g.driving)){notice('Dostava je u toku  ·  U prekid');return}
    if(code==='KeyN'){
       if(g.driving)nextCar()
       else if(g.mode==='free'&&!view.door){story.next(g);noticeUntil=0}
       return
    }
    if((code==='KeyY'||code==='KeyZ')&&g.mode==='free'&&!view.door){
      const running=story.active&&!story.finished
      noticeUntil=0;story.action(g)
      if(running&&story.finished)phone.open('file')
      return
    }
    if(code==='KeyU'&&g.mode==='free'&&story.live&&!view.door){story.abort(g);return}
    if(code==='KeyF'){if(!view.door){noticeUntil=0;view.switchCar()}return}
    if(code==='KeyB'||code==='KeyV')view.cancelDoor()
    if(code==='KeyB')cycleCamera()
    if(code==='KeyR')g.load()
    if(code==='KeyV')g.recall()
    if(code==='fire'||code==='KeyQ')g.tap=true
 }
 g.held[code]=on
}
let streetStop=-1,stop=-1,clean=false,openShop
const safe=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const seals=new Set(trail.filter(q=>(read('carsijaV4')||'').split('|').includes(q.id)).map(q=>q.id))
let room=null,storeTour=null
const canVisit27=()=>g.mode==='free'&&!room&&!g.driving&&!view.door&&!story.active&&!story.live&&!patrol.active
// A map shortcut ends on the pavement. A house is always entered on
// foot, even when following a shared address or a shop description.
function frontWalk28(a,door){
 const site=entranceView28(a,undefined,door)
 return !!site&&g.visit(site)
}
const collected=new Set([...interiors.keys()].filter(id=>read('ponetoV4.'+id)==='1'))
async function enterShop(){
 if(room||menu!=='store')return
 if(!interiors.has(openShop?.id)){
   if(storeTour&&frontWalk28(storeTour.a)){
     view.clear();setMenu('');notice('Ulaz  ·  '+openShop.unit.name,2.2)
   }
   return
 }
 const target=openShop,button=$('storeEnter')
 if(button.disabled)return
 const name=button.textContent
 button.disabled=true;button.textContent='Otvaram vrata…'
 await next()
 button.disabled=false
 if(openShop!==target||menu!=='store')return
 button.textContent=name
 view.shoulder.hide(fxTime)
 room=new Visit(openShop,s=>audio.play(s))
 room.greet()
 $('hud').classList.add('inside')
 document.querySelector('[data-key="KeyE"]').hidden=false
 show('exitRoom',true)
 noticeUntil=0;word('notice','');word('score','')
 setMenu('');audio.play('bell')
}
function leaveShop(play=false){
 if(!room)return
 room.dispose()
 $('hud').classList.remove('inside')
 show('exitRoom',false)
 room=null;noticeUntil=0;word('notice','')
 lastMap=-1
 if(play){
   g.held={}
   g.p.angle=openShop.unit.a+Math.PI;g.p.pitch=-.035
   setMenu('');audio.play('bell');if(!story.active)notice('Kriva čaršija  ·  G za sledeći lokal')
 }
}
function serve(){
 if(!room)return
 if(room.atDoor)return leaveShop(true)
 if(!room.ready){notice('Priđi pultu',1.6);return}
 room.greet()
 return phone.talk(room,collected.has(openShop.id),collectSouvenir,()=>leaveShop(true))
}
function collectSouvenir(){
 if(!room||!room.ready)return
 if(collected.has(openShop.id)){notice('Već preuzeto  ·  '+room.item,1.6);return}
 collected.add(openShop.id);write('ponetoV4.'+openShop.id,1)
 const done=collected.size===interiors.size
 audio.play(done?'win':'bag')
 notice(done?'Završeno  ·  Sve uspomene iz Svilajnca':'Preuzeto  ·  '+room.item,2.6)
}
function roomHud(){
 if(g.t>noticeUntil)word('notice','')
 const staff=room.staff
 word('stage',staff.role+'  ·  '+staff.name)
 word('task',openShop.unit.name)
 word('sub',room.ready?'E  ·  Razgovor':room.atDoor?'E  ·  Na ulicu':'Priđi pultu')
 const action=room.atDoor?'<kbd>E</kbd> Na ulicu':room.ready?'<kbd>E</kbd> Razgovor  ·  '+safe(staff.name):''
 html('prompt',action+(action?'　':'')+'<kbd>F</kbd> Izlaz')
}
function redraw(){
 if(room)room.draw(view,fxTime,0,g.held)
 else view.update(0,fxTime,g.mode==='home')
}
function nextShop(){return trail.find(q=>!seals.has(q.id))}
function showShop(e){
  openShop=e
  const i=trail.indexOf(e),first=i>=0&&!seals.has(e.id)
  if(first){
    seals.add(e.id);write('carsijaV4',[...seals].join('|'))
    audio.play(seals.size===trail.length?'win':'checkpoint')
  }else audio.play('select')
  word('storeKind',e.category)
  word('storeName',e.unit.name)
  word('storeStreet',e.address||where(e.x,e.z))
  word('passportTitle','ČARŠIJA  /  '+seals.size+' OD '+trail.length+' PEČATA')
  html('seals',trail.map((b,k)=>'<i class="'+(seals.has(b.id)?'got':'')+'">'+pad(k+1)+'</i>').join(''))
  const next=nextShop()
  word('stampInfo',!next?'Cela čaršija je u tvom albumu.':first?'Upisan je pečat '+pad(i+1)+'.':i>=0?'Već imaš pečat ovog lokala.':'Za pečat potraži sledeću stanicu ture.')
  show('storeNext',!!next)
  if(next)word('storeNext','Ruta do '+pad(trail.indexOf(next)+1)+'  ·  '+next.unit.name)
  const inside=interiors.get(e.id)
  storeTour=!inside&&canVisit27()?shopRoom27(e):null
  show('storeEnter',!!inside||!!storeTour);show('interpretation',!!inside||!!storeTour)
  if(storeTour)word('storeEnter','Do ulaza   ›')
  if(inside)word('storeEnter','Uđi u '+inside[3]+'   ›')
  setMenu('store')
}
import highlights from './highlights7.json'
const country11={pruga:'Železnička stanica',prelaz:'Prelaz · Mite Isakovića',kukuruz:'Kukuruz',psenica:'Pšenica',vocnjak:'Voćnjak',suncokret:'Suncokret',njive:'Polja iz vazduha'}
highlights.push(...Object.keys(country11))
import details19 from './detail20.json'
import views19 from './angles20.json'
const tourIndex19=new Map(tour.map((t,i)=>[t.name,i]))
import {homes20,choose20,frame20} from './row20.js'
let lookIndex=-1,buildingIndex=-1,lastHouse20=-1
function walkHouse20(way,id){
 const start=menu==='home'||g.mode==='home',rows=homes20()
 const n=choose20(lastHouse20,way,start,streetStop,g.p,id)
 if(n<0)return false
 const b=rows[n]
 if(start)g.reset('walk')
 const city=town27(),building=city.items[city.lookup.get(b[0])]
 if(!frontWalk28(building)&&!g.visit(frame20(b))){
   if(start){g.reset('home');setMenu('home')}
   notice('Prilaz je zauzet. Pokušaj ponovo.');return false
 }
 lastHouse20=n;streetStop=b[1]
 view.clear();setMenu('')
 const address=b[7]||tour[b[1]].name
 notice((n+1)+' / '+rows.length+'   ·   '+address+(b[6]?'   ·   U dubini dvorišta':'')+(touch?'':'   ·   7 dalje   ·   Shift + 7 nazad'),4.2)
 frontUntil28=noticeUntil
 return true
}
function detailVisit(k){
 const n=details19.length,i=(k+n)%n
 const [key,label]=details19[i]
 const [x,y,z,u,v,w]=views19[key]
 const starting=menu==='home'||g.mode==='home'
 if(starting)g.reset('walk')
 if(!g.visit({eye:[x,z,u,w,1.68+v-y]})){
   if(starting){g.reset('home');setMenu('home')}
   notice('Prilaz je trenutno zauzet. Pokušaj ponovo.');return
 }
 buildingIndex=i
 const edge=nearest(g.p.x,g.p.z,r=>tourIndex19.has(r[5]))
 streetStop=edge?tourIndex19.get(edge.r[5]):-1
 view.clear();setMenu('')
 notice((i+1)+' / '+n+'    '+label+'   ·   6 dalje   ·   Shift + 6 nazad',4.3)
}
function lookAtStreet(name){
 const [x,y,z,ax,ay,az]=looks7[name]
 const look={eye:[x,z,ax,az,1.68+ay-y]}
 const starting=g.mode==='home'
 if(starting)g.reset('walk')
 if(!g.visit(look)){
    if(starting)g.reset('home')
    notice('Položaj trenutno nije dostupan');return
 }
 view.clear();lookIndex=highlights.indexOf(name)
 g.projectionPreview=['ulaz','kino','kinoTop','staza'].includes(name)
 let near=Infinity
 for(let i=0;i<tour.length;i++){
   let [u,v]=tour[i].eye,d=Math.hypot(u-x,v-z)
   if(d<near){near=d;streetStop=i}
 }
 if(y>8)g.viewMode=2
 setMenu('')
 const label=lookIndex<0?'':'V20  '+(lookIndex+1)+' / '+highlights.length+'   ·   '
 notice(label+(country11[name]||where(g.p.x,g.p.z))+'   ·   B kamera   ·   K sledeći pogled',3.8)
}
function profileStop(i,query){
 if(!query||!Number.isInteger(i)||!tour[i])return false
 const p=query.split(',').map(Number)
 if(p.length!==3||!p.every(Number.isFinite))return false
 const [x,z,degrees]=p
 if(Math.abs(x)>6000||Math.abs(z)>6000||degrees<0||degrees>360)return false
 const hit=nearest(x,z,r=>r[5]===tour[i].name)
 if(!hit||hit.d>.18)return false
 const yaw=degrees*Math.PI/180
 if(!g.visit({eye:[x,z,x+16*Math.sin(yaw),z-16*Math.cos(yaw),1.59]}))return false
 streetStop=i;view.clear();setMenu('')
 notice(tour[i].name+'   ·   ≈ '+Math.round(datum+ground(g.p.x,g.p.z))+' m n. v.   ·   V pozovi auto',5)
 return true
}
function streetAt(i){
 const j=(i+tour.length)%tour.length
 if(!tour[j]||g.mode!=='free'||room)return
 if(!g.visit(tour[j])){notice('Nema slobodnog mesta u ovoj ulici');return}
 streetStop=j;view.clear();setMenu('')
 notice((j+1)+' / '+tour.length+'   ·   '+tour[j].name+'   ·   J sledeća ulica',4)
}
function visit(index){
 if(g.mode!=='free'||index<0)return
 audio.start()
 if(g.visit(sites[index])){
   stop=index;view.clear();setMenu('')
   notice(sites[index].name+'   ·   '+(touch?'Slobodna šetnja':'T sledeće mesto   ·   H sakrij prikaz'),4.4)
   audio.play('select')
 }else{setMenu('');notice('Nema mesta za posmatranje')}
}
function enterTour(i){
 if(!tour15[i])return
 if(g.mode==='home')g.reset('walk')
 const s=tour15[i]
 if(!g.visit(s)){notice('Položaj trenutno nije dostupan');return}
 lastMap=-1;view.clear();stop=sites.findIndex(v=>v.id===s.id)
 setMenu('')
 notice(s.name+(touch?'':'   ·   9 izbor lokacije   ·   H sakrij prikaz'),4)
}
let filming28=false
function mountStudio28(){
 const dlg=$('movie28'),launch=$('studio28'),save=$('saveClip28')
 const rec=$('capture28'),exit=$('leave28'),report=$('report28'),title=report.textContent
 const opts=[$('shape28'),$('subject28')]
 const clear=()=>{
   if(save.hasAttribute('href'))URL.revokeObjectURL(save.href)
   save.removeAttribute('href');save.hidden=true
 }
 launch.hidden=!(window.VideoEncoder&&window.VideoFrame)
 launch.onclick=()=>{
   if(launch.hidden||filming28||dlg.open||$('theater27')?.open||
      !(menu==='home'||menu==='tour'&&from==='home'))return
   setMenu('studio')
   $('monitor28').hidden=true;report.textContent=title
   clear();dlg.showModal();rec.focus()
 }
 exit.onclick=()=>dlg.close()
 dlg.onclose=()=>{clear();if(!filming28)setMenu('home')}
 rec.onclick=async()=>{
   if(filming28||!dlg.open)return
   clear();report.textContent='Pripremam osvetljenje i kameru…'
   filming28=true
   rec.disabled=true;exit.textContent='Prekini'
   for(const el of opts)el.disabled=true
   try{
     const movie=await record28(g,view,dlg,film12)
     if(!dlg.open)return
     save.download='Svilajnac-V28-'+opts[1].value+'-'+opts[0].value+'.webm'
     save.href=URL.createObjectURL(movie);save.hidden=false
     report.textContent='Snimak je spreman. Sačuvaj ga pre izlaska.'
     save.focus()
   }catch{
     report.textContent='Snimanje nije završeno. Probaj 720 × 1280.'
   }finally{
     filming28=false;last=deadline=acc=menuClock=0
     rec.disabled=false;exit.textContent='Nazad'
     for(const el of opts)el.disabled=false
     g.reset('home');view.clear()
     if(!dlg.open)setMenu('home')
     redraw()
   }
 }
}
let frontUntil28=-1
function explore27(battle=false,key=397685200){
 const town=town27(),item=town.items[town.lookup.get(key)]||town.items[town.lookup.get(397685200)]
 if(battle)start('disaster',entranceView28(item))
 else{start('walk');frontWalk28(item)}
 g.p.pitch=-.058
 notice((item.key===397685200?'Vračarska 14  ·  ':'')+(touch?'Pomeraj palicu za ulazak':'Kreni napred kroz vrata'),3.6)
 frontUntil28=noticeUntil
}
function breach27(){
 start('disaster',{eye:[337.675,682.65,342.035,675.705,1.51]})
 g.disaster.select(6)
 notice(touch?'Disaster  ·  Vračarska  ·  ◉ impuls':'Disaster  ·  Vračarska  ·  Klik ili Q za impuls',5.1)
}
function controls(){
 mountTour27({visit:i=>{audio.start();enterTour(i)},explore:()=>explore27(),matchWalk:()=>explore27(true),breach:breach27,muted:()=>muted})
 $('tourStart').onclick=$('tourPause').onclick=()=>open('tour')
 mountStudio28()
 phone=campaignUI(g,story,{setMenu,notice,redraw})
 lobby=arena({g,start:()=>start('online'),solo:()=>start('disaster'),notice,paused:()=>!!menu})
 document.querySelectorAll('[data-mode]').forEach(m=>m.onclick=()=>m.dataset.mode==='disaster'?lobby.open():start(m.dataset.mode))
 $('homeWalk20').onclick=()=>{audio.start();walkHouse20(1)}
 $('detailStart').onclick=()=>{audio.start();detailVisit(0)}
 $('streetStart').onclick=()=>{audio.start();patrol.show(true)}
 $('depthClose').onclick=back
 $('patrolPause').onclick=()=>patrol.show()
 document.querySelectorAll('.help').forEach(b=>b.onclick=()=>open('guide'))
 document.querySelectorAll('.atlas').forEach(b=>b.onclick=()=>g.disaster?.online?g.disaster.cycle():open('atlas'))
 document.querySelectorAll('.back').forEach(b=>b.onclick=()=>setMenu(from))
 map.onRoute=dest=>{
   if(g.mode!=='free')return
   if(story.live){setMenu('');notice('U prekida izazov pre izbora druge rute');return}
   audio.start();patrol.cancel();g.destination=dest;lastMap=-1;setMenu('')
   notice(dest?'Odredište  ·  '+dest.title:'Ruta je obrisana');audio.play('ready')
 }
 map.onVisit=dest=>{
   if(story.active){setMenu('');return notice('U priči koristi telefon za izbor odredišta.')}
   if(dest.eye){
     audio.start()
     const ok=frontWalk28(dest.entry28,dest.door28)||g.visit(dest)
     view.clear();setMenu('')
     notice(ok?dest.title+(dest.unit?'  ·  E za lokal':dest.entry28?'  ·  Priđi vratima':''):'Nema slobodnog mesta ispred objekta')
   }else visit(sites.findIndex(s=>s.name===dest.title))
 }
 $('storeEnter').onclick=enterShop
 $('exitRoom').onclick=()=>leaveShop(true)
 $('storeNext').onclick=()=>{
   const next=nextShop()
   if(next)map.onRoute(next)
   else setMenu('')
 }
 $('storeClose').onclick=()=>setMenu('')
 $('storeMap').onclick=()=>{
   from='';setMenu('atlas')
   map.select(openShop,true)
 }
 map.onTravel=dest=>{
   if(g.mode!=='free')return
   if(story.active){setMenu('');return notice('U priči koristi telefon za izbor odredišta.')}
   audio.start();const ok=g.travel(dest);setMenu('')
   if(!ok)notice('Ovde nema dovoljno mesta za vozilo')
 }
 $('options').onclick=()=>open('settings')
 $('film12').onchange=()=>{film12=$('film12').checked;write('film12',film12);view.setFilm(film12);redraw()}
 $('portrait').onchange=()=>{view.focusAllowed=$('portrait').checked;write('portrait8',view.focusAllowed)}
 for(const b of document.querySelectorAll('[data-profile]'))b.onclick=()=>{
   if(profile===b.dataset.profile)return
   profile=b.dataset.profile
   q=level21(profile);rate=profiles21[profile].limit
   write('display21',profile);write('rate21',rate)
   settings()
 }
 for(const b of document.querySelectorAll('[data-rate]'))b.onclick=()=>{
   rate=Number(b.dataset.rate);write('rate21',rate);deadline=0
   governor.reset(governor.step);settings()
 }
 $('numbers').onchange=()=>{debug=$('numbers').checked;write('debug',debug)}
 for(let b of document.querySelectorAll('[data-sky],[data-rain]'))b.onclick=()=>{
   if('sky'in b.dataset){sky=Number(b.dataset.sky);write('sun',sky)}
   if('rain'in b.dataset){rain=Number(b.dataset.rain);write('rain',rain)}
   settings()
 }
 $('pauseBtn').onclick=()=>setMenu('pause')
 $('quit').onclick=goHome;$('resume').onclick=()=>{audio.start();setMenu('')};$('again').onclick=()=>start(story.active?'story':g.strolling?'walk':g.mode)
 $('volumeB').onclick=()=>{muted=!muted;write('muted',muted);audio.start();soundIcon();audio.play('select')}
 $('full').onclick=async()=>{
   try{
     if(document.fullscreenElement)return await document.exitFullscreen()
     await document.documentElement.requestFullscreen({navigationUI:'hide'})
     if(touch)await window.screen.orientation?.lock?.('landscape').catch(()=>{})
   }catch{
     if(!document.fullscreenElement)document.getElementById('installGame')?.click()
   }
 }
 if(!document.fullscreenEnabled||matchMedia('(display-mode: fullscreen)').matches&&!document.fullscreenElement)$('full').hidden=true
 document.addEventListener('pointerlockchange',()=>{
   const wasRequested=exitRequested
   exitRequested=false
   if(document.pointerLockElement===screen){
     lockFailed=false
     if(menu)release()
   }else if(!menu&&!touch){
     if(wasRequested)lock()
     else setMenu('pause')
   }
 })
 document.addEventListener('pointerlockerror',()=>{lockFailed=true})
 document.addEventListener('contextmenu',e=>{
   if(!e.target.closest?.('#arenaLobby, input, textarea'))e.preventDefault()
 })
 window.addEventListener('keydown',e=>{
   const code=e.code
   if($('movie28').open||filming28)return
   if(code==='F8'&&e.shiftKey&&!e.repeat&&!$('studio28').hidden&&(menu==='home'||menu==='tour')){
     e.preventDefault();$('studio28').click();return
   }
   if($('theater27')?.open)return
   if(!menu&&story.active&&!room&&!(g.walk28.inside&&code==='KeyT')&&['KeyJ','KeyK','KeyI','KeyO','KeyT'].includes(code)){
     if(!e.repeat)notice('Za obilazak grada izaberi slobodnu šetnju.')
     return
   }
   if(menu==='phone'){if(code==='Escape'||code==='KeyC'){e.preventDefault();phone.close()}return}
   if(menu==='tour'){
     if(!e.repeat&&!e.altKey&&!e.ctrlKey&&!e.metaKey){
       if(code==='Escape'||code==='KeyP'){e.preventDefault();back()}
       else if(/^Digit[0-9]$/.test(code)){e.preventDefault();audio.start();enterTour((Number(code.at(-1))+9)%10)}
     }
     return
   }
   if((code==='Digit6'||code==='Digit7')&&!e.repeat&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&(menu==='home'||(!menu||menu==='pause')&&g.mode==='free'&&!room&&!view.door&&!story.live&&!patrol.active)){
     e.preventDefault();audio.start()
     if(code==='Digit7')walkHouse20(e.shiftKey?-1:1)
     else detailVisit(e.shiftKey?Math.max(0,buildingIndex)-1:buildingIndex+1)
     return
   }
   if((code==='Digit9'||code==='Digit5')&&!e.repeat&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&(menu==='home'||(!menu||menu==='pause')&&g.mode==='free'&&!room&&!view.door&&!story.live&&!patrol.active)){
     e.preventDefault();open('tour');return
   }
   if(menu==='depth'){
     if(!e.repeat&&['Escape','KeyO'].includes(code)){e.preventDefault();back()}
     return
   }
   if(!menu&&!room&&!view.door&&g.mode==='free'&&!e.altKey&&!e.metaKey&&!e.ctrlKey){
     if(code==='KeyO'||code==='KeyI'){
       e.preventDefault()
       if(!e.repeat){audio.start();if(code==='KeyO')patrol.show()
       else patrol.step(e.shiftKey?-1:1,streetStop)}
       return
     }
     if(patrol.active&&['KeyK','KeyJ','KeyT'].includes(code)){notice('U prekida foto-patrolu');return}
   }
   if(code==='KeyX'&&e.repeat)return
   if(code==='KeyK'&&!room&&!menu&&!view.door&&g.mode==='free'&&!e.altKey&&!e.ctrlKey&&!e.metaKey){
     if(!e.repeat){
       audio.start()
       const i=lookIndex<0&&e.shiftKey?0:lookIndex
       lookAtStreet(highlights[(i+(e.shiftKey?-1:1)+highlights.length)%highlights.length])
     }
     return
   }
   if(code==='KeyJ'&&!room&&!menu&&g.mode==='free'&&!e.altKey&&!e.ctrlKey&&!e.metaKey){if(!e.repeat){audio.start();streetAt(e.shiftKey?Math.max(0,streetStop)-1:streetStop+1)}return}
   if(code==='KeyT'&&!room&&!menu&&!g.walk28.inside&&e.shiftKey&&!e.repeat&&g.mode==='free'){visit((stop<1?sites.length:stop)-1);return}
   if(e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented)return
   if(e.target?.tagName==='INPUT'&&menu==='atlas'&&code!=='Escape')return
   if(!menu||['Space','ArrowDown','ArrowUp'].includes(code)&&e.target===document.body)e.preventDefault()
   if(e.repeat)return
   if(code==='Enter'&&menu==='store'&&e.target===document.body&&(interiors.has(openShop?.id)||storeTour)){enterShop();return}
   if(code==='KeyE'&&menu==='store'){setMenu('');return}
   if(code==='Escape'||code==='KeyP'){back();return}
   if(code==='KeyM'&&g.disaster?.online){if(!menu)g.disaster.cycle();return}
   if(code==='KeyM'){if(menu==='store')$('storeMap').click();else if(menu==='atlas')back();else if(menu!=='guide'&&menu!=='settings'&&menu!=='end')open('atlas');return}
   if(code==='Enter'&&e.target===document.body&&menu==='home'){start('story');return}
   key(code,true)
 })
 window.addEventListener('keyup',e=>key(e.code,false))
 window.addEventListener('pagehide',()=>{if(story.active)story.saveGame(g)})
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&story.active)story.saveGame(g)})
 window.addEventListener('blur',()=>{if(!menu)setMenu('pause')})
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&!menu)setMenu('pause')})
 window.addEventListener('resize',()=>{menuClock=0;view.resize();displayInfo21();if(menu==='atlas')map.draw(g,true);if(menu&&menu!=='home')redraw()})
 screen.addEventListener('pointerdown',e=>{
    if(menu)return
    if(e.pointerType==='touch'){
      // Keep one look finger even when a second one lands on the scenery.
      if(!drag){
        screen.setPointerCapture(e.pointerId)
        drag={id:e.pointerId,x:e.clientX,y:e.clientY,gain:clamp(540/Math.min(innerWidth,innerHeight),1,1.65)}
      }
      return
    }
    if(e.button===0){
      // A guest starts from a data event. Browsers may require a fresh
      // gesture on the canvas before they grant pointer lock.
      if(!document.pointerLockElement&&(!lockFailed||g.disaster?.online))lock()
      key('fire',true)
    }
    if(e.button===2){key('zoom',true);drag={id:e.pointerId,x:e.clientX,y:e.clientY}}
 })
 document.addEventListener('mousemove',e=>{if(!menu&&document.pointerLockElement===screen)look(e.movementX,e.movementY)})
 window.addEventListener('pointermove',e=>{
    if(!menu&&!document.pointerLockElement&&drag&&e.pointerId===drag.id){
      const gain=drag.gain||1
      look((e.clientX-drag.x)*gain,(e.clientY-drag.y)*gain)
      drag.x=e.clientX;drag.y=e.clientY
    }
 })
 function endLook(e){
   if(e.pointerType==='mouse'&&e.type!=='lostpointercapture'){
     if(e.button===0||e.type==='pointercancel')key('fire',false)
     if(e.button===2||e.type==='pointercancel')key('zoom',false)
   }
   if(drag&&e.pointerId===drag.id)drag=false
 }
 window.addEventListener('pointerup',endLook)
 window.addEventListener('pointercancel',endLook)
 screen.addEventListener('lostpointercapture',endLook)
 if(touch){
   const stick=$('stick'),pads=$('pads'),panel=$('hud'),status=$('status')
   $('pauseBtn').setAttribute('aria-label','Pauza')
   const brake=document.createElement('button')
   brake.dataset.key='KeyS';brake.textContent='Koči';brake.hidden=true
   brake.setAttribute('aria-label','Kočnica')
   const lamp=document.createElement('button')
   lamp.dataset.key='light27';lamp.textContent='L';lamp.hidden=true
   lamp.dataset.label='Svetlo';lamp.setAttribute('aria-label','Svetlo')
   const tv=document.createElement('button')
   tv.id='tv27';tv.dataset.key='KeyT';tv.textContent='TV';tv.hidden=true
   pads.append(brake,lamp,tv)
   const buttons=[...panel.querySelectorAll('[data-key]')]
   const labels={KeyB:'Kamera',KeyV:'Pozovi',KeyJ:'Ulica',KeyF:'Auto',KeyE:'Radnja',Space:'Skok',fire:'Akcija',
     KeyN:'Priča',KeyL:'Vožnja',KeyU:'Prekid',KeyY:'Radnja'}
   // Pointer IDs are independent. Lifting the steering thumb cannot
   // release a pedal, and a second contact cannot steal a held button.
   const owners=new Map()
   let center=null,x=0,y=0,driving=false,inside=false
   const drive={steer:0,throttle:0,reverse:0,brake:0},walk={heading:0,strength:0}
   const axis=v=>Math.sign(v)*clamp((Math.abs(v)-.14)/.86,0,1)
   function motion(){
     lastInput=performance.now()
     const braking=owners.has(brake)
     if(driving){
       stickDrive27(drive,x,y,braking)
       g.touchDrive21=!menu&&g.driving&&(center||braking)?drive:null
       return
     }
     walk.strength=axis(Math.hypot(x,y))
     if(menu||!center||!walk.strength){
       g.held.walk21=null
       if(center)center.base=null
       walk.curve=walk.look=walk.pitch=null;walk.offset=0;walk.pace=1
       return
     }
     // Anchor this gesture to its initial view. A held diagonal must not
     // rotate the movement vector again as the camera catches up.
     center.base??=(room?.pos||g.p).angle
     walk.raw=center.base-Math.atan2(x,-y)
     walk.heading=walk.raw+(walk.offset||0)
     g.held.walk21=walk
   }
   function steer(e){
     if(!center||owners.get(stick)!==e.pointerId)return
     const dx=e.clientX-center.x,dy=e.clientY-center.y
     const r=Math.max(center.radius,Math.hypot(dx,dy))
     x=dx/center.travel;y=dy/center.travel
     stick.firstElementChild.style.transform='translate('+dx/r*center.radius+'px,'+dy/r*center.radius+'px)'
     motion()
   }
   function lift(button,id){
     if(owners.get(button)!==id)return
     owners.delete(button)
     button.classList.remove('held21')
     if(button===stick){
       center=null;x=y=0;stick.firstElementChild.style.transform=''
       motion()
     }else if(button===brake)motion()
     else key(button.dataset.key,false)
     if(button.hasPointerCapture(id))button.releasePointerCapture(id)
   }
   function releaseFingers(){
     for(const [button,id] of owners)lift(button,id)
     g.touchDrive21=g.held.walk21=null
     if(drag&&drag.gain){
       if(screen.hasPointerCapture(drag.id))screen.releasePointerCapture(drag.id)
       drag=false
     }
   }
   function syncPads(){
     const car=!room&&status.classList.contains('driving')
     if(panel.hidden||car!==driving||inside!==!!room)releaseFingers()
     driving=car;inside=!!room
     brake.hidden=!car
     const house=!room&&g.walk28.interior
     lamp.hidden=!house
     tv.hidden=!house||!view.walkRooms.channel.available
     tv.dataset.label=house&&view.walkRooms.channel.active?'Ugasi':'Pusti'
     tv.setAttribute('aria-label',tv.dataset.label+' TV')
     stick.setAttribute('aria-label',car?'Gore vožnja, dole rikverc, levo i desno skretanje':'Kretanje i smer pogleda')
     labels.KeyF=room?'Izlaz':car?'Izađi':'Auto'
     labels.KeyE=room?'Pričaj':'Radnja'
     labels.KeyV=g.disaster?'Oprema':car?'Vrati':'Pozovi'
     labels.fire=story.active?'Napad':'Impuls'
     for(const b of buttons){
       if(b.dataset.key==='Space')b.hidden=car
       const label=labels[b.dataset.key]
       if(!label||label===b.dataset.label)continue
       b.dataset.label=label
       b.setAttribute('aria-label',label)
     }
   }
   for(const b of [stick,...buttons]){
     b.onpointerdown=e=>{
       if(menu||owners.has(b)||e.button!==0)return
       e.preventDefault()
       b.setPointerCapture(e.pointerId)
       owners.set(b,e.pointerId);b.classList.add('held21')
       if(b===stick){
         const r=stick.getBoundingClientRect()
         center=pad27(r,driving)
         steer(e)
       }else if(b===brake)motion()
       else key(b.dataset.key,true)
     }
     b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>lift(b,e.pointerId)
   }
   stick.onpointermove=steer
   const changes=new MutationObserver(syncPads)
   changes.observe(panel,{attributeFilter:['hidden','class']})
   changes.observe($('hud'),{attributeFilter:['class','data-visit','data-floor28']})
   changes.observe(status,{attributeFilter:['class']})
   changes.observe($('stage'),{childList:true})
   if(window.screen?.orientation?.addEventListener)window.screen.orientation.addEventListener('change',releaseFingers)
   else window.addEventListener('orientationchange',releaseFingers)
   window.addEventListener('blur',releaseFingers)
   syncPads()
 }
 screen.addEventListener('webglcontextlost',e=>{e.preventDefault();if(!menu)setMenu('pause');$('loading').hidden=false;document.querySelector('#loading span').textContent='Obnavljam 3D prikaz…'})
 screen.addEventListener('webglcontextrestored',()=>{show('loading',false);view.renderer.shadowMap.needsUpdate=true;view.walkRooms.shadows.reset();view.walkRooms.guests.reset();menuClock=0;if(menu)redraw()})
}

const tapKeys21=touch?['KeyJ','fire','KeyE'].map(k=>document.querySelector('[data-key="'+k+'"]')):null
function hideTouch21(i,hidden){const el=tapKeys21[i];if(el&&el.hidden!==hidden)el.hidden=hidden}
let lastMap=-1
// Cache only values owned by the in-game HUD. The map and shop panels can
// change text independently, so keep those updates on the regular helpers.
const hudState={}
function hud(){
 const car=g.driving,mission=g.mode==='mission',racing=g.mode==='race',p=g.p,goal=g.target,d=goal?dist(p,goal):999
 const battle=g.disaster,h=hudState,driving=!!car
 phone.hud()
 $('aim').classList.toggle('assisted26',!!battle?.assist)
 const moved=h.x!==p.x||h.z!==p.z
 if(moved){
   h.x=p.x;h.z=p.z
   h.street=where(p.x,p.z)
   word('street',h.street)
 }
 const streetName=h.street
 const where28=g.walk28,inside=where28.interior&&where28.inside
 if(!battle&&!car&&!mission&&!racing&&!inside){
   if(moved||h.angle!==p.angle){h.shop=frontAt(p);h.angle=p.angle}
 }else{h.shop=null;h.angle=undefined}
 const shop=h.shop,nearCar=!car&&g.nearCar
 const approach=!inside&&!shop&&looking28(p,where28)
 if(touch){
   const code=inside?inside.floor+'-'+(+view.walkRooms.channel.available)+'-'+(+view.walkRooms.channel.active):''
   if(code!==h.floor){h.floor=code;$('hud').dataset.floor28=code}
 }
 const n=mission||goal?g.living.length:0
 if(h.mode!==g.mode||h.driving!==driving||h.battle!==!!battle||h.campaign!==story.active){
   h.campaign=story.active
   h.mode=g.mode;h.driving=driving;h.battle=!!battle
   $('hud').classList.toggle('battle',!!battle)
   show('aim',!!battle||(mission||story.active)&&!car);show('status',!!battle||mission||driving);show('health',!!battle||mission)
   show('tach',driving);show('gear',driving)
   $('status').classList.toggle('driving',driving)
 }
 if(inside&&noticeUntil===frontUntil28)noticeUntil=0
 if(g.t>noticeUntil)word('notice','')
 if(touch){
   hideTouch21(0,g.mode!=='free'||story.active||!!inside)
   hideTouch21(1,!battle&&(!mission||!!car)&&!(story.active&&!car))
   hideTouch21(2,(!mission&&!shop)||!!car||!!inside)
 }
 if(h.flash!==flash){h.flash=flash;$('danger').style.opacity=flash}
 const houseHUD=inside&&!battle&&!story.live&&!story.active&&!patrol.active
 const hint=g.mode==='free'&&!houseHUD&&!view.door&&!patrol.active?story.hint(g):null
 const storyHint=hint&&!(nearCar&&!story.live&&!story.focus)
 const storyText=storyHint&&(!shop||story.focus||story.live)
 if(battle?.online)onlineHUD(battle,word,touch)
 else if(battle){
   const left=Math.ceil(battle.limit-g.t)
   word('stage','Disaster   /   Talas 0'+battle.wave+' od 03')
   word('task','Izdrži '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0'))
   word('sub',battle.kitName+'  ·  '+(touch?'Oprema':'V za promenu'))
 }else if(patrol.active){
   const t=patrol.active
   word('stage','Foto-patrola   ·   '+(t.taken+1)+' / '+t.count)
   word('task',t.goal.title)
   word('sub',patrol.hint)
 }else if(!storyText&&!houseHUD){
 const task=mission?(g.phase===3?goal.label:n?goal.label:'Prekini signal u žutom krugu'):racing?'Kapija '+(g.phase+1)+' / '+race.length:goal?.title||streetName
 word('stage',mission?(g.phase===3?'Završnica':'Zona 0'+(g.phase+1)+' / 03')+'  •  '+goal.title:racing?'Trka na vreme':car?'Slobodna vožnja':g.strolling?'Šetnja  ·  '+seals.size+' / '+trail.length:'Slobodna šetnja')
 word('task',task)
 word('sub',mission?(g.phase===3?(n?'Potera  ·  ':''):n?'Dronovi  '+(goal.bots.length-n)+' / '+goal.bots.length+'    ·    ':'')+Math.round(d)+' m':racing?'Do kapije  '+Math.round(d)+' m':goal?'Do odredišta  '+Math.round(d)+' m':touch?(car?'↑ Kreni · ↓ Rikverc · ↔ Skreni':'Kamera prati hod · Prevuci za pogled'):car?'S kočnica  ·  Razmak ručna':'WASD  ·  Shift za trčanje')
 }
 if(!battle?.online)word('score',battle?g.score+' P':mission?g.score+' P':racing?clock(g.t):'')
 if(h.hp!==g.hp){
   h.hp=g.hp;word('hp',Math.ceil(g.hp))
   const bar=$('bar').firstElementChild.style
   bar.width=g.hp+'%';bar.background=g.hp>30?'#9fe795':'#ff5444'
 }
 const hit=g.t<hitUntil
 if(h.hit!==hit){h.hit=hit;$('aim').classList.toggle('hit',hit)}
 const speed=car?Math.hypot(car.speed,car.side):0
 if(car){
   const damage=Math.round((car.damage||0)*100)
   if(h.damage!==damage){
     h.damage=damage;show('damage12',damage>0)
     if(damage)word('damage12','Šteta  '+damage+'%')
   }
   const locked=car.handbrake>.39,changing=car.shift>0
   if(h.locked!==locked){h.locked=locked;$('tach').classList.toggle('warn',locked)}
   word('motorName',battle?(g.reload?'Punjenje…':'Impulsi   '+g.charge+' / 12'):locked?'Ručna kočnica':'Resava '+models[car.tune])
   word('gear',car.gear===-1?'R':car.gear)
   if(h.changing!==changing){h.changing=changing;$('gear').classList.toggle('changing',changing)}
   const rpm=Math.min(1,car.rpm/7000).toFixed(3)
   if(h.rpm!==rpm){h.rpm=rpm;$('rev').firstElementChild.style.transform='scaleX('+rpm+')'}
   // Update the number without reparsing the unit or replacing its DOM node.
   const kmh=Math.round(speed*3.6)
   if(h.speed==null)html('stat',kmh+' <small>KM/H</small>')
   else if(kmh!==h.speed)$('stat').firstChild.nodeValue=kmh+' '
   h.speed=kmh
 }else{
   h.speed=null
   html('stat',g.reload?'⚡ <small>PUNJENJE</small>':g.charge+' <small>/ 12</small>')
 }
 let prompt=''
 if(battle)prompt=car&&!touch&&Math.abs(car.speed)<1?'<kbd>F</kbd> Izađi iz auta':nearCar?'<kbd>F</kbd> Uđi u auto':''
 else if(mission&&g.phase<3&&d<3.65&&!n&&!car)prompt='Drži <kbd>E</kbd> za prekid veze'
 else if(car&&!racing&&(d<31||!touch&&speed<1))prompt=Math.abs(car.speed)>6&&d<31?'Uspori i izađi iz auta':'<kbd>F</kbd> Izađi iz auta'
 else if(shop)prompt='<kbd>E</kbd> '+safe(shop.unit.name)+(interiors.has(shop.id)?'  ·  Ulaz':'')+(trail.includes(shop)&&!seals.has(shop.id)?'  ·  Pečat':'')
 else if(approach)prompt='Uđi peške'
 else if(nearCar)prompt='<kbd>F</kbd> Uđi u auto'
 else if(!car&&mission&&n&&d<36&&g.fired<4)prompt=touch?'Drži ◉ za impuls':'Levi klik za impuls  ·  Desni za zum'
 else if(!car&&mission&&d>95&&g.phase>0&&!touch&&Math.floor(g.t/7)%2===0)prompt='<kbd>V</kbd> Pozovi auto'
 else if(!car&&g.t<9&&!touch)prompt='<kbd>WASD</kbd> Kretanje  <kbd>Shift</kbd> Trčanje'
 else if(!car&&mission&&lockFailed&&!touch&&g.t<18)prompt='Strelice za pogled  ·  Q za impuls'
 if(car&&g.mode==='free'&&!touch&&speed<.41)prompt+='　<kbd>N</kbd> Promeni auto'
 const speaking=g.mode==='free'&&story.until>g.t
 show('storyLine',speaking)
 if(speaking)word('storyLine',story.subtitle)
 show('storyKeys',touch&&!inside&&g.mode==='free'&&(!car||story.driver||!!patrol.active))
 show('ride8',!story.active&&story.idx===3&&!story.live);show('next8',!story.active&&!story.live&&!patrol.active);show('quit8',!story.active&&(story.live||!!patrol.active))
 if(storyHint){
   if(storyText){
     word('stage',hint[0]);word('task',hint[1]);word('sub',hint[2])
     if(!approach&&(!shop||!interiors.has(shop.id)))prompt=safe(hint[3]).replace(/(?:^|(?<= ))([YNLF])  /g,'<kbd>$1</kbd> ')
   }else prompt+='　<kbd>Y</kbd> Razgovor'
 }
 if(patrol.active)prompt='<kbd>U</kbd> Prekid   ·   <kbd>O</kbd> Deonice'+(!car&&!nearCar?'   ·   <kbd>V</kbd> Pozovi auto':'')
 if(inside){
   const title=inside.onStair?'Stepenište':inside.floor?inside.floor+'. sprat':'Prizemlje'
   if(houseHUD){
     word('stage',where28.plan?.item.key===397685200?'Vračarska 14':streetName)
     word('task',title)
     const guide=inside.onStair?'Drži palicu napred':inside.floor?'Za izlaz siđi u prizemlje':'Za izlaz prođi kroz vrata'
     word('sub',touch?guide:'L svetlo'+(view.walkRooms.channel.available?'  ·  T televizor':''))
   }
   prompt=battle||story.active?title:''
 }else if(approach&&!story.active&&!patrol.active)prompt='Uđi peške'
 html('prompt',view.door?'':prompt)
 if(h.interact!==g.interact){
   h.interact=g.interact;show('hold',g.interact>0)
   $('hold').firstElementChild.style.width=(g.interact/1.15*100)+'%'
 }
 const mark=!!goal&&d>(racing?10.5:goal?.story?1.85:5)
 show('waypoint',mark)
 if(mark){
   const cam=view.camera
   marker.set(goal.x,ground(goal.x,goal.z)+(racing?2.7:goal?.story?1.42:4.6),goal.z).project(cam)
   let a=wrap(angleTo(p,goal)-p.angle),x=clamp(marker.x,-.87,.87),y=clamp(marker.y,-.45,.55)
   if(marker.z>1||marker.z<0){x=a>0?-.87:.87;y=0}
   if(!car&&n>0&&d<32)y=.40
   if(goal?.story&&d<6)y+=.1
   if(g.t<noticeUntil)y=Math.min(y,.39)
   let m=$('waypoint');m.style.left=50+50*x+'%';m.style.top=50-50*y+'%'
   const meters=Math.round(d)+' m'
   if(m.lastElementChild.textContent!==meters)m.lastElementChild.textContent=meters
 }
 if(g.t<lastMap||g.t-lastMap>.078){map.draw(g);lastMap=g.t}
}
// Follow in simulation time so the same gesture feels alike at 30 and 60 FPS.
function followTouch21(dt){
 if(g.driving){
   if(drag?.gain)g.lookTime=g.t+(g.disaster ? .52 : .32)
   return
 }
 const walk=g.held.walk21
 if(!walk)return
 const freeLook=drag||g.held.zoom||g.held.fire
 if(!room&&walk.raw!=null)steerStair28(g,walk,freeLook)
 if(freeLook)return
 const p=room?.pos||g.p
 const delta=wrap((walk.look??walk.heading)-p.angle)
 p.angle+=clamp(delta*(1-Math.exp(-7.5*dt)),-4.6*dt,4.6*dt)
 if(walk.pitch!=null||!g.disaster)p.pitch+=((walk.pitch??-.04)-p.pitch)*(1-Math.exp(-4*dt))
}
// Interpolate the last two fixed simulation poses for the renderer. Restore
// the exact state before navigation, scoring, input or the next Rapier step.
const pose={}
function fixedStep(){
 const p=g.p
 pose.ref=p;pose.car=g.driving;pose.x=p.x;pose.z=p.z;pose.a=p.angle;pose.lift=g.lift;pose.y=p.y
 if(touch)followTouch21(1/60)
 g.tick(1/60)
 if(g.mode==='free'){if(patrol.active)patrol.tick(1/60);else story.tick(g,1/60)}
}
function drawFrame(dt){
 const p=g.p,c=g.driving
 if(!dt||pose.ref!==p||pose.car!==c||view.door||Math.hypot(p.x-pose.x,p.z-pose.z)>1.25||g.mode==='mission'){
   view.update(dt,fxTime,false);return
 }
 const x=p.x,z=p.z,y=p.y,a=p.angle,h=g.lift,r=clamp(1-acc*60,0,1)
 p.x+=(pose.x-x)*r;p.z+=(pose.z-z)*r
 if(c){c.x=p.x;c.z=p.z;c.angle=p.angle=a+wrap(pose.a-a)*r}
 else{
   g.lift+=(pose.lift-h)*r
   if(g.walk28.inside)p.y+=(pose.y-y)*r
   if(g.held.walk21&&!drag)p.angle+=wrap(pose.a-a)*r
 }
 try{view.update(dt,fxTime,false)}
 finally{
   p.x=x;p.z=z;p.y=y;p.angle=a;g.lift=h
   if(c){c.x=x;c.z=z;c.angle=a}
 }
}
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
function adjustResolution(dt){
 if(profile!=='auto'||room)return
 const moving=Math.abs(g.driving?.speed??g.onFootSpeed??0)>.6
 const scale=governor.sample(dt,rate,moving)
 if(scale!=null){view.quality=scale;view.resize();displayInfo21()}
}
let lastLook20=-1000,yaw20=0,pitch20=0
let lastInput=0,last=0,acc=0,menuClock=0,avg=.017,frames=0,statStart=0,statFrames=0,deadline=0
function frame(t){
 if(filming28){requestAnimationFrame(frame);return}
 // A delayed callback still carries the timestamp of the original vsync.
 // Account for the real elapsed interval instead of sleeping a second time
 // after a long GPU flush or a busy compositor tick.
 const now=performance.now()
 if(document.hidden||t+1<deadline&&now+1<deadline){requestAnimationFrame(frame);return}
 const idle=!menu&&g.mode==='free'&&t-lastInput>8000&&!debug&&!g.touchDrive21&&!Object.values(g.held).some(Boolean)&&Math.abs(g.driving?.speed||0)<.1
 // MAX takes every animation callback. Simulation and collision stay at 60 Hz.
 lastLook20=g.p.angle!==yaw20||g.p.pitch!==pitch20?now:lastLook20
 yaw20=g.p.angle;pitch20=g.p.pitch
 const cap=menu==='home'&&menuClock<7?15:menu?6:idle&&now-lastLook20>230?20:rate
 const interval=cap?1000/cap:0
 deadline=!cap?0:deadline?Math.max(now+Math.min(interval,5),Math.min(deadline+interval,now+interval)):now+interval
 const dt=last?Math.min(.12,(now-last)/1000):0;last=now
 if(!menu){
   acc+=dt
   while(acc>=1/60&&!menu){
     if(room){
       if(touch)followTouch21(1/60)
       room.tick(1/60,g.held);g.t+=1/60
     }else if(!view.door)fixedStep()
     acc-=1/60
   }
   flash=Math.max(0,flash-dt*1.8);fxTime+=dt
   if(!menu){
     if(room){room.draw(view,fxTime,dt,g.held);if(!clean)roomHud()}
     else{if(!idle)adjustResolution(dt);drawFrame(dt);patrol.frame();if(!clean)hud()}
     avg=avg*.95+dt*.05
     if(debug){
       if(!statStart)statStart=now
       else statFrames++
       if(now-statStart>=550){
         const fps=Math.round(1000*statFrames/(now-statStart))
         word('perf',fps+' FPS  ·  '+screen.width+'×'+screen.height+'  ·  '+(g.meters/1000).toFixed(2).replace('.',',')+' km')
         statStart=now;statFrames=0
       }
     }
     frames++
   }
 }else if(menu==='home'&&(menuClock===0||!reduce&&menuClock<7||view.city.pending>0)){
   menuClock+=dt||.001;view.update(dt,menuClock,true)
 }
 audio.tick(dt,{active:!menu,inside:!!room||!!g.walk28.inside,car:g.driving,wet:rain,driving:!!g.driving,speed:g.driving?.speed||0,throttle:g.touchDrive21?g.driving?.throttle>.08:!!(g.held.KeyW||g.held.ArrowUp),danger:g.danger,p:g.p,fire:view.marks.fire,
   pursuit:g.mode==='free'&&story?.active?story.pursuit:null,
   listenerYaw:g.driving?Math.atan2(view.camera.matrixWorld.elements[8],view.camera.matrixWorld.elements[10]):g.p.angle})
 requestAnimationFrame(frame)
}
// Audio on the first impact used to finish generating the full PCM buffer
// on the render thread. Share idle frames with loading and shader linking.
// The normal audio tick takes over if a device gets through loading first.
let loadingSound=true
function prepareDebris(){
 if(muted||!loadingSound)return
 const until=performance.now()+1.6
 for(let i=0;i<8&&performance.now()<until;i++)if(audio.rooms.prepare()&&audio.debris.prepare())return
 requestAnimationFrame(prepareDebris)
}
async function boot(){
 loadMsg('Pokrećem simulaciju…')
 const physics=initPhysics()
 requestAnimationFrame(prepareDebris)
 const fonts=Promise.allSettled(['700 20px Barlow','500 12px Mono','900 60px Condensed'].map(f=>document.fonts.load(f,'Čaršija 60')))
 loadMsg('Pripremam objekte i osvetljenje…')
 await next()
 view=new View(screen,sky,profile)
 await Promise.all([physics,view.ready])
 await settings(true)
 loadMsg('Postavljam ulice i zgrade…')
 await next()
 g=new Game(view.city.blocks,emit);g.audio28=audio;g.touchAim=touch;story=g.story=new Story(read,write,s=>audio.play(s));view.init(g);g.wet=!!rain
 for(const b of directory)b.enterable=interiors.has(b.id)
 map=new MapUI(view.city,$('mini'),$('big'));view.map=map;map.collected=collected
 patrol=createPatrol({g,view,read,write,notice,play:id=>audio.play(id),panel:()=>open('depth'),
   canStart(){if(story.live){notice('Prvo završi izazov ili pritisni U');return false}return !room&&!view.door},
   reset(){patrol.cancel();story.cancel(g);if(g.mode!=='free')g.reset('walk')},
   leave(k){audio.start();streetStop=k;view.clear();lastMap=-1;setMenu('')}})
 loadMsg('Pripremam osvetljenje i vozila…');await next()
 g.reset('free')
 const shaders=view.update(0,0,false,true)
 controls();soundIcon();map.draw(g)
 await Promise.all([shaders,fonts])
 loadMsg('Iscrtavam trg…');await next()
 view.update(0,0,false)
 view.primeCenter();await next()
 view.grade.primeMara(view.scene,view.camera)
 view.walkRooms.prime(view)
 g.reset('home');view.clear();view.update(0,0,true);await next();setMenu('home');show('loading',false)
 loadingSound=false
 window.dispatchEvent(new Event('resava-ready'))
 if(!window.resavaParty)bindInvites(lobby,()=>menu==='home')
 const params=new URLSearchParams(location.hash.slice(1)),listing=params.get('lokal')
 const place=listing&&directory.find(v=>v.id===listing)
 if(params.has('deonica')&&patrol.browse(Number(params.get('deonica')),Number(params.get('tacka')),params.has('patrola'))){}
 else if(visits.slice(0,3).some(v=>v.id===params.get('prica'))){start('walk');story.next(g,visits.findIndex(v=>v.id===params.get('prica')))}
 else if(tour15.some(s=>s.id===params.get('lokacija')))enterTour(tour15.findIndex(s=>s.id===params.get('lokacija')))
 else if(details19.some(d=>d[0]===params.get('detalj')))detailVisit(details19.findIndex(d=>d[0]===params.get('detalj')))
 else if(params.has('enterijer')||params.has('v28')||params.has('ulaz')||params.has('disaster-ulaz')){
   const raw=params.get('ulaz')||params.get('disaster-ulaz')
   explore27(params.has('disaster-ulaz'),raw?Number(raw)||raw:397685200)
 }
 else if(params.has('proboj'))breach27()
 else if(!window.resavaParty?.edition&&(params.has('v27')||params.has('trejler')))open('tour')
 else if(params.has('disaster'))start('disaster')
 else if(params.has('voznja'))start('free')
 else if(params.has('setnja'))start('walk')
 else if(params.has('smena'))start('shift')
 else if(params.get('prica')==='')start('story')
 else if(Object.hasOwn(looks7,params.get('pogled')))lookAtStreet(params.get('pogled'))
 else if(place){open('atlas');map.select(place,true)}
 else if(params.has('kuca')&&walkHouse20(1,Number(params.get('kuca')))){}
 else if(params.has('kadar')&&tour[+params.get('kadar')]){g.reset('walk');const i=+params.get('kadar');if(!profileStop(i,params.get('metar')))streetAt(i)}
 else if(params.has('ulica')){open('atlas');map.search.value=params.get('ulica');map.renderResults();if(map.filtered.length)map.select(map.filtered[0],true)}
 if(__TEST__)window.qa={hud,drawFrame,fixedStep,explore27,frontWalk28,directory,interiors,get profile(){return profile},get cap(){return rate},walkHouse20,get houseID(){return lastHouse20<0?null:homes20()[lastHouse20][0]},patrol,story,visits,get room(){return room},enterShop,leaveShop,localPath,dist,angleTo,view,g,open,start,trail,seals,frontAt,setMenu,goHome,audio,map,setLevel(n){q=n;profile=n===2?'cinema':'balanced';view.setLevel(n,profile);lastInput=performance.now()+7000;frames=0;avg=1/45},get menu(){return menu}}
 window.resavaParty?.ready(()=>menu==='home')
 requestAnimationFrame(frame)
}
boot().catch(err=>{
 window.resavaParty?.failed()
 console.error(err)
 $('retryGame').hidden=false
 $('retryGame').onclick=()=>location.reload()
 document.querySelector('#loading span').textContent='3D prikaz nije pokrenut. Otvori igru u Edge-u ili Chrome-u sa uključenim WebGL 2. '+err.message
})
