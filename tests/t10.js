const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const ok=(n,v,x='')=>console.log(v?'OK  ':'FAIL',n,v?'':x);
const alt={char:3,map:'gang',target:5,time:60,coms:[1],size:'g',rev:2,end:false,shuffle:true,extras:3,curses:false,teams:true,snd:true,mus:false,left:true};
const S={leer:null,v1:alt,v2:{...alt,v:2},v3:{...alt,v:3},weg:{...alt,map:'rummel'},kaputt:'x',null:'null'};
await Promise.all(Object.entries(S).map(async([n,s])=>{const c=await b.newContext({...devices['iPad (gen 7)'],defaultBrowserType:undefined}),p=await c.newPage();p.on('pageerror',e=>console.log('ERR',n,e.message));
await p.goto('file://'+process.cwd()+'/index.html');if(s)await p.evaluate(s=>localStorage.setItem('kb.v1',typeof s==='string'?s:JSON.stringify(s)),s);await p.reload();await p.waitForTimeout(300);
const F=()=>p.evaluate(()=>JSON.stringify([store.char,store.map,store.target,store.time,store.coms,store.size,store.rev,store.end,store.shuffle,store.extras,store.curses,store.teams])),D='[0,"zufall",2,120,[2,2,2],"n",0,true,false,2,true,false]';
ok(n+' start',await F()===D,await F());if(s&&s.char)ok(n+' sound+side kept',await p.evaluate(()=>!store.mus&&store.left));
await p.tap('#b-quick');await p.tap('#o-count button:nth-child(2)');await p.tap('#b-next');await p.tap('#r-rev button:nth-child(2)');await p.tap('#r-target button:nth-child(5)');await p.tap('#b-next');await p.waitForTimeout(200);await p.tap('#m-next');await p.waitForTimeout(500);ok(n+' changed',await F()!==D);
if(n==='leer'){await p.tap('#b-sback');await p.tap('#b-sback');ok('back keeps',await F()!==D);await p.tap('#b-sback');await p.waitForTimeout(100);await p.tap('#b-quick');ok('new from home resets',await F()===D,await F())}
await p.reload();await p.waitForTimeout(300);ok(n+' reload resets',await F()===D,await F());
if(n==='leer'){const ids=await p.evaluate(()=>MAPS.map(m=>m.id));for(const id of ids){await p.evaluate(id=>{startLocal([0,1,2].map(c=>({c,kind:c?'bot':'human',lvl:2,ctl:'auto',name:CREW[c].name})),id,2,120,'setup')},id);await p.waitForTimeout(120);await p.locator('#cvw').screenshot({path:'shots/n_'+id+'.png'})}await p.evaluate(()=>{leaveGame();show('help')});await p.waitForTimeout(100);console.log('OK   help:',await p.locator('#htiles b').allTextContents())}
await c.close()}));await b.close()})();
