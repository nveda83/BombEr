/* Das Spiel als normale Webseite in einem Unterordner, wie bei GitHub Pages: Start ohne Anmeldung, eigene Maps überstehen einen Browser-Neustart */
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),os=require('os'),path=require('path');
(async()=>{let bad=0;const ok=(n,v,x='')=>{if(!v)bad++;console.log(v?'OK  ':'FAIL',n,v?'':x)};
const srv=http.createServer((q,r)=>{if(q.url.split('?')[0]==='/spiel/'){r.setHeader('content-type','text/html; charset=utf-8');r.end(fs.readFileSync('index.html'))}else{r.statusCode=404;r.end()}});await new Promise(r=>srv.listen(0,'127.0.0.1',r));
const url=`http://127.0.0.1:${srv.address().port}/spiel/`,dir=fs.mkdtempSync(path.join(os.tmpdir(),'kb-')),errs=[],hosts=new Set();
const open=async()=>{const c=await chromium.launchPersistentContext(dir,{viewport:{width:1366,height:690}}),p=c.pages()[0]||await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('request',r=>hosts.add(new URL(r.url()).hostname));await p.goto(url);await p.waitForTimeout(400);return[c,p]};
try{
 let [c,p]=await open();
 ok('Titel',await p.title()==='Knallbande');ok('ohne Claude',await p.evaluate(()=>!window.claude));ok('Lobby da, aber noch nicht verbunden',await p.isVisible('#lobby')&&await p.evaluate(()=>!Room.ws&&!Direct.peer&&!window.Peer));
 await p.click('#b-hmaps');await p.click('#tpl button');await p.locator('#tpl button').first().click();await p.fill('#ename','Testmap');
 await p.locator('#pal button[aria-label="Wand"]').click();const q=await p.evaluate(()=>{const r=ec.getBoundingClientRect(),d=ec.width/r.width;return[r.left+(eox+6.5*es)/d,r.top+(eoy+4.5*es)/d]});await p.mouse.click(...q);
 await p.click('#b-save');await p.waitForTimeout(200);ok('Map gespeichert',await p.evaluate(()=>store.maps.length===1),await p.textContent('#emsg'));await c.close();
 [c,p]=await open();ok('Map nach Browser-Neustart da',await p.evaluate(()=>store.maps.length===1&&store.maps[0].name==='Testmap'));
 await p.click('#b-hmaps');ok('Map in der Übersicht',(await p.textContent('#tpl')).includes('Testmap')||await p.getByText('Testmap').count()>0);
 await p.reload();await p.waitForTimeout(300);await p.click('#b-quick');await p.click('#b-next');ok('Regeln sichtbar',await p.isVisible('#r-target')&&await p.locator('#rules .rule').count()>=7);await p.locator('#r-target button').last().click();ok('Rundensiege einstellbar',await p.evaluate(()=>store.target===5));await p.click('#b-next');await p.click('#b-start');await p.waitForTimeout(1500);ok('Runde läuft',await p.evaluate(()=>screen==='game'));await p.screenshot({path:path.join(os.tmpdir(),'kb-web.png')});
 await c.close();ok('keine Fehler',!errs.length,errs.join());console.log('Abgerufene Server:',[...hosts].join(', '));
}catch(e){bad++;console.log('FAIL',e.message)}finally{srv.close();fs.rmSync(dir,{recursive:true,force:true})}
console.log(bad+' failed');process.exit(bad?1:0)})();
