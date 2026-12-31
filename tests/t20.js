const {chromium,devices}=require('playwright');
// Nachbau des Raums: BroadcastChannel, 60 ms Verzögerung, Verbindungsabbruch über window.__net=false
const mock=()=>{const q=new URLSearchParams(location.search),me=Math.random().toString(36).slice(2,10),by=q.get('u')||me,bc=new BroadcastChannel('r');window.__net=true;window.__max=0;window.__n=0;
 const P=new Map([[me,{peer:me,by,sameTab:true,isMe:true,kind:'viewer',presence:{}}]]),hs=[],cs=[],seen={};
 const post=(t,pr)=>{if(!window.__net)return;const m=JSON.parse(JSON.stringify({t,peer:me,by,pr}));if(pr)window.__max=Math.max(window.__max,JSON.stringify(pr).length);window.__n++;setTimeout(()=>bc.postMessage(m),60)};
 const fire=()=>hs.forEach(h=>h({peers:[...P.values()],joined:[],left:[],updated:[]}));
 bc.onmessage=e=>{const m=e.data;if(!window.__net)return;seen[m.peer]=Date.now();if(m.t==='bye'){P.delete(m.peer);return fire()}const had=P.has(m.peer);P.set(m.peer,{peer:m.peer,by:m.by,sameTab:false,isMe:m.by===by,kind:'viewer',presence:m.pr});if(!had)post('up',P.get(me).presence);fire()};
 setInterval(()=>{post('up',P.get(me).presence);let d=0;for(const k in seen)if(P.has(k)&&Date.now()-seen[k]>1500){P.delete(k);d=1}if(d)fire()},400);
 addEventListener('pagehide',()=>bc.postMessage({t:'bye',peer:me}));post('up',{});let w=null;
 const room={peers:()=>[...P.values()],presence:async p=>{const n={...P.get(me).presence};for(const k in p)p[k]===null?delete n[k]:n[k]=p[k];if(JSON.stringify(n).length>4096){window.__big=1;throw 0}P.set(me,{...P.get(me),presence:n});if(!w)w=setTimeout(()=>{w=null;post('up',P.get(me).presence);fire()},33)},onPeers:h=>{hs.push(h);setTimeout(fire)},onConnection:h=>{cs.push(h);setTimeout(()=>h(true),50)}};
 if(!q.has('out'))window.claude={use:async n=>n==='room'?room:null}};
(async()=>{const b=await chromium.launch({args:['--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']}),errs=[];let bad=0;const ok=(n,v,x='')=>{if(!v)bad++;console.log(v?'OK  ':'FAIL',n,v?'':x)};
 const ctx=await b.newContext({viewport:{width:1100,height:700}});await ctx.addInitScript(mock);
 const pg=async u=>{const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message+(e.stack||'').split('\n')[1]));await p.goto('file://'+process.cwd()+'/index.html?u='+u);await p.waitForTimeout(400);return p};
 const wait=(p,f,a,t=4000)=>p.waitForFunction(f,a,{timeout:t}).then(()=>true,()=>false),rows=p=>p.locator('#lseats .pl').count(),st=p=>p.textContent('#ostat');
 const join=async(p,c)=>{await p.fill('#ocode',c);await p.click('#b-join')};
 const h=await pg('hans'),g=await pg('mia'),k=await pg('tom');
 await h.fill('#mycode','a!');await h.click('#b-open');ok('short code refused',(await st(h)).includes('drei bis acht'));
 await h.fill('#mycode','max-12');await h.click('#b-open');ok('own code',await h.textContent('#lcode')==='MAX12');
 await k.waitForTimeout(200);await k.fill('#mycode','MAX12');await k.click('#b-open');ok('code taken',(await st(k)).includes('jemand anderes')&&!await k.evaluate(()=>Net.live));
 await g.evaluate(()=>{store.nick='<b>Mia'});await join(g,'max12');ok('guest in',await wait(g,()=>document.querySelectorAll('#lseats .pl').length===2));ok('host sees',await rows(h)===2);
 ok('name as text',(await h.textContent('#lseats')).includes('<b>Mia'));ok('guest has no kick',await g.locator('#lseats button').count()===0&&!await g.isVisible('#b-quick'));
 ok('other figure',await g.evaluate(()=>myChar())!==0);ok('host figure locked',await g.locator('#crew button').nth(0).isDisabled());
 await g.click('#crew button:nth-child(5)');ok('figure change',await wait(h,()=>Net.seats[0].c===4)&&await h.locator('#crew button').nth(4).isDisabled());
 await join(k,'MAX12');ok('three',await wait(h,()=>document.querySelectorAll('#lseats .pl').length===3));await h.screenshot({path:'shots/l1.png'});await g.screenshot({path:'shots/l2.png'});
 await h.getByRole('button',{name:'Ruß kicken'}).count();
 // kicken und wiederkommen
 const kp=await k.evaluate(()=>Net.me());const btns=async(peer,i)=>{const n=await h.evaluate(p=>Net.lobby.seats.findIndex(s=>s[0]===p),peer);return h.locator('#lseats .pl').nth(n).locator('button').nth(i)};
 await(await btns(kp,0)).click();ok('kicked',await wait(k,()=>!Net.live)&&(await st(k)).includes('geworfen'));ok('host list 2',await rows(h)===2);
 await join(k,'MAX12');ok('rejoin after kick',await wait(k,()=>document.querySelectorAll('#lseats .pl').length===3));
 // bannen
 await(await btns(kp,1)).click();ok('ban asks',await rows(h)===3);await(await btns(kp,1)).click();ok('banned',await wait(k,()=>!Net.live)&&(await st(k)).includes('gesperrt'));
 await join(k,'MAX12');await k.waitForTimeout(700);ok('no rejoin',await k.evaluate(()=>!Net.live)&&(await st(k)).includes('gesperrt')&&await rows(h)===2);
 await k.reload();await k.waitForTimeout(500);await join(k,'MAX12');await k.waitForTimeout(700);ok('no rejoin after reload',await k.evaluate(()=>!Net.live)&&await rows(h)===2);
 // COM ausschalten, Spiel zu zweit
 await h.click('#b-quick');ok('3 figures + guest',await h.locator('#o-com .com').count()===2);ok('guest shown',(await h.textContent('#matel')).includes('Mia'));ok('COM numbers',(await h.textContent('#o-com')).includes('COM 3'));
 await h.locator('#o-com .com').nth(0).getByText('Aus',{exact:true}).click();ok('one off',await h.locator('#o-com .com').count()===1);await h.getByText('Keine',{exact:true}).click();ok('none',await h.locator('#o-com .com').count()===0);
 await h.getByText('2',{exact:true}).first().click();ok('two on',await h.locator('#o-com .com').count()===2);const d=await h.evaluate(()=>new Set([store.char,...guests(),...others()]).size);ok('no doubles',d===4);
 await h.getByText('Keine',{exact:true}).click();await h.click('#b-next');await h.click('#b-next');await h.evaluate(()=>{store.map='gang2';store.size='g';store.target=1;save()});ok('guest sees map',await wait(g,()=>$('ostat').textContent.includes('Tunnel 2')));
 await h.click('#b-start');ok('guest in game',await wait(g,()=>screen==='game'&&mode==='guest'&&view.slots.length===2&&meIdx===1));await wait(h,()=>view.phase==='play',null,6000);
 await g.bringToFront();const x0=await h.evaluate(()=>M.G.players[1].x);await g.keyboard.down('a');await g.waitForTimeout(500);await g.keyboard.up('a');await h.waitForTimeout(300);const x1=await h.evaluate(()=>M.G.players[1].x);ok('host sees move',x0-x1>.5,x0+'>'+x1);
 await g.keyboard.press('Space');ok('bomb at both',await wait(h,()=>M.G.bombs.length===1)&&await wait(g,()=>view.G.bombs.length===1));
 await h.evaluate(()=>{M.G.players[1].inv=99});
 // kurzer Aussetzer des Gastes
 await g.evaluate(()=>{window.__net=false});ok('bot takes over',await wait(h,()=>M.G.players[1].bot===2));await g.evaluate(()=>{window.__net=true});ok('guest is back',await wait(h,()=>M.G.players[1].bot===0));
 await h.evaluate(()=>{kill(M.G,Object.assign(M.G.players[1],{inv:0}))});ok('final both',await wait(h,()=>view.phase==='final',null,8000)&&await wait(g,()=>view.phase==='final'));
 await h.waitForTimeout(950);await h.click('#ovl >> text=Noch mal');ok('rematch',await wait(g,()=>screen==='game'&&view.phase==='count'));
 await h.keyboard.press('Escape');await h.click('#ovl >> text=Zurück zur Lobby');ok('guest back in lobby',await wait(g,()=>screen==='home'&&Net.live&&!view));
 // fünf Figuren, größte Karte, Datenmenge
 await h.evaluate(()=>{store.coms=[3,3,3];store.map='band3';store.size='g';store.target=5;store.extras=3;store.time=60;startSolo();});await h.bringToFront();await wait(h,()=>view.phase==='play',null,6000);await h.evaluate(()=>{M.G.players.forEach(p=>{p.bombs=6;p.range=8;p.bot=0});for(let i=0,n=0;i<N&&n<30;i++)if(M.G.grid[i]==='.'){M.G.bombs.push({x:i%W,y:i/W|0,o:n%5,fuse:2,range:8,pierce:true,vx:0,vy:0,z:0,air:null});n++}M.G.players.forEach(p=>p.inv=999)});await h.waitForTimeout(3500);
 ok('size under 4 KB '+await h.evaluate(()=>window.__max),!await h.evaluate(()=>window.__big));ok('4 figures at guest',await g.evaluate(()=>view.G.players.length)===4);
 // Gast geht mitten im Spiel, Beitritt mitten im Spiel, Gast weg -> mindestens ein COM
 const k2=await pg('eva');await join(k2,'MAX12');ok('late joiner watches',await wait(k2,()=>screen==='game'&&meIdx===-1));
 await g.evaluate(()=>Net.quit());ok('leaver becomes bot',await wait(h,()=>M.G.players[1].bot===2));await h.evaluate(()=>{leaveGame();store.coms=[];save()});await k2.click('#b-lleave');ok('alone gets a COM',await wait(h,()=>Net.seats.length===0&&store.coms.length===1));
 // voll
 const many=[k2,g];for(const u of ['a'])many.push(await pg(u));for(const p of many)await join(p,'MAX12');ok('four players',await wait(h,()=>Net.seats.length===3));const v=await pg('voll');await join(v,'MAX12');ok('full',await wait(v,()=>!Net.live)&&(await st(v)).includes('voll'));ok('no COM left',await h.evaluate(()=>store.coms.length)===0);ok('four figures',await h.evaluate(()=>new Set([store.char,...guests()]).size)===4);
 // Besitzer verliert kurz, dann ganz die Verbindung
 await h.evaluate(()=>{window.__net=false});ok('guest told',await wait(g,()=>$('ostat').textContent.includes('unterbrochen')));await h.evaluate(()=>{window.__net=true});ok('recovers',await wait(g,()=>!Net.lost&&Net.live));await h.waitForTimeout(600);ok('all still in',await h.evaluate(()=>Net.seats.length)===3);
 await h.evaluate(()=>startSolo());await wait(g,()=>screen==='game');await h.close();ok('host gone',await wait(g,()=>!Net.live&&screen==='home',null,14000)&&(await st(g)).includes('Verbindung verloren'),await st(g));
 await join(g,'NIX');ok('unknown code',await wait(g,()=>!Net.live,null,9000)&&(await st(g)).includes('gibt es gerade nicht'));
 // geschlossen
 await g.fill('#mycode','ZU1');await g.click('#b-open');await g.waitForTimeout(300);await join(v,'ZU1');await wait(v,()=>document.querySelectorAll('#lseats .pl').length===2);await g.click('#b-lleave');ok('closed',await wait(v,()=>!Net.live)&&(await st(v)).includes('geschlossen'));
 const o=await ctx.newPage();await o.goto('file://'+process.cwd()+'/index.html?out');await o.waitForTimeout(400);ok('no login text',(await st(o)).includes('angemeldet')&&await o.isDisabled('#b-open'));await o.click('#b-quick');ok('alone: none disabled',await o.getByText('Keine',{exact:true}).isDisabled());await o.click('#b-next');await o.click('#b-next');await o.click('#b-start');ok('solo works',await o.evaluate(()=>screen==='game'&&mode==='local'&&M.slots.length===4));
 console.log(bad+' failed',errs.length?errs.slice(0,6):'no errors');await b.close()})();
