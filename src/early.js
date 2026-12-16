import {arenaLobby} from './arenaLobby.js'
import {bindInvites,inviteFromURL} from './arenaInvite.js'
import {mountTour27,tourHeader27} from './premiere27.js'

// One lobby owns the connection from invitation to match. The heavy renderer
// only attaches its handlers once its map, physics and shaders are usable.
const $=id=>document.getElementById(id)
try{
 const saved=JSON.parse(localStorage.getItem('resava.tudjiDug1')||'null')
 if($('storyTag26')&&saved?.version===1&&Number.isInteger(saved.step))$('storyTag26').textContent=saved.step===10?'Nastavi · Epilog':'Nastavi · '+(saved.step+1)+' / 10'
 const n=saved?.shift?.log?.length
 if($('shiftTag27')&&Number.isInteger(n)&&n>0&&n<=18)$('shiftTag27').textContent=n===18?'Ishod · 18 / 18':'Nastavi · '+n+' / 18'
}catch{}
let engine,canOpen,action,match,lastState,resolveReady,failed=false
let touring=false,loading=false
const loaded=new Promise(resolve=>{resolveReady=resolve})
function prepare(){
 if(!loading&&!failed){
   loading=true
   window.removeEventListener('keydown',tourKey)
   window.removeEventListener('keydown',cinemaKey)
   disposeTour?.()
   if(touring)showTour(false)
   window.resavaLoadCity()
 }
 return loaded
}
function run(fn){
 if(canOpen)return fn()
 action=fn
 prepare()
}
const studio=$('studio28')
studio.hidden=!(window.VideoEncoder&&window.VideoFrame)
studio.onclick=()=>run(()=>studio.click())
function cinemaKey(e){
 if(e.code!=='F8'||!e.shiftKey||e.repeat||loading||studio.hidden||$('theater27')?.open||!touring&&$('home').hidden)return
 e.preventDefault();studio.click()
}
window.addEventListener('keydown',cinemaKey)
const lobby=arenaLobby({
 prepare,
 solo:()=>run(()=>engine.solo()),
 begin(data){
   if(canOpen)return engine.begin(data)
   match=data
   prepare()
 },
 receive(id,data){
   if(canOpen)return engine.receive(id,data)
   if(match&&id===0&&(data.t==='snap'||data.t==='over'))lastState=data
 },
 leavePlayer:id=>engine?.leavePlayer(id),
 notice:text=>{if(canOpen)engine.notice(text)},
 fail(text){
   if(canOpen)return engine.fail(text)
   match=lastState=null
   run(()=>lobby.open('',text))
 }
})
window.resavaParty={
 attach(handlers){engine=handlers;return lobby},
 ready(check){
   if(failed)return
   canOpen=check
   document.removeEventListener('click',choose,true)
   $('screen').style.background=''
   resolveReady(true)
   if(match){
     engine.begin(match)
     if(lastState)engine.receive(0,lastState)
   }else action?.()
   action=match=lastState=null
 },
 failed(){
   failed=true
   lobby.leave()
   resolveReady(false)
   $('home').hidden=$('toolbar').hidden=true
   $('loading').hidden=false
 }
}
function choose(e){
 const button=e.target.closest?.('#home button,#toolbar button')
 if(!button||button.id==='installGame')return
 e.preventDefault()
 e.stopImmediatePropagation()
 if(button.dataset.mode==='disaster')return lobby.open()
 if(button.id==='tourStart'&&!loading)return showTour(true)
 if(button.id==='full'){
   if(document.fullscreenElement)return document.exitFullscreen().catch(()=>{})
   return document.documentElement.requestFullscreen({navigationUI:'hide'}).catch(()=>$('installGame').click())
 }
 run(()=>button.click())
}
function showTour(visible){
 touring=visible
 $('home').hidden=$('toolbar').hidden=$('shade').hidden=visible
 $('overlay').hidden=$('tourPanel').hidden=!visible
 if(visible)tourHeader27(true)
 else if(!loading)$('tourStart').focus({preventScroll:true})
}
function tourKey(e){
 if(!touring||$('theater27').open||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return
 if(e.code==='Escape')showTour(false)
 else if(/^Digit[0-9]$/.test(e.code))$('tourCards').children[(Number(e.code.at(-1))+9)%10]?.click()
 else return
 e.preventDefault()
}
const disposeTour=mountTour27({
 visit:i=>run(()=>$('tourCards').children[i].click()),
 explore:()=>run(()=>$('explore27').click()),
 matchWalk:()=>run(()=>$('walkMatch28').click()),
 breach:()=>run(()=>$('breach27').click()),
 muted:()=>{try{return localStorage.getItem('resava.muted')==='true'}catch{return false}}
})
document.querySelector('#tourPanel .back').onclick=()=>showTour(false)
window.addEventListener('keydown',tourKey)
if(!document.fullscreenEnabled||matchMedia('(display-mode: fullscreen)').matches)$('full').hidden=true
$('home').hidden=$('toolbar').hidden=$('shade').hidden=false
$('loading').hidden=true
document.addEventListener('click',choose,true)
const deepLink=location.hash&&inviteFromURL()===null
const edition=window.resavaParty.edition=!!deepLink&&/^#(v27|trejler)$/.test(location.hash)
bindInvites(lobby,()=>!failed&&!action&&!match&&(canOpen?canOpen():!touring&&(!deepLink||edition)))
if(edition)showTour(true)
else if(deepLink)prepare()
