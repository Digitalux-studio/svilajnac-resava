import {arenaNet} from './arenaNet.js'
import {arenaSocket} from './arenaSocket.js'
import {inviteCode,inviteURL} from './arenaInvite.js'
import qrcode from 'qrcode-generator'

const validName=name=>typeof name==='string'&&name.length<=18&&/^[\p{L}\p{N}][\p{L}\p{M}\p{N} ._-]*$/u.test(name)
const validTeam=team=>team===0||team===1
const validRoster=(roster,id,dedicated)=>{
 if(!Array.isArray(roster)||!roster.length||roster.length>30||!dedicated&&id===0)return false
 const ids=new Set(),counts=[0,0]
 for(const p of roster){
   if(!p||!Number.isInteger(p.id)||p.id<0||p.id>29||ids.has(p.id)||
     !validName(p.name)||!validTeam(p.team)||++counts[p.team]>15)return false
   ids.add(p.id)
 }
 return (dedicated||ids.has(0))&&ids.has(id)
}

export function arenaLobby({solo,begin,receive,leavePlayer,fail,notice,prepare}){
 const mini=document.body.dataset.mini==='1'
 const hasServer=!mini&&location.origin==='https://svilajnac-resava.vercel.app'
 let online=hasServer,dedicated=mini||online
 const dialog=document.createElement('dialog')
 dialog.id='arenaLobby'
 dialog.setAttribute('aria-labelledby','arenaTitle')
 dialog.innerHTML=`
 <style>
 #arenaLobby{width:min(704px,96vw);max-width:none;max-height:94vh;max-height:94dvh;overflow:auto;overscroll-behavior:contain;touch-action:pan-y;box-sizing:border-box;padding:clamp(14px,3vw,26px);background:linear-gradient(120deg,#1b3041,#101b27 70%);border:1px solid #465467;border-top:3px solid var(--gold,#ffc04b);color:#fffaf1;box-shadow:0 22px 70px #03080caa;font:600 16px/1.3 Barlow,Arial,sans-serif;text-align:left}
 #arenaLobby::backdrop{background:#060e1ac9}
 #arenaLobby [hidden]{display:none!important}
 #arenaLobby *{box-sizing:border-box}
 #arenaLobby .arRow,#arenaLobby .arGrid{display:grid;gap:10px;grid-template-columns:repeat(2,minmax(0,1fr));align-items:center}
 #arenaLobby .arGrid{gap:24px;align-items:stretch}
 #arenaLobby .arStack{display:flex;flex-direction:column;gap:10px;min-width:0}
 #arenaLobby .arTop{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:16px}
 #arenaLobby .arTag{font:700 12px/1.25 var(--mono,monospace);color:var(--gold,#ffc04b);letter-spacing:.1em;text-transform:uppercase}
 #arenaLobby #arenaTitle{font:900 clamp(26px,5vw,38px)/1 var(--cond,Impact,sans-serif);margin:5px 0 0;text-transform:uppercase}
 #arenaLobby input,#arenaLobby button{width:100%;min-width:0;min-height:43px;touch-action:manipulation;font:700 16px/1.1 Barlow,Arial,sans-serif;letter-spacing:normal;text-transform:none;box-shadow:none;border:1px solid #526475;border-radius:5px;padding:8px;background:#223446;color:inherit}
 #arenaLobby input{background:#0a141e;user-select:text;-webkit-user-select:text;-webkit-touch-callout:default}
 #arenaLobby button:enabled:hover{filter:brightness(1.18)}
 #arenaLobby :focus-visible{outline:2px solid #ffda8e;outline-offset:2px}
 #arenaLobby button:disabled{opacity:.52;cursor:default}
 #arenaLobby #arenaClose{width:43px;flex:none;font-size:25px}
 #arenaLobby .arGold{background:var(--gold,#ffc04b);color:#14202b;border-color:transparent;text-transform:uppercase;letter-spacing:.04em}
 #arenaLobby .arMode button[aria-pressed=true]{color:#ffcf77;background:#443929;border-color:#ffc04b}
 #arenaLobby #arenaTransport button[aria-pressed=true]{color:#bcefff;background:#113950;border-color:#6cd4ff}
 #arenaLobby .arMode small{display:block;font-size:13px;font-weight:500}
 #arenaLobby .arFine{font-size:14px;color:#bccbda}
 #arenaLobby #arenaCode,#arenaLobby #arenaRoomCode{font:700 18px/1 var(--mono,monospace);text-transform:uppercase;letter-spacing:.08em;text-align:center}
 #arenaLobby #arenaRoomCode{font-size:clamp(19px,4vw,26px);user-select:all;-webkit-user-select:all;color:#ffcf77}
 #arenaLobby #arenaStatus{position:sticky;top:0;z-index:1;margin-bottom:10px;padding:8px 10px;border-left:3px solid currentColor;background:#101e2b;font-size:14px;color:#ffda8e;overflow-wrap:anywhere}
 #arenaLobby #arenaStatus:empty{display:none}
 #arenaLobby #arenaStatus.arError{color:#ffbbaa;background:#381f25}
 #arenaLobby .arJoin{order:2}
 #arenaLobby .arInvited .arJoin{order:0}
 #arenaLobby .arInvited .arMode{margin-top:6px}
 #arenaLobby #arenaSolo{margin-top:auto}
 #arenaLobby #arenaPolice{color:#87e3ff;background:#103149;border-color:#477e9d}
 #arenaLobby #arenaGuerrilla{color:#ffac74;background:#402c29;border-color:#b86a3e}
 #arenaLobby .arTeams button[aria-pressed=true]{box-shadow:inset 0 0 0 2px currentColor}
 #arenaLobby .arTeams button:disabled{opacity:.88}
 #arenaLobby .arList{max-height:clamp(88px,29dvh,360px);overflow:auto;touch-action:pan-y;font-size:15px}
 #arenaLobby .arList div{padding:4px;overflow-wrap:anywhere;border-bottom:1px solid #fff1}
 #arenaLobby .arMe{color:#ffcf77}
 #arenaLobby #arenaQR{align-self:center;width:min(199px,55vw,38dvh);height:auto;background:white;border-radius:6px;image-rendering:pixelated}
 #arenaLobby .arShare{gap:6px}
 #arenaLobby .arShare button{padding-inline:3px;font-size:14px}
 #arenaLobby #arenaLeave{border-color:#a35f56;background:#3c2729;color:#ffc6b8}
 #arenaLobby #arenaFallback{margin-bottom:8px;font-size:14px}
 #arenaLobby #arenaMode{color:#e4e9f1}
 #arenaLobby .arTeams{gap:8px}
 #arenaLobby .arTeams button{padding:5px;font-size:14px}
 #arenaLobby #arenaTips{margin-top:auto}
 @media(max-width:570px){
   #arenaLobby .arGrid{grid-template-columns:1fr;gap:13px}
   #arenaLobby .arIntro{order:2;font-size:14px}
   #arenaLobby .arTeams{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
   #arenaLobby .arTeams button{font-size:14px;padding:5px}
   #arenaLobby .arList{font-size:13px}
 }
 @media(max-height:485px){
   #arenaLobby{padding:10px 15px;font-size:14px;max-height:98dvh}
   #arenaLobby .arStack{gap:6px}
   #arenaLobby .arTop{margin-bottom:7px}
   #arenaLobby #arenaTitle{font-size:25px;margin-top:2px}
   #arenaLobby input,#arenaLobby button{min-height:37px;padding:4px}
   #arenaLobby .arFine,#arenaLobby #arenaStatus{font-size:13px}
   #arenaLobby #arenaStatus{padding:5px 8px;margin-bottom:6px;font-size:13px}
   #arenaLobby .arList{max-height:19dvh}
 }
 </style>
 <div class="arTop">
  <div><div class="arTag" id="arenaChannel"></div><div id="arenaTitle">Multiplayer</div></div>
  <button id="arenaClose" aria-label="Izađi iz sobe i zatvori" autofocus>×</button>
 </div>
 <div id="arenaStatus" role="status" aria-live="polite"></div>
 <button id="arenaFallback" hidden>Otvori P2P sobu na uređaju · Igrači mogu videti IP adrese</button>
 <div id="arenaSetup" class="arGrid">
  <div class="arStack arIntro">
   <div class="arRow" id="arenaTransport" aria-label="Vrsta veze" hidden>
    <button id="arenaOnline">Internet</button>
    <button id="arenaDirect">Moj uređaj</button>
   </div>
   <div class="arFine" id="arenaRoute"></div>
   <div class="arFine">Osvoji sve zone ili vodi na isteku. Povratak za 20 s. Zgrade, spomenici i vozila trpe štetu u celom gradu. U svojoj zoni izaberi opremu, uključujući bacač Orion.</div>
   <button id="arenaSolo">Igraj sam</button>
  </div>
  <div class="arStack" id="arenaEntry">
   <label for="arenaName" class="arTag">Nadimak</label>
   <input id="arenaName" maxlength="18" autocomplete="off" spellcheck="false" placeholder="Tvoj nadimak">
   <div class="arRow arJoin">
    <input id="arenaCode" maxlength="2048" autocomplete="off" autocorrect="off" autocapitalize="characters" spellcheck="false" aria-label="Kod ili link sobe" placeholder="Kod ili link">
    <button id="arenaJoin">Uđi u sobu</button>
   </div>
   <div class="arRow arMode">
    <button id="arenaShort" aria-pressed="true">15 min<small>6 zona</small></button>
    <button id="arenaLong" aria-pressed="false">30 min<small>12 zona</small></button>
   </div>
   <button id="arenaHost" class="arGold">Napravi sobu</button>
  </div>
 </div>
 <div id="arenaRoom" class="arGrid" hidden>
  <div class="arStack">
   <div id="arenaRoomCode"></div>
   <img id="arenaQR" hidden alt="Skeniraj za ulazak u ovu sobu">
   <div class="arRow arShare"><button id="arenaCopy">Kopiraj link</button><button id="arenaShare">Podeli poziv</button><button id="arenaScan" aria-controls="arenaQR" aria-expanded="false">QR kod</button></div>
   <input id="arenaLink" aria-label="Link sobe" readonly hidden>
  </div>
  <div class="arStack">
   <div id="arenaMode" class="arFine"></div>
   <div class="arGrid arTeams">
    <div class="arStack"><button id="arenaPolice"></button><div class="arList" id="arenaBlue"></div></div>
    <div class="arStack"><button id="arenaGuerrilla"></button><div class="arList" id="arenaOrange"></div></div>
   </div>
   <div class="arFine" id="arenaTips"></div>
   <button class="arGold" id="arenaStart">Pokreni partiju</button>
   <button id="arenaLeave">Napusti sobu</button>
  </div>
 </div>`
 document.body.append(dialog)
 const $=suffix=>dialog.querySelector('#arena'+suffix)
 $('Share').hidden=typeof navigator.share!=='function'
 if(!$('Share').hidden)$('Share').parentElement.style.gridTemplateColumns='1fr 1fr .7fr'
 if(matchMedia('(pointer:coarse)').matches)$('Direct').textContent='Moj telefon'
 $('Transport').hidden=!hasServer
 function route(value){
   $('Fallback').hidden=true
   online=hasServer&&value
   dedicated=mini||online
   $('Online').setAttribute('aria-pressed',String(online))
   $('Direct').setAttribute('aria-pressed',String(!online))
   $('Channel').textContent=(mini?'Mini-server':online?'Javni server · Frankfurt':'Direktna veza · P2P')+' · 15 na 15'
   $('Route').textContent=mini?'Server na adresi '+location.host+' vodi partiju. Svi igrači otvaraju istu adresu.':
     online?'Za prijatelje na bilo kojoj mreži. Server vodi meč i kada domaćin izađe.':
     'Domaćin vodi partiju i ostaje u igri. Neke mreže blokiraju P2P. Igrači mogu videti IP adrese.'
   $('Tips').textContent=mini?'Skenirajte QR kod ili otvorite '+location.host+' i unesite kod. Ostavite računar sa serverom uključen.':
     online?'Podeli poziv ili pokaži QR kod. Vrati se u igru u roku od 25 s ako se veza prekine.':
     'Posle slanja poziva vrati se u igru. Na oba telefona igra treba da ostane u prvom planu.'
 }
 function choose(value){
   if(phase!=='idle')return
   route(value)
   if($('Code').value){$('Code').value='';invited(false)}
   status('')
 }
 $('Online').onclick=()=>choose(true)
 $('Direct').onclick=()=>choose(false)
 function status(text,error=false){
   $('Status').textContent=text
   $('Status').classList.toggle('arError',error)
   if(error)dialog.scrollTop=0
 }
 function invited(value){
   $('Entry').classList.toggle('arInvited',value)
   $('Host').classList.toggle('arGold',!value)
   $('Join').classList.toggle('arGold',value)
 }
 const pending=new Map()
 let net=null,fallbackTimer,starting=false
 let lastState=null,citySnapshot=null
 let phase='idle',host=false,code='',id=null,players=[],long=false,name=''
 const count=team=>players.filter(p=>p.team===team).length
 function selectMode(value){
   long=value
   $('Short').setAttribute('aria-pressed',String(!long))
   $('Long').setAttribute('aria-pressed',String(long))
 }
 function busy(value){
   for(const key of ['Name','Code','Short','Long','Host','Join','Direct','Online'])$(key).disabled=value
 }
 function clearPending(key){
   clearTimeout(pending.get(key))
   pending.delete(key)
 }
 function reset(){
   clearTimeout(fallbackTimer)
   $('Fallback').hidden=true
   $('Title').textContent='Multiplayer'
   starting=$('Start').disabled=false
   $('Start').textContent='Pokreni partiju'
   phase='idle'
   lastState=citySnapshot=null
   net?.close()
   net=null
   for(const key of pending.keys())clearPending(key)
   players=[];id=null;code='';host=false
   busy(false)
   $('Room').hidden=true
   $('Setup').hidden=false
   $('Link').hidden=true
   $('Link').value=''
   setQR(false)
   selectMode(long)
   status('')
 }
 function leave(){
   reset()
   if(dialog.open)dialog.close()
 }
 function problem(text){
   if(phase==='game'){leave();fail(text);return}
   // An older public server can refuse a new build before the 12-second
   // timer. Offer the host the same explicit choice. Never change a guest's
   // invitation or start a direct connection without a tap.
   const alternative=phase==='connecting'&&host&&online
   reset()
   if(alternative)$('Fallback').hidden=false
   status(text,true)
 }
 function open(prefill='',error=''){
   if(phase!=='idle')return
   const next=inviteCode(prefill)
   if(dialog.open&&(!next||next===inviteCode($('Code').value)))return
   if(!dialog.open)reset()
   $('Code').value=next
   route(next?next.startsWith('1'):hasServer)
   invited(!!next)
   try{
     const saved=localStorage.getItem('resava.nickname')
     if(!$('Name').value&&validName(saved))$('Name').value=saved
   }catch{}
   if(!$('Name').value)$('Name').value='Igrač '+(100+Math.floor(Math.random()*900))
   if(!dialog.open)dialog.showModal()
   if(next)status('Poziv za sobu '+next+'. Izaberi „Uđi u sobu“.')
   if(error)status(error,true)
   dialog.scrollTop=0
 }
 function connect(asHost){
   if(phase!=='idle')return
   name=$('Name').value.trim().normalize('NFC')
   code=inviteCode($('Code').value)
   if(!validName(name)){
     $('Name').focus()
     return status('Nadimak počinje slovom ili brojem. Do 18 znakova, uz razmak, tačku, _ ili -.',true)
   }
   if(!asHost&&!code){
     $('Code').focus()
     return status('Nalepi link ili unesi osam znakova koda sobe.',true)
   }
   if(!asHost){
     if(code.startsWith('1')&&!hasServer)return status('Javnu sobu otvori na svilajnac-resava.vercel.app preko originalne pozivnice.',true)
     route(code.startsWith('1'))
     $('Code').value=code
     invited(true)
   }
   try{localStorage.setItem('resava.nickname',name)}catch{}
   net=dedicated?arenaSocket({event,online}):arenaNet({event})
   phase='connecting';host=asHost
   $('Fallback').hidden=true
   if(host&&online)fallbackTimer=setTimeout(()=>{
     if(phase==='connecting')$('Fallback').hidden=false
   },12000)
   busy(true)
   status(online?'Povezujem se sa javnim serverom…':host?'Otvaram sobu…':mini?'Povezujem se sa mini-serverom…':'Povezujem se sa domaćinom… Neka igra ostane otvorena na oba telefona.')
   dialog.scrollTop=0
   if(dedicated)return net.begin(asHost?{t:'host',name,long}:{t:'join',name,code})
   if(host)net.host()
   else net.join(code)
 }
 function render(){
   if($('Room').hidden){
     clearTimeout(fallbackTimer)
     $('Fallback').hidden=true
     dialog.scrollTop=0
     setQR(host)
     $('Leave').textContent=host?'Zatvori sobu':'Napusti sobu'
     if(!host)prepare?.()
   }
   $('Title').textContent='Soba · '+players.length+' / 30'
   $('Setup').hidden=true
   $('Room').hidden=false
   $('RoomCode').textContent=code
   const full=players.length===30
   $('Mode').textContent=(long?'30 min · 12 zona':'15 min · 6 zona')+' · Povratak za 20 s · '+(full?'Soba je puna':'Izaberi tim')
   for(const team of [0,1]){
     const list=$(team?'Orange':'Blue'),button=$(team?'Guerrilla':'Police')
     button.textContent=(team?'◆ Gerila':'● Policija')+'  '+count(team)+'/15'
     button.disabled=count(team)>=15
     button.setAttribute('aria-pressed',String(players.some(p=>p.id===id&&p.team===team)))
     list.replaceChildren(...players.filter(p=>p.team===team).map(p=>{
       const row=document.createElement('div')
       row.className=id===p.id?'arMe':''
       row.textContent=p.name+(p.id===0?' · domaćin':'')+(p.id===id?' (ti)':'')
       return row
     }))
     if(count(team)<15){
       const bots=document.createElement('div')
       bots.className='arFine'
       bots.textContent='Botovi pri startu +'+(15-count(team))
       list.append(bots)
     }
   }
   $('Start').hidden=!host
   roomStatus()
 }
 function roomStatus(){
   if(starting)return
   status(host?(players.length===30?'Oba tima su puna. Pokreni partiju.':'Pozovi prijatelje ili kreni odmah sa botovima.'):'Čekamo domaćina da pokrene partiju.')
 }
 function packet(t,to){return {t,id:to,players,long,code}}
 function sync(){
   render()
   for(const p of players)if(p.id)net.send(p.id,packet('room',p.id))
 }
 function changeTeam(who,team){
   const player=players.find(p=>p.id===who)
   if(phase!=='room'||!player||!validTeam(team)||player.team===team||count(team)>=15)return
   if(dedicated||!host)return net.send(0,{t:'team',team})
   player.team=team
   sync()
 }
 function launch(){
   if(phase!=='room')return
   phase='game'
   dialog.close()
   if(!dedicated&&host)for(const p of players)if(p.id)net.send(p.id,packet('start',p.id))
   begin({id,players:players.map(p=>({...p})),long,code,dedicated})
 }
 function onGuest(from,msg){
   if(phase==='game'){
     if(msg.t==='move'&&players.some(p=>p.id===from))receive(from,msg)
     return
   }
   if(phase!=='room')return
   if(msg.t==='team')return changeTeam(from,msg.team)
   if(msg.t!=='hello'||!pending.has(from))return
   if(!validName(msg.name)||players.length>=30)return net.drop(from)
   clearPending(from)
   players.push({id:from,name:msg.name,team:count(0)<=count(1)?0:1})
   sync()
 }
 function onHost(msg){
   if(phase==='game'){
     // Both transports repeat start before sending a returning seat its city.
     if(msg.t==='start'||msg.t==='snap'||msg.t==='over')receive(0,msg)
     return
   }
   if(msg.t==='closed')return problem('Partija je već počela. Sačekaj sledeću sobu.')
   if(msg.t!=='room'&&!(msg.t==='start'&&phase==='room'))return
   if(dedicated&&host&&id===null&&msg.id===0)code=inviteCode(msg.code)
   if(!code||msg.code!==code||typeof msg.long!=='boolean'||(id!==null&&msg.id!==id)||
     (msg.id===0)!==host||!validRoster(msg.players,msg.id,dedicated)){
     return problem('Podaci sobe nisu ispravni. Osvežite igru na oba uređaja i proverite da imate istu verziju igre.')
   }
   clearPending(0)
   id=msg.id;long=msg.long;phase='room'
   players=msg.players.map(({id,name,team})=>({id,name,team}))
   if(msg.t==='start')launch()
   else render()
 }
 function event(type,from,msg){
   if(phase==='idle')return
   if(type==='error')return problem(msg)
   if(type==='warn')return phase==='game'?notice(msg):status(msg)
   if(type==='resumed'){
     if(host){
       if(players.some(p=>p.id===from)){
         net.send(from,packet('room',from))
         if(phase==='game')net.send(from,packet('start',from))
         // An authenticated guest may have missed several city deltas.
         // Restore just this guest without changing the shared sequence.
         if(lastState)net.send(from,citySnapshot?{...lastState,props:citySnapshot()}:lastState)
       }
       return
     }
     if(phase==='connecting')net.send(0,{t:'hello',name})
     return phase==='game'?notice('Ponovo si povezan sa domaćinom.'):roomStatus()
   }
   if(type==='restored'){
     if(phase==='room')return roomStatus()
     return phase==='game'?notice(msg):status(msg)
   }
   if(type==='ready'&&host&&phase==='connecting'){
     code=msg;id=0;players=[{id,name,team:0}];phase='room'
     render()
   }else if(type==='connect'){
     clearPending(from)
     if(host){
       if(phase==='game')net.send(from,{t:'closed'})
       pending.set(from,setTimeout(()=>net.drop(from),phase==='game'?400:22000))
     }else{
       pending.set(0,setTimeout(()=>problem('Domaćin ne odgovara. Otvorite igru na oba telefona pa ponovo izaberi „Uđi u sobu“.'),22000))
       net.send(0,{t:'hello',name})
     }
   }else if(type==='leave'){
     clearPending(from)
     if(!host)return problem(phase==='connecting'?
       'Domaćin nije potvrdio vezu. Osvežite igru na oba uređaja i proverite da imate istu verziju.':
       'Prekinuta je veza sa domaćinom.')
     if(!players.some(p=>p.id===from))return
     players=players.filter(p=>p.id!==from)
     if(phase==='game')leavePlayer(from)
     else sync()
   }else if(type==='data'){
     if(host&&!dedicated)onGuest(from,msg)
     else if(from===0)onHost(msg)
   }
 }
 function setQR(show){
   if(show){
     const qr=qrcode(0,'M')
     qr.addData(inviteURL(code));qr.make()
     $('QR').src=qr.createDataURL(5)
   }else $('QR').removeAttribute('src')
   $('QR').hidden=!show
   $('Scan').setAttribute('aria-expanded',String(show))
   $('Scan').textContent=show?'Sakrij QR':'QR kod'
 }
 $('Scan').onclick=()=>setQR($('QR').hidden)
 $('Share').onclick=async()=>{
   const original=code
   try{await navigator.share({title:'Svilajnac · Multiplayer',url:inviteURL(code)})}
   catch(e){if(e.name!=='AbortError'&&code===original&&phase==='room')$('Copy').click()}
 }
 $('Copy').onclick=async()=>{
   const original=code
   const link=inviteURL(code)
   try{
     await navigator.clipboard.writeText(link)
     if(phase==='room'&&code===original)status('Link je kopiran. Pošalji ga i odmah se vrati u igru.')
   }catch{
     if(phase!=='room'||code!==original)return
     $('Link').hidden=false
     $('Link').value=link
     selectLink()
     status('Kopiraj označeni link ili pošalji kod '+code+'.')
   }
 }
 function selectLink(){
   const input=$('Link')
   input.focus()
   input.select()
   input.setSelectionRange(0,input.value.length)
 }
 $('Link').onclick=selectLink
 $('Code').onpaste=e=>{
   const raw=e.clipboardData?.getData('text/plain')||''
   const pasted=inviteCode(raw)
   if(!pasted)return
   e.preventDefault()
   const target=raw.match(/https?:\/\/[^\s/?#]+/i)
   if(target&&target[0].toLowerCase()!==location.origin.toLowerCase()){
     $('Code').value=''
     invited(false)
     return status('Poziv je sa drugog servera. Otvori originalni link iz poruke.',true)
   }
   $('Code').value=pasted
   route(pasted.startsWith('1'))
   invited(true)
   status('Kod je unet. Izaberi „Uđi u sobu“.')
 }
 $('Code').oninput=()=>{
   const input=$('Code'),parsed=inviteCode(input.value)
   if(parsed){input.value=parsed;route(parsed.startsWith('1'))}
   invited(!!parsed)
   status('')
 }
 $('Short').onclick=()=>selectMode(false)
 $('Long').onclick=()=>selectMode(true)
 $('Host').onclick=()=>connect(true)
 $('Join').onclick=()=>connect(false)
 $('Police').onclick=()=>changeTeam(id,0)
 $('Guerrilla').onclick=()=>changeTeam(id,1)
 $('Fallback').onclick=()=>{
   if(!online||$('Fallback').hidden||!(phase==='idle'||phase==='connecting'&&host))return
   reset();choose(false);connect(true)
 }
 $('Start').onclick=async()=>{
   if(!host||phase!=='room'||starting)return
   const owner=net
   starting=$('Start').disabled=true
   $('Start').textContent='Učitavam grad…'
   status('Pripremam igru. Meč počinje kada se grad učita.')
   if(prepare)await prepare()
   if(owner!==net||phase!=='room')return
   if(!dedicated)return launch()
   $('Start').textContent='Pokrećem…'
   if(!net.send(0,{t:'start'})){
     starting=$('Start').disabled=false
     $('Start').textContent='Pokreni partiju'
     status('Sačekaj da se veza obnovi i pokreni ponovo.',true)
   }
 }
 $('Leave').onclick=leave
 $('Close').onclick=leave
 $('Solo').onclick=()=>{leave();solo()}
 dialog.oncancel=e=>{e.preventDefault();leave()}
 window.addEventListener('keydown',e=>{
   if(!dialog.open)return
   e.stopImmediatePropagation()
   if(e.key==='Escape'){e.preventDefault();leave()}
   else if(e.key==='Enter'&&!e.isComposing&&(e.target===$('Name')||e.target===$('Code'))){
     e.preventDefault();connect(e.target===$('Name')&&!$('Code').value.trim())
   }
 },true)
 return {open,leave,get active(){return dialog.open},
   send:(to,msg)=>phase==='game'&&(dedicated||players.some(p=>p.id===to))&&net.send(to,msg),
   broadcast(msg,snapshot){
     if(!host||phase!=='game')return
     if(msg.t==='snap'||msg.t==='over'){
       lastState=msg
       citySnapshot=msg.t==='snap'?snapshot:null
     }
     if(!pending.size)return net.broadcast(msg)
     for(const p of players)if(p.id)net.send(p.id,msg)
   }
 }
}
