const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const {test}=require('node:test')
const {transformSync}=require('esbuild')
const manifest=JSON.parse(readFileSync(require.resolve('./manifest.webmanifest'),'utf8'))
const code=transformSync(readFileSync(require.resolve('./src/arenaInvite.js'),'utf8'),{format:'cjs'}).code
const origin='https://svilajnac-resava.vercel.app'
const link=origin+'/?soba=1ABC2345#soba=1ABC2345'
const shared=fields=>origin+manifest.share_target.action+'?'+new URLSearchParams(fields)
function shell(href=origin+'/'){
  const location={href},win=new EventTarget(),mod={exports:{}}
  const history={state:{tab:42},replaceState(state,title,url){
    assert.equal(state,this.state)
    location.href=url
  }}
  win.location=location
  let launch
  win.launchQueue={setConsumer:fn=>{launch=fn}}
  new Function('module','exports','globalThis','location','window','history',code)(mod,mod.exports,win,location,win,history)
  return {...mod.exports,location,win,launch:url=>launch({targetURL:url})}
}

test('manifest shortcut and native text / URL sharing open the matching lobby',()=>{
  const app=shell()
  assert.equal(manifest.launch_handler.client_mode[0],'focus-existing')
  assert.equal(manifest.share_target.method,'GET')
  assert.equal(app.inviteFromURL(manifest.shortcuts[0].url),'')
  const {url,text}=manifest.share_target.params
  for(const fields of [
    {[url]:link},
    {[text]:'Svilajnac · '+link+'.'},
    {[text]:'1abc-2345'},
    {[text]:'Kod sobe: 1ABC 2345'},
    {[text]:'Operacija Resava',[url]:link},
    {[text]:link,[url]:link}
  ])assert.equal(app.inviteFromURL(shared(fields)),'1ABC2345')
  assert.equal(app.inviteFromURL(origin+'/?soba=1ABC2345#soba=YUPFFDST'),'YUPFFDST')
  assert.equal(app.inviteURL('1ABC2345'),link)
  const lan=shell('http://192.168.1.30:4173/')
  assert.equal(lan.inviteCode('http://192.168.1.30:4173/?soba=YUPFFDST'),'YUPFFDST')
  assert.equal(lan.inviteCode(link),'')
})

test('reject unrelated URLs, ambiguous or foreign shares and malformed invites',()=>{
  const app=shell(link)
  const fake='https://bad.example/?soba=1ABC2345'
  for(const href of [fake,origin+'/api?soba=ABCD2345','https://x@svilajnac-resava.vercel.app/#soba=YUPFFDST',
      origin+'/?soba=ABCD2345&soba=1ABC2345',origin+'/?soba=1ABC2345#soba=bad',origin+'/#lokal=kafe',
      shared({shareUrl:fake}),shared({shareText:'Pridruži se '+fake}),
      shared({shareUrl:link,shareText:'YUPFFDST'}),shared({shareUrl:link,shareText:fake}),
      shared({shareText:'hello',soba:'1ABC2345'}),shared({shareText:'#nevezano'}),
      shared({shareUrl:shared({shareUrl:link})}),shared({shareUrl:link})+'&shareUrl='+encodeURIComponent(link)
  ])assert.equal(app.inviteFromURL(href),null,href)
  for(const raw of [fake,'Igraj '+fake,'#nevezano','?soba=%zz',fake+' '+link,'#soba=YUPFFDSTZ'])assert.equal(app.inviteCode(raw),'')
})

test('cold launch, reused window, playing guard, history cleanup and disposal',()=>{
  const href=shared({shareText:'Poruka iz razgovora '+link,tema:'zalazak'})+'#lokal=kafe'
  const app=shell(href),calls=[]
  let home=true
  const lobby={active:false,open(code){calls.push(code);this.active=true}}
  const dispose=app.bindInvites(lobby,()=>home)
  assert.deepEqual(calls,['1ABC2345'])
  assert.equal(app.location.href,origin+'/?tema=zalazak#lokal=kafe')
  app.win.dispatchEvent(new Event('pageshow'))
  app.launch(href)
  assert.equal(calls.length,1)
  lobby.active=false
  app.launch(link)
  assert.equal(calls.length,2)
  home=false
  app.launch(origin+'/#soba=YUPFFDST')
  assert.equal(calls.length,2)
  home=true
  app.location.href=origin+'/?soba=1ABC2345#soba=YUPFFDST'
  app.win.dispatchEvent(new Event('hashchange'))
  app.win.dispatchEvent(new Event('popstate'))
  assert.deepEqual(calls,['1ABC2345','1ABC2345','YUPFFDST'])
  dispose()
  app.launch(link)
  app.location.href=link
  app.win.dispatchEvent(new Event('popstate'))
  assert.equal(calls.length,3)
})
