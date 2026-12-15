import {arenaLobby} from './arenaLobby.js'
import {bindInvites,inviteFromURL} from './arenaInvite.js'

// One lobby owns the connection from invitation to match. The heavy renderer
// only attaches its handlers once its map, physics and shaders are usable.
const $=id=>document.getElementById(id)
try{
 const saved=JSON.parse(localStorage.getItem('resava.tudjiDug1')||'null')
 if($('storyTag26')&&saved?.version===1&&Number.isInteger(saved.step))$('storyTag26').textContent=saved.step===10?'Nastavi · Epilog':'Nastavi priču · '+(saved.step+1)+' / 10'
}catch{}
let engine,canOpen,action,match,lastState,resolveReady,failed=false
const loaded=new Promise(resolve=>{resolveReady=resolve})
function prepare(){
 if(!canOpen&&!failed)window.resavaLoadCity()
 return loaded
}
function run(fn){
 if(canOpen)return fn()
 action=fn
 prepare()
}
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
 if(button.id==='full'){
   if(document.fullscreenElement)return document.exitFullscreen().catch(()=>{})
   return document.documentElement.requestFullscreen({navigationUI:'hide'}).catch(()=>$('installGame').click())
 }
 run(()=>button.click())
}
if(!document.fullscreenEnabled||matchMedia('(display-mode: fullscreen)').matches)$('full').hidden=true
$('home').hidden=$('toolbar').hidden=$('shade').hidden=false
$('loading').hidden=true
document.addEventListener('click',choose,true)
const deepLink=location.hash&&inviteFromURL()===null
bindInvites(lobby,()=>!failed&&!action&&!match&&(canOpen?canOpen():!deepLink))
if(deepLink)prepare()
