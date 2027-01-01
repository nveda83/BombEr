/* Spielstand mit Passwort: zwei Geräte, nachgestellte Server. Mit LIVE=1 laufen dieselben Schritte über die echten Server */
const {chromium,devices}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),{webcrypto}=require('crypto'),LIVE=!!process.env.LIVE;
(async()=>{let bad=0;const ok=(n,v,x='')=>{if(!v)bad++;console.log(v?'OK  ':'FAIL',n,v?'':x)};
const secp=await import('data:text/javascript;base64,'+fs.readFileSync('lib/noble-secp256k1.js').toString('base64')),un=s=>Uint8Array.from(Buffer.from(s,'hex'));
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0],f=u==='/spiel/'?'index.html':u==='/spiel/lib/noble-secp256k1.js'?'lib/noble-secp256k1.js':'';if(!f){r.statusCode=404;return r.end()}r.setHeader('content-type',f.endsWith('js')?'text/javascript':'text/html; charset=utf-8');r.end(fs.readFileSync(f))});await new Promise(r=>srv.listen(0,'127.0.0.1',r));
const url=`http://127.0.0.1:${srv.address().port}/spiel/`,b=await chromium.launch(),relays={},subs=new Set();let down=new Set(),seen=0,invalid=0;
const relay=ws=>{const u=ws.url(),db=relays[u]=relays[u]||new Map();if(down.has('*')||down.has(u)){ws.close();return}const me={u,ws};subs.add(me);ws.onClose(()=>subs.delete(me));ws.onMessage(async t=>{const m=JSON.parse(t);
 if(m[0]==='REQ'){me.p=m[2].authors[0];const e=db.get(me.p);if(e)ws.send(JSON.stringify(['EVENT','kb',e]));ws.send('["EOSE","kb"]')}
 if(m[0]==='EVENT'){const e=m[1],id=Buffer.from(await webcrypto.subtle.digest('SHA-256',Buffer.from(JSON.stringify([0,e.pubkey,e.created_at,e.kind,e.tags,e.content])))).toString('hex');seen++;if(id!==e.id||!await secp.schnorr.verifyAsync(un(e.sig),un(id),un(e.pubkey))){invalid++;return ws.send(JSON.stringify(['OK',e.id,false,'invalid']))}
  const o=db.get(e.pubkey);if(o&&o.created_at>=e.created_at&&o.id!==e.id)return ws.send(JSON.stringify(['OK',e.id,false,'replaced: have newer']));db.set(e.pubkey,e);ws.send(JSON.stringify(['OK',e.id,true,'']));for(const s of subs)if(s.u===u&&s!==me&&s.p===e.pubkey)s.ws.send(JSON.stringify(['EVENT','kb',e]))}})};
const dev=async o=>{const c=await b.newContext(o);if(!LIVE)await c.routeWebSocket(/^wss:/,relay);const p=await c.newPage();p.on('pageerror',e=>{bad++;console.log('ERR',e.message)});await p.goto(url);await p.waitForTimeout(300);return p};
const add=(p,n)=>p.evaluate(n=>saveMap({id:'m'+Math.random().toString(36).slice(2),name:n,theme:'std',only:'n',hand:'n',rows:blank('n')}),n),names=p=>p.evaluate(()=>store.maps.map(m=>m.name).sort().join());
const until=async(p,f,a)=>{try{await p.waitForFunction(f,a,{timeout:20000});return true}catch(e){return false}},has=(p,l)=>until(p,l=>store.maps.map(m=>m.name).sort().join()===l,l);
const go=async(p,pw,how)=>{await p.click('#b-save2');await p.fill('#sv-pw',pw);await p.click(how);await p.waitForFunction(()=>!svBusy,null,{timeout:40000});return p.evaluate(()=>svErr)},pw='test-1 '+Buffer.from(webcrypto.getRandomValues(new Uint8Array(9))).toString('hex');
try{
 const A=await dev({viewport:{width:1366,height:690}}),T={...devices['iPhone 12'],defaultBrowserType:undefined},B=await dev(T);
 await add(A,'Eins');await add(A,'Zwei');await A.fill('#f-open input','ABCD');await A.evaluate(()=>{store.nick='Wal';save()});await add(B,'Handy');
 await A.click('#b-save2');for(const [w,r] of [['','000'],['abc','000'],['abcdefgh','100'],['abcdefg1','110'],['äöüß äöü1','110'],['abc defg!','101'],['a1!','011'],['abcdef1!','111']]){await A.fill('#sv-pw',w);const g=await A.evaluate(()=>[...document.querySelectorAll('#sv-rules li')].map(l=>+(l.className==='ok')).join(''));ok('Regeln für „'+w+'“',g===r&&await A.isDisabled('#sv-make')===(r!=='111')&&await A.isDisabled('#sv-load')===!w,g)}await A.screenshot({path:'/tmp/sv-rules-pc.png'});await A.click('#sv-x');
 ok('zu leicht',(await go(A,'passwort1!','#sv-make')).includes('leicht'));await A.click('#sv-x');
 await B.click('#b-save2');await B.fill('#sv-pw','Hallo Welt 7');await B.screenshot({path:'/tmp/sv-rules.png'});await B.click('#sv-x');ok('Laden ohne Regeln',(await go(B,'kurz','#sv-load')).includes('keinen Spielstand'));await B.click('#sv-x');ok('unbekanntes Passwort',(await go(B,pw,'#sv-load')).includes('keinen Spielstand'),await B.textContent('#sv-msg'));await B.click('#sv-x');
 ok('angelegt',await go(A,pw,'#sv-make')==='',await A.textContent('#sv-msg'));await A.screenshot({path:'/tmp/sv-in.png'});await A.click('#sv-ok');
 ok('doppelt anlegen geht nicht',(await go(B,pw,'#sv-make')).includes('gibt es schon'));ok('B unverändert',await names(B)==='Handy');await B.screenshot({path:'/tmp/sv-out.png'});await B.click('#sv-x');
 ok('geladen',await go(B,pw,'#sv-load')==='');ok('B hat alles',await has(B,'Eins,Handy,Zwei'),await names(B));ok('Name da',await B.evaluate(()=>store.nick)==='Wal');ok('A bekommt Map von B',await has(A,'Eins,Handy,Zwei'),await names(A));await B.click('#sv-ok');
 await A.evaluate(()=>{show('maps')});await A.locator('#tpl .own1',{hasText:'Zwei'}).getByText('Löschen').click();await A.getByText('Wirklich löschen?').click();ok('Löschen kommt an',await has(B,'Eins,Handy'),await names(B));
 await B.evaluate(()=>show('setup'));await add(A,'Drei');await B.waitForTimeout(5000);ok('B wartet beim Einstellen',await names(B)==='Eins,Handy');await add(B,'Vier');await B.evaluate(()=>show('home'));ok('dann da',await has(B,'Drei,Eins,Handy,Vier'),await names(B));ok('A auch',await has(A,'Drei,Eins,Handy,Vier'),await names(A));
 await A.waitForTimeout(4000);const s0=seen;await A.waitForTimeout(5000);ok('danach Ruhe',seen===s0,seen-s0);
 ok('kein Passwort gemerkt',await A.evaluate(w=>!JSON.stringify(localStorage).includes(w),pw));
 await B.reload();await B.waitForTimeout(500);ok('nach Neuladen noch verbunden',await until(B,()=>Save.on&&Save.live().length>1&&Save.stored)&&await names(B)==='Drei,Eins,Handy,Vier');
 if(!LIVE){
  ok('verschlüsselt',![...relays[Object.keys(relays)[0]].values()].some(e=>/Eins|Wal/.test(JSON.stringify(e)+Buffer.from(e.content,'base64'))));
  /* beide ohne Netz ändern, dann wieder verbinden */
  down.add('*');for(const s of [...subs])await s.ws.close();subs.clear();await A.waitForTimeout(300);await add(A,'OffA');await add(B,'OffB');await B.evaluate(()=>{store.maps=store.maps.filter(m=>m.name!=='Eins');save()});await A.reload();await B.waitForTimeout(500);down.clear();
  const all='Drei,Handy,OffA,OffB,Vier';for(const p of [A,B])await p.evaluate(()=>dispatchEvent(new Event('online')));ok('ohne Netz geändert, A',await has(A,all),await names(A));ok('ohne Netz geändert, B',await has(B,all),await names(B));
  await A.waitForTimeout(4500);/* ein Server hat alles verloren, einer einen alten Stand */
  const ks=Object.keys(relays);relays[ks[0]].clear();await A.reload();await A.waitForTimeout(4500);ok('leerer Server wird aufgefüllt',relays[ks[0]].size===1);ok('Unterschriften gültig',invalid===0&&seen>5);
  down.add('*');const C=await dev(T);ok('ohne Server klare Meldung',(await go(C,pw,'#sv-load')).includes('antworten'));down.clear();
 }
 await A.evaluate(()=>show('home'));await A.click('#b-save2');await A.click('#sv-off');await A.click('#sv-off');ok('abgemeldet, Maps bleiben',await A.evaluate(()=>!Save.on&&!localStorage.getItem('kb.save')&&store.maps.length>=4));
 const C=await dev({viewport:{width:360,height:640},hasTouch:true});await C.screenshot({path:'/tmp/sv-360.png'});const D=await dev({viewport:{width:740,height:360}});await D.screenshot({path:'/tmp/sv-land.png'});await B.evaluate(()=>show('home'));await B.screenshot({path:'/tmp/sv-tel.png'});const P=await dev({...devices['iPad (gen 7)'],defaultBrowserType:undefined});await P.screenshot({path:'/tmp/sv-pad.png'});await A.click('#sv-x').catch(()=>{});await A.screenshot({path:'/tmp/sv-pc.png'});
}catch(e){bad++;console.log('FAIL',e.message)}finally{await b.close();srv.close()}
console.log(bad+' failed');process.exit(bad?1:0)})();
