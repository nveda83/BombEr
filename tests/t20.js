/* Mehrspieler mit echten Verbindungen zwischen eigenen Browsern. Braucht: npm i peer (Vermittlungsserver auf diesem Rechner)
   Reserve über Cloudflare prüfen: npx wrangler dev --port 8799 --ip 127.0.0.1, dann KB_URL=http://127.0.0.1:8799/ davor setzen */
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),CF=!!process.env.KB_URL;let URL0=process.env.KB_URL;
const start=async()=>{if(CF)return;const {PeerServer}=require('peer'),port=9100+Math.random()*800|0;await new Promise(r=>PeerServer({port,host:'127.0.0.1',path:'/'},r));
 const s=http.createServer((q,r)=>{const u=q.url.split('?')[0].replace('/BombEr/','');if(u===''){r.setHeader('content-type','text/html; charset=utf-8');r.end(fs.readFileSync('index.html','utf8').replace('const PEER = {}',`const PEER = {host:'127.0.0.1',port:${port},path:'/',secure:false}`).replace("['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478']","[]").replace("[{ urls: [] }]","[]"))}else if(u==='lib/peerjs.min.js'){r.setHeader('content-type','text/javascript');r.end(fs.readFileSync(u))}else{r.statusCode=404;r.end()}});await new Promise(r=>s.listen(0,'127.0.0.1',r));URL0=`http://127.0.0.1:${s.address().port}/BombEr/`};
/* bei jedem Lauf ein neuer Code, weil der Dienst einen Code drei Minuten für seinen Besitzer aufhebt */
const CODE='T'+Math.random().toString(36).slice(2,7).toUpperCase().padEnd(5,'X'),LOW=CODE.slice(0,3).toLowerCase()+'-'+CODE.slice(3);
(async()=>{await start();const b=await chromium.launch({args:['--disable-features=WebRtcHideLocalIpsWithMdns,LocalNetworkAccessChecks']}),errs=[];let bad=0;const ok=(n,v,x='')=>{if(!v)bad++;console.log(v?'OK  ':'FAIL',n,v?'':x)};
 // jeder Spieler hat einen eigenen Browser-Speicher, also ein eigenes Gerät
 const pg=async()=>{const c=await b.newContext({viewport:{width:1100,height:700}}),p=await c.newPage();p.on('pageerror',e=>errs.push(e.message+(e.stack||'').split('\n')[1]));if(CF)await p.route(URL0,async r=>{const a=await r.fetch();await r.fulfill({response:a,body:(await a.text()).replace('VIA_CF = !!SERVER','VIA_CF = true')})});await p.goto(URL0);await p.waitForTimeout(300);return p};
 const off=p=>p.evaluate(()=>{window.WS=window.WS||WebSocket;window.WebSocket=class{constructor(){throw 0}};if(Link===Room){Room.ws.close();return}window.PR=window.PR||Peer;window.Peer=class extends window.PR{constructor(i,o){super(i,{...o,port:1})}};window.RL=window.RL||Direct.relink;Direct.relink=()=>{};for(const g of Direct.guests.values())g.c.close();Direct.peer.disconnect();if(Direct.conn)Direct.conn.close()}),on=p=>p.evaluate(()=>{window.WebSocket=window.WS;if(Link===Direct){window.Peer=window.PR;Direct.relink=window.RL;Direct.dial()}});
 const off0=p=>p.evaluate(()=>{window.WebSocket=class{constructor(){throw 0}}});
 const wait=(p,f,a,t=4000)=>p.waitForFunction(f,a,{timeout:t}).then(()=>true,()=>false),rows=p=>p.locator('#lseats .pl').count(),st=p=>p.textContent('#ostat');
 const join=async(p,c)=>{await p.fill('#ocode',c);await p.click('#b-join')};
 const h=await pg(),g=await pg(),k=await pg();
 await h.fill('#mycode','a!');await h.click('#b-open');ok('no connection before use',await h.evaluate(()=>!Room.ws&&!Direct.peer&&!window.Peer&&!localStorage.getItem('kb.id')));ok('short code refused',(await st(h)).includes('drei bis acht'));
 await h.fill('#mycode',LOW);await h.click('#b-open');ok('own code',await wait(h,()=>Net.live&&$('lcode').textContent===Net.code)&&await h.textContent('#lcode')===CODE);
 await k.waitForTimeout(200);await k.fill('#mycode',CODE);await k.click('#b-open');ok('code taken',await wait(k,()=>$('ostat').textContent.includes('schon eine andere Lobby')&&!Net.live));
 await g.evaluate(()=>{store.nick='<b>Mia'});await join(g,LOW);ok('guest in',await wait(g,()=>document.querySelectorAll('#lseats .pl').length===2));ok('host sees',await rows(h)===2);
 ok('name as text',(await h.textContent('#lseats')).includes('<b>Mia'));ok('guest has no kick',await g.locator('#lseats button').count()===0&&!await g.isVisible('#b-quick'));
 ok('other figure',await g.evaluate(()=>myChar())!==0);ok('host figure locked',await g.locator('#crew button').nth(0).isDisabled());
 await g.click('#crew button:nth-child(5)');ok('figure change',await wait(h,()=>Net.seats[0].c===4)&&await h.locator('#crew button').nth(4).isDisabled());
 ok('20 colours',await g.evaluate(()=>CREW.length===FIGS&&FIGS===20&&new Set(CREW.map(c=>c.name)).size===20));await g.click('#c-next');await g.click('#c-next');await g.click('#c-next');await g.waitForTimeout(700);await g.click('#crew button:nth-child(7)');ok('new colour in lobby',await wait(h,()=>Net.seats[0].c===6)&&await wait(g,()=>myChar()===6));
 await join(k,CODE);await wait(k,()=>Net.lobby&&Net.lobby.seats.some(s=>s[0]===Net.me()));ok('three',await wait(h,()=>document.querySelectorAll('#lseats .pl').length===3));ok('named like its colour',await wait(h,()=>Net.seats[1].c!==0&&Net.seats[1].n===CREW[Net.seats[1].c].name));await h.screenshot({path:'shots/l1.png'});await g.screenshot({path:'shots/l2.png'});
 await h.getByRole('button',{name:'Schwarz kicken'}).count();
 // kicken und wiederkommen
 const kp=await k.evaluate(()=>Net.me());const btns=async(peer,i)=>{const n=await h.evaluate(p=>Net.lobby.seats.findIndex(s=>s[0]===p),peer);return h.locator('#lseats .pl').nth(n).locator('button').nth(i)};
 await(await btns(kp,0)).click();ok('kicked',await wait(k,()=>!Net.live)&&(await st(k)).includes('geworfen'));ok('host list 2',await rows(h)===2);
 await join(k,CODE);ok('rejoin after kick',await wait(k,()=>document.querySelectorAll('#lseats .pl').length===3));
 // bannen
 await(await btns(kp,1)).click();ok('ban asks',await rows(h)===3);await(await btns(kp,1)).click();ok('banned',await wait(k,()=>!Net.live)&&(await st(k)).includes('gesperrt'));
 await join(k,CODE);await k.waitForTimeout(700);ok('no rejoin',await k.evaluate(()=>!Net.live)&&(await st(k)).includes('gesperrt')&&await rows(h)===2);
 await k.reload();await k.waitForTimeout(500);await join(k,CODE);await k.waitForTimeout(700);ok('no rejoin after reload',(await st(k)).includes('gesperrt')&&await k.evaluate(()=>!Net.live)&&await rows(h)===2);
 const k0=k;
 // COM ausschalten, Spiel zu zweit
 await h.click('#b-quick');ok('3 figures + guest',await h.locator('#o-com .com').count()===2);ok('guest shown',(await h.textContent('#matel')).includes('Mia'));ok('COM numbers',(await h.textContent('#o-com')).includes('COM 3'));
 await h.locator('#o-com .com').nth(0).getByText('Aus',{exact:true}).click();ok('one off',await h.locator('#o-com .com').count()===1);await h.locator('#o-count').getByText('Keine',{exact:true}).click();ok('none',await h.locator('#o-com .com').count()===0);
 await h.locator('#o-count').getByText('2',{exact:true}).click();ok('two on',await h.locator('#o-com .com').count()===2);const d=await h.evaluate(()=>new Set([store.char,...guests(),...others()]).size);ok('no doubles',d===4);
 await h.locator('#o-count').getByText('Keine',{exact:true}).click();await h.click('#b-next');await h.click('#b-next');await h.evaluate(()=>{store.map='gang2';store.size='g';store.target=1;save()});ok('guest sees map',await wait(g,()=>$('ostat').textContent.includes('Tunnel 2')));
 await h.click('#b-start');ok('guest in game',await wait(g,()=>screen==='game'&&mode==='guest'&&view.slots.length===2&&meIdx===1));await wait(h,()=>view.phase==='play',null,6000);
 await g.bringToFront();const x0=await h.evaluate(()=>M.G.players[1].x);await g.keyboard.down('a');await g.waitForTimeout(500);await g.keyboard.up('a');await h.waitForTimeout(300);const x1=await h.evaluate(()=>M.G.players[1].x);ok('host sees move',x0-x1>.5,x0+'>'+x1);
 await g.keyboard.press('Space');ok('bomb at both',await wait(h,()=>M.G.bombs.length===1)&&await wait(g,()=>view.G.bombs.length===1));
 await h.evaluate(()=>{M.G.players[1].inv=99});
 // kurzer Aussetzer des Gastes
 await off(g);ok('bot takes over',await wait(h,()=>M.G.players[1].bot===2));await on(g);ok('guest is back',await wait(h,()=>M.G.players[1].bot===0));
 await h.evaluate(()=>{kill(M.G,Object.assign(M.G.players[1],{inv:0}))});ok('final both',await wait(h,()=>view.phase==='final',null,8000)&&await wait(g,()=>view.phase==='final'));
 await h.waitForTimeout(950);await h.click('#ovl >> text=Noch mal');ok('rematch',await wait(g,()=>screen==='game'&&view.phase==='count'));
 await h.keyboard.press('Escape');await h.click('#ovl >> text=Zurück zur Lobby');ok('guest back in lobby',await wait(g,()=>screen==='home'&&Net.live&&!view));
 // fünf Figuren, größte Karte, Datenmenge
 await h.evaluate(()=>{store.coms=[3,3,3];store.map='band3';store.size='g';store.target=5;store.extras=3;store.time=60;startSolo();});await h.bringToFront();await wait(h,()=>view.phase==='play',null,6000);await h.evaluate(()=>{M.G.players.forEach(p=>{p.bombs=6;p.range=8;p.bot=0});for(let i=0,n=0;i<N&&n<30;i++)if(M.G.grid[i]==='.'){M.G.bombs.push({x:i%W,y:i/W|0,o:n%5,fuse:2,range:8,pierce:true,vx:0,vy:0,z:0,air:null});n++}M.G.players.forEach(p=>p.inv=999)});await h.waitForTimeout(3500);
 const z=await h.evaluate(()=>JSON.stringify({d:{s:pack(M)}}).length);ok('size '+z,z<8000);ok('4 figures at guest',await g.evaluate(()=>view.G.players.length)===4);
 // Gast geht mitten im Spiel, Beitritt mitten im Spiel, Gast weg -> mindestens ein COM
 const k2=await pg();await join(k2,CODE);ok('late joiner watches',await wait(k2,()=>screen==='game'&&meIdx===-1));
 await g.evaluate(()=>Net.quit());ok('leaver becomes bot',await wait(h,()=>M.G.players[1].bot===2));await h.evaluate(()=>{leaveGame();store.coms=[];save()});await k2.click('#b-lleave');ok('alone gets a COM',await wait(h,()=>Net.seats.length===0&&store.coms.length===1));
 // voll
 const many=[k2,g];for(const u of ['a'])many.push(await pg());for(const p of many)await join(p,CODE);ok('four players',await wait(h,()=>Net.seats.length===3));const v=await pg();await join(v,CODE);ok('full',await wait(v,()=>$('ostat').textContent.includes('voll'),null,8000));ok('no COM left',await h.evaluate(()=>store.coms.length)===0);ok('four figures',await h.evaluate(()=>new Set([store.char,...guests()]).size)===4);
 // Besitzer verliert kurz, dann ganz die Verbindung
 await off(h);ok('guest told',await wait(g,()=>/unterbrochen|Keine Verbindung/.test($('ostat').textContent)));await on(h);ok('recovers',await wait(g,()=>!Net.lost&&Net.live));await h.waitForTimeout(600);ok('all still in',await h.evaluate(()=>Net.seats.length)===3);
 // Besitzer lädt neu und öffnet denselben Code wieder: die Gäste bleiben
 await h.reload();await h.waitForTimeout(300);ok('host reload, guests stay',await wait(h,()=>Net.seats.length===3,null,8000)&&await g.evaluate(()=>Net.live));
 // Beitritt, während der Besitzer kurz weg ist
 await k0.evaluate(()=>localStorage.removeItem('kb.id'));await off(h);await many[2].click('#b-lleave');await join(many[2],CODE);ok('join while host away',await wait(many[2],()=>/gerade nicht auf der Seite|nicht zu finden|antwortet nicht/.test($('ostat').textContent),null,8000));await on(h);ok('then seated',await wait(many[2],()=>Net.lobby&&Net.lobby.seats.some(s=>s[0]===Net.me()),null,15000));
 // Gefälschte Nachrichten eines Gastes
 await g.evaluate(()=>{Link.put({d:{h:1,lb:{seats:[]},s:{},i:['constructor',1]}});Link.put({cut:Net.host});Link.put({end:1});Link===Room?Room.ws.send('kein json'):Direct.conn.send('kein objekt')});await g.waitForTimeout(400);ok('guest cannot act as host',await h.evaluate(()=>Net.live&&Link.peers().every(p=>p.sameTab||!p.presence.h))&&await v.evaluate(()=>!Net.live)&&await many[0].evaluate(()=>Net.live));
 await h.click('#b-quick');await h.evaluate(()=>startSolo());await wait(g,()=>screen==='game');await h.close();ok('host gone',await wait(g,()=>!Net.live&&screen==='home',null,18000)&&(await st(g)).includes('Verbindung verloren')||(await st(g)).includes('nichts mehr'),await st(g)+await g.evaluate(()=>screen+Net.live+Net.lost));
 await join(g,'NIX');ok('unknown code',await wait(g,()=>!Net.live,null,9000)&&await wait(g,()=>/gibt es gerade nicht|nicht zu finden/.test($('ostat').textContent),null,9000));if(!CF){await g.click('#b-join');await wait(g,()=>!Net.busy)}
 // geschlossen
 await g.fill('#mycode',CODE.slice(0,4)+'Z');await g.click('#b-open');await wait(g,()=>Net.live);await join(v,CODE.slice(0,4)+'Z');await wait(v,()=>document.querySelectorAll('#lseats .pl').length===2);await g.click('#b-lleave');ok('closed',await wait(v,()=>!Net.live)&&(await st(v)).includes('geschlossen'));
 const o=await pg();if(CF)await off0(o);else await o.route('**/peerjs.min.js',x=>x.abort());await o.fill('#ocode','ABC');await o.click('#b-join');ok('server down told',await wait(o,()=>$('ostat').textContent.includes('Server für die Lobbys')));await o.click('#b-quick');ok('alone: none disabled',await o.locator('#o-count').getByText('Keine',{exact:true}).isDisabled());await o.click('#b-next');await o.click('#b-next');await o.click('#b-start');ok('solo works',await o.evaluate(()=>screen==='game'&&mode==='local'&&M.slots.length===4));
 console.log(bad+' failed',errs.length?errs.slice(0,6):'no errors');await b.close();process.exit(bad?1:0)})();
