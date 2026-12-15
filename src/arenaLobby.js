import {arenaNet} from './arenaNet.js'

const validName=name=>typeof name==='string'&&name.length<=18&&/^[\p{L}\p{N}][\p{L}\p{M}\p{N} ._-]*$/u.test(name)
const validTeam=team=>team===0||team===1
const validRoster=(roster,id)=>{
 if(!Array.isArray(roster)||!roster.length||roster.length>30||id===0)return false
 const ids=new Set(),counts=[0,0]
 for(const p of roster){
   if(!p||!Number.isInteger(p.id)||p.id<0||p.id>29||ids.has(p.id)||
     !validName(p.name)||!validTeam(p.team)||++counts[p.team]>15)return false
   ids.add(p.id)
 }
 return ids.has(0)&&ids.has(id)
}

export function arenaLobby({solo,begin,receive,leavePlayer,fail,notice}){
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
 #arenaLobby input{background:#0a141e;user-select:text}
 #arenaLobby button:enabled:hover{filter:brightness(1.18)}
 #arenaLobby :focus-visible{outline:2px solid #ffda8e;outline-offset:2px}
 #arenaLobby button:disabled{opacity:.52;cursor:default}
 #arenaLobby #arenaClose{width:43px;flex:none;font-size:25px}
 #arenaLobby .arGold{background:var(--gold,#ffc04b);color:#14202b;border-color:transparent;text-transform:uppercase;letter-spacing:.04em}
 #arenaLobby .arMode button[aria-pressed=true]{color:#ffcf77;background:#443929;border-color:#ffc04b}
 #arenaLobby .arMode small{display:block;font-size:13px;font-weight:500}
 #arenaLobby .arFine{font-size:14px;color:#bccbda}
 #arenaLobby #arenaCode,#arenaLobby #arenaRoomCode{font:700 18px/1 var(--mono,monospace);text-transform:uppercase;letter-spacing:.08em;text-align:center}
 #arenaLobby #arenaRoomCode{font-size:clamp(19px,4vw,26px);user-select:all;color:#ffcf77}
 #arenaLobby #arenaStatus{min-height:20px;margin-top:12px;font-size:14px;color:#ffda8e}
 #arenaLobby #arenaSolo{margin-top:auto}
 #arenaLobby #arenaPolice{color:#87e3ff;background:#103149;border-color:#477e9d}
 #arenaLobby #arenaGuerrilla{color:#ffac74;background:#402c29;border-color:#b86a3e}
 #arenaLobby .arTeams button[aria-pressed=true]{box-shadow:inset 0 0 0 2px currentColor}
 #arenaLobby .arTeams button:disabled{opacity:.88}
 #arenaLobby .arList{max-height:clamp(88px,29dvh,360px);overflow:auto;touch-action:pan-y;font-size:15px}
 #arenaLobby .arList div{padding:4px;overflow-wrap:anywhere;border-bottom:1px solid #fff1}
 #arenaLobby .arMe{color:#ffcf77}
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
   #arenaLobby #arenaStatus{margin-top:5px}
   #arenaLobby .arList{max-height:19dvh}
 }
 </style>
 <div class="arTop">
  <div><div class="arTag">Timski deathmatch · 15 na 15 + 10 dronova po timu</div><div id="arenaTitle">Minut do ponoći</div></div>
  <button id="arenaClose" aria-label="Izađi iz sobe i zatvori" autofocus>×</button>
 </div>
 <div id="arenaSetup" class="arGrid">
  <div class="arStack arIntro">
   <div>U virtuelnom Svilajncu svi satovi stali su na 23.59. Policija vraća gradski signal, a Gerila želi sopstveni radio.</div>
   <div class="arFine">Osvojite sve zone ili vodite na isteku. Kod izjednačenja odlučuju isključenja. Povratak u igru za 20 s. Botovi popunjavaju timove. M ili dodir radara menja cilj.</div>
   <div class="arFine">P2P za prijatelje. Domaćin ostaje u igri. Neke mreže blokiraju vezu. IP adrese mogu biti vidljive drugim igračima.</div>
   <button id="arenaSolo">Igraj sam</button>
  </div>
  <div class="arStack">
   <label for="arenaName" class="arTag">Nadimak</label>
   <input id="arenaName" maxlength="18" autocomplete="off" spellcheck="false" placeholder="Tvoj nadimak">
   <div class="arRow arMode">
    <button id="arenaShort" aria-pressed="true">15 min<small>6 zona</small></button>
    <button id="arenaLong" aria-pressed="false">30 min<small>12 zona</small></button>
   </div>
   <button id="arenaHost" class="arGold">Napravi sobu</button>
   <div class="arRow">
    <input id="arenaCode" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Kod sobe" placeholder="Kod sobe">
    <button id="arenaJoin">Uđi u sobu</button>
   </div>
  </div>
 </div>
 <div id="arenaRoom" class="arStack" hidden>
  <div class="arRow"><div id="arenaRoomCode"></div><button id="arenaCopy">Kopiraj link</button></div>
  <input id="arenaLink" aria-label="Link sobe" readonly hidden>
  <div id="arenaMode" class="arFine"></div>
  <div class="arGrid arTeams">
   <div class="arStack"><button id="arenaPolice"></button><div class="arList" id="arenaBlue"></div></div>
   <div class="arStack"><button id="arenaGuerrilla"></button><div class="arList" id="arenaOrange"></div></div>
  </div>
  <button class="arGold" id="arenaStart">Pokreni partiju</button>
 </div>
 <div id="arenaStatus" role="status" aria-live="polite"></div>`
 document.body.append(dialog)
 const $=suffix=>dialog.querySelector('#arena'+suffix)
 const status=text=>{$('Status').textContent=text}
 const net=arenaNet({event}),pending=new Map()
 let phase='idle',host=false,code='',id=null,players=[],long=false,name=''
 const count=team=>players.filter(p=>p.team===team).length
 function selectMode(value){
   long=value
   $('Short').setAttribute('aria-pressed',String(!long))
   $('Long').setAttribute('aria-pressed',String(long))
 }
 function busy(value){
   for(const key of ['Name','Code','Short','Long','Host','Join'])$(key).disabled=value
 }
 function clearPending(key){
   clearTimeout(pending.get(key))
   pending.delete(key)
 }
 function reset(){
   phase='idle'
   net.close()
   for(const key of pending.keys())clearPending(key)
   players=[];id=null;code='';host=false
   busy(false)
   $('Room').hidden=true
   $('Setup').hidden=false
   $('Link').hidden=true
   $('Link').value=''
   selectMode(long)
   status('')
 }
 function leave(){
   reset()
   if(dialog.open)dialog.close()
 }
 function problem(text){
   if(phase==='game'){leave();fail(text);return}
   reset()
   status(text)
 }
 function open(prefill=''){
   if(phase!=='idle'||dialog.open)return
   reset()
   $('Code').value=String(prefill).trim().toUpperCase().slice(0,8)
   if(!$('Name').value)$('Name').value='Igrač '+(100+Math.floor(Math.random()*900))
   dialog.showModal()
   dialog.scrollTop=0
 }
 function connect(asHost){
   if(phase!=='idle')return
   name=$('Name').value.trim().normalize('NFC')
   code=$('Code').value.trim().toUpperCase()
   if(!validName(name)){
     $('Name').focus()
     return status('Nadimak počinje slovom ili brojem. Do 18 znakova, uz razmak, tačku, _ ili -.')
   }
   if(!asHost&&!/^[A-HJ-NP-Z2-9]{8}$/.test(code)){
     $('Code').focus()
     return status('Unesi osam znakova koda sobe.')
   }
   phase='connecting';host=asHost
   busy(true)
   status(host?'Otvaram sobu…':'Povezujem se sa domaćinom…')
   if(host)net.host()
   else net.join(code)
 }
 function render(){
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
   status(host?(full?'Oba tima su puna. Pokreni partiju.':'Pozovi prijatelje ili kreni odmah sa botovima.'):'Čekamo domaćina da pokrene partiju.')
 }
 function packet(t,to){return {t,id:to,players,long,code}}
 function sync(){
   render()
   for(const p of players)if(p.id)net.send(p.id,packet('room',p.id))
 }
 function changeTeam(who,team){
   const player=players.find(p=>p.id===who)
   if(phase!=='room'||!player||!validTeam(team)||player.team===team||count(team)>=15)return
   if(!host)return net.send(0,{t:'team',team})
   player.team=team
   sync()
 }
 function launch(){
   if(phase!=='room')return
   phase='game'
   dialog.close()
   if(host)for(const p of players)if(p.id)net.send(p.id,packet('start',p.id))
   begin({id,players:players.map(p=>({...p})),long,code})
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
     if(msg.t==='snap'||msg.t==='over')receive(0,msg)
     return
   }
   if(msg.t==='closed')return problem('Partija je već počela. Sačekaj sledeću sobu.')
   if(msg.t!=='room'&&!(msg.t==='start'&&phase==='room'))return
   if(msg.code!==code||typeof msg.long!=='boolean'||(id!==null&&msg.id!==id)||!validRoster(msg.players,msg.id)){
     return problem('Podaci sobe nisu ispravni. Proveri verziju igre.')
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
   if(type==='ready'&&host&&phase==='connecting'){
     code=msg;id=0;players=[{id,name,team:0}];phase='room'
     render()
   }else if(type==='connect'){
     if(host){
       if(phase==='game')net.send(from,{t:'closed'})
       pending.set(from,setTimeout(()=>net.drop(from),phase==='game'?400:10000))
     }else{
       pending.set(0,setTimeout(()=>problem('Domaćin ne odgovara. Pokušaj ponovo.'),10000))
       net.send(0,{t:'hello',name})
     }
   }else if(type==='leave'){
     clearPending(from)
     if(!host)return problem('Prekinuta je veza sa domaćinom.')
     if(!players.some(p=>p.id===from))return
     players=players.filter(p=>p.id!==from)
     if(phase==='game')leavePlayer(from)
     else sync()
   }else if(type==='data'){
     if(host)onGuest(from,msg)
     else if(from===0)onHost(msg)
   }
 }
 $('Copy').onclick=async()=>{
   const original=code
   const link=location.origin+location.pathname+'#soba='+code
   try{
     await navigator.clipboard.writeText(link)
     if(code===original)status('Link sobe je kopiran. Pošalji ga prijateljima.')
   }catch{
     if(code!==original)return
     $('Link').hidden=false
     $('Link').value=link
     $('Link').select()
     status('Kopiraj označeni link i pošalji ga prijateljima.')
   }
 }
 $('Short').onclick=()=>selectMode(false)
 $('Long').onclick=()=>selectMode(true)
 $('Host').onclick=()=>connect(true)
 $('Join').onclick=()=>connect(false)
 $('Police').onclick=()=>changeTeam(id,0)
 $('Guerrilla').onclick=()=>changeTeam(id,1)
 $('Start').onclick=()=>{if(host)launch()}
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
   send:(to,msg)=>phase==='game'&&players.some(p=>p.id===to)&&net.send(to,msg),
   broadcast(msg){
     if(!host||phase!=='game')return
     if(!pending.size)return net.broadcast(msg)
     for(const p of players)if(p.id)net.send(p.id,msg)
   }
 }
}
