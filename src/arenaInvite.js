// Match the host's unambiguous alphabet. Never truncate a longer code to fit.
function normalize(value){
 const raw=String(value??'').trim()
 // A leading 1 is reserved for a room on the shared internet server.
 return /^[1A-HJ-NP-Z2-9][A-HJ-NP-Z2-9]{3}[ -]?[A-HJ-NP-Z2-9]{4}$/i.test(raw)?raw.replace(/[ -]/,'').toUpperCase():''
}

export function inviteCode(text){
 const raw=String(text??'').trim()
 const direct=normalize(raw)
 if(direct)return direct
 // Pasted chat messages may include prose around the link. A newer hash can
 // override the existing query when navigating inside a running game.
 const links=raw.match(/(?:^|[?#&])soba=[^?#&\s<>]*/gi)||[]
 for(const part of links.reverse()){
   const value=part.slice(part.indexOf('=')+1).replace(/[.,;!:)"'\]]+$/,'')
   try{
     const code=normalize(decodeURIComponent(value))
     if(code)return code
   }catch{}
 }
 return ''
}

export function inviteURL(code){
 const url=new URL('/',location.href)
 url.searchParams.set('soba',code)
 url.hash='soba='+code
 return url.href
}

export function bindInvites(lobby,canOpen){
 let page='',last='',disposed=false
 function accept(href,launch=false){
   if(disposed||!href)return
   let url
   try{url=new URL(href,location.href)}catch{return}
   if(url.origin!==location.origin)return
   const code=inviteCode(url.hash)||inviteCode(url.search)
   if(!code){
     last=''
     if(canOpen()&&(url.searchParams.has('soba')||new URLSearchParams(url.hash.slice(1)).has('soba')))lobby.open()
     return
   }
   if(!canOpen()||code===last&&(!launch||lobby.active))return
   last=code
   lobby.open(code)
 }
 function navigate(){
   if(page===location.href)return
   page=location.href
   accept(page)
 }
 const events=['hashchange','popstate','pageshow']
 for(const event of events)window.addEventListener(event,navigate)
 navigate()
 // Optional PWA launch delivery when the OS reuses the current window.
 window.launchQueue?.setConsumer?.(({targetURL})=>accept(targetURL,true))
 return ()=>{
   disposed=true
   for(const event of events)window.removeEventListener(event,navigate)
 }
}
