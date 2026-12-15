// Match the host's unambiguous alphabet. Never truncate a longer code to fit.
function normalize(value){
 const raw=String(value??'').trim()
 // A leading 1 is reserved for a room on the shared internet server.
 return /^[1A-HJ-NP-Z2-9][A-HJ-NP-Z2-9]{3}[ -]?[A-HJ-NP-Z2-9]{4}$/i.test(raw)?raw.replace(/[ -]/,'').toUpperCase():''
}

const pageURL=()=>globalThis.location?.href||'https://svilajnac-resava.vercel.app/'
const shared=params=>params.has('shareUrl')||params.has('shareText')
function gameURL(href){
 try{
   const base=new URL(pageURL()),url=new URL(href,base)
   if(url.username||url.password||url.origin!==base.origin)return null
   if(base.protocol==='file:')return url.protocol==='file:'&&url.pathname===base.pathname?url:null
   if((url.protocol==='https:'||url.protocol==='http:')&&(url.pathname==='/'||url.pathname==='/index.html'))return url
 }catch{}
 return null
}
// A new hash can override a stale query in the same running window. Invalid
// fragments must not silently fall back to a previous invitation.
function room(url){
 const fragment=new URLSearchParams(url.hash.slice(1))
 const values=(fragment.has('soba')?fragment:url.searchParams).getAll('soba')
 if(values.length!==1)return null
 return values[0]===''?'':normalize(values[0])||null
}

export function inviteCode(text){
 const raw=String(text??'').trim()
 if(!raw||raw.length>4096)return ''
 const direct=normalize(raw)
 if(direct)return direct
 if(/^(?:[?#]|soba=)/i.test(raw)){
   const url=gameURL(raw.startsWith('?')?raw:'?'+raw)
   return url&&!shared(url.searchParams)&&room(url)||''
 }
 // Some share sheets paste a sentence with the URL, others only the link.
 // Never interpret a URL for a different site as a code on this server.
 const links=raw.match(/https?:\/\/[^\s<>]+/gi)||[]
 if(links.length!==1)return ''
 const url=gameURL(links[0].replace(/[.,;!:)"'\]]+$/,''))
 return url&&!shared(url.searchParams)&&room(url)||''
}

// A shortcut requests an empty lobby (''). Everything unrelated or invalid
// returns null, even when an unrelated link contains a nested room URL.
export function inviteFromURL(href=pageURL()){
 const url=gameURL(href)
 if(!url)return null
 const params=url.searchParams
 if(!shared(params))return room(url)
 if(params.has('soba')||new URLSearchParams(url.hash.slice(1)).has('soba'))return null
 if(params.getAll('shareUrl').length>1||params.getAll('shareText').length>1)return null
 const link=params.get('shareUrl')?.trim(),text=params.get('shareText')?.trim()
 const fromText=inviteCode(text)||normalize(text?.match(/^(?:kod sobe|soba)\s*[:#-]?\s+(.+)$/i)?.[1])
 if(!link)return fromText||null
 if(!/^https?:\/\//i.test(link))return null
 const fromLink=gameURL(link),code=fromLink&&!shared(fromLink.searchParams)&&room(fromLink)
 if(!code||fromText&&fromText!==code||text&&!fromText&&/https?:\/\//i.test(text))return null
 return code
}

export function inviteURL(code){
 const url=new URL('/',location.href)
 url.searchParams.set('soba',code)
 url.hash='soba='+code
 return url.href
}

export function bindInvites(lobby,canOpen){
 let page='',last=null,disposed=false
 function accept(href,launch=false){
   if(disposed||!href)return
   const code=inviteFromURL(href)
   if(code===null){if(!launch)last=null;return}
   if(!canOpen()||code===last&&(!launch||lobby.active))return
   last=code
   lobby.open(code)
 }
 function navigate(){
   if(page===location.href)return
   const original=location.href,url=gameURL(original)
   if(url&&shared(url.searchParams)){
     // Do not leave a shared chat message in the address bar or history.
     url.searchParams.delete('shareText')
     url.searchParams.delete('shareUrl')
     try{history.replaceState(history.state,'',url.href)}catch{}
   }
   page=location.href
   accept(original)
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
