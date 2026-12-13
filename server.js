const http=require("http"),fs=require("fs"),path=require("path"),{WebSocketServer}=require("ws");
const S=["♠","♥","♦","♣"],R=[2,3,4,5,6,7,8,9,10,11,12,13,14];
const L=v=>v==14?"A":v==13?"R":v==12?"D":v==11?"V":v;
function mk(){const d=[];for(const s of S)for(const r of R)d.push({r,s});for(let i=d.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[d[i],d[j]]=[d[j],d[i]]}return d}
function sc(cs,size){
const n=cs.length,cnt={};cs.forEach(c=>cnt[c.r]=(cnt[c.r]||0)+1);
const gr=Object.keys(cnt).map(Number).sort((a,b)=>cnt[b]-cnt[a]||b-a);
const top=cnt[gr[0]]||0,sec=gr[1]?cnt[gr[1]]:0;let cat=0,keys=gr;
if(size==3){if(top==3)cat=3;else if(top==2)cat=1}
else{
const rs=cs.map(c=>c.r).sort((a,b)=>b-a);
const fl=n==5&&cs[0].s&&cs.every(c=>c.s==cs[0].s);
let st=0;if(n==5&&gr.length==5){if(rs[0]-rs[4]==4)st=rs[0];else if(rs.join()=="14,5,4,3,2")st=5}
if(top==5)cat=9;else if(st&&fl){cat=8;keys=[st]}else if(top==4)cat=7;else if(top==3&&sec==2)cat=6;else if(fl){cat=5;keys=rs}else if(st){cat=4;keys=[st]}else if(top==3)cat=3;else if(top==2)cat=sec==2?2:1}
let v=cat;for(let i=0;i<5;i++)v=v*15+(keys[i]||0);return v}
function dec(v){const k=[];for(let i=0;i<5;i++){k.unshift(v%15);v=Math.floor(v/15)}return{cat:v,k}}
function desc(v){const{cat,k}=dec(v),a=L(k[0]),b=L(k[1]),h=k.filter(x=>x).map(L).join(" ");
return["Carte haute : "+h,"Paire de "+a,`Deux paires : ${a} et ${b}`,"Brelan de "+a,"Suite à "+a,"Couleur : "+h,`Full : ${a} par ${b}`,"Carré de "+a,"Quinte flush à "+a,"Cinq "+a][cat]}
const W=[];for(let r=2;r<=14;r++)for(const s of S)W.push({r,s});
const BC=new Map();
function best(cards,jr){
const key=cards.map(c=>c.r+c.s).sort().join()+"|"+jr;if(BC.has(key))return BC.get(key);
const size=cards.length>=5?5:3,g=Math.min(cards.filter(c=>c.r==jr).length,size),fx=cards.filter(c=>c.r!=jr),sl=size-g;
const sm=[0,0,0,0,0],cn=[0,0,0,0,0],su=[null,null,null,null,null],lb=[[],[],[],[],[]],seen=new Map();
(function dfs(i){
if(i==fx.length){const gs=[],wg=[];for(let j=0;j<sl;j++)if(cn[j]){if(cn[j]>1&&sm[j]==jr)wg.push(lb[j].join("+"));else gs.push({r:cn[j]==1&&sm[j]==1?14:sm[j],s:su[j]=="x"?null:su[j],l:lb[j].join("+")})}
gs.sort((a,b)=>b.r-a.r||(a.s||"").localeCompare(b.s||""));
const k=gs.map(x=>x.r+(x.s||"-")).join(" ")+"|"+wg.length;if(!seen.has(k))seen.set(k,{gs,wg});return}
dfs(i+1);const c=fx[i],x=c.r==14?1:c.r;
for(let j=0;j<sl;j++){
if(sm[j]+x>13)continue;
const ps=su[j];su[j]=cn[j]==0?c.s:(ps==c.s?ps:"x");
sm[j]+=x;cn[j]++;lb[j].push(L(c.r));
dfs(i+1);
sm[j]-=x;cn[j]--;lb[j].pop();su[j]=ps;
if(cn[j]==0)break}
})(0);
let bv=-1,bg=null,bw=null,bl=null;
for(const o of seen.values()){const gs=o.gs,f=gs.map(x=>({r:x.r,s:x.s}));
(function lp(n,st,a){
if(!n){const v=sc(f.concat(a),size);if(v>bv){bv=v;bg=gs;bw=a.slice();bl=[...Array(g).fill("joker"),...o.wg]}return}
for(let i=st;i<W.length;i++){a.push(W[i]);lp(n-1,i,a);a.pop()}
})(g+o.wg.length,0,[])}
const res={v:bv,gs:bg,ws:bw,wl:bl};BC.set(key,res);return res}
const arr=b=>[...b.gs.map(g=>g.l.includes("+")?g.l+"="+L(g.r)+(g.s||""):L(g.r)+(g.s||"")),...b.ws.map((w,i)=>b.wl[i]+"→"+L(w.r)+w.s)].join(" · ");
const SL=process.env.FAST?5:800;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ROOMS={};
const MAXP=7;
const maxH=n=>Math.min(7,3+2*Math.floor((Math.floor(51/n)-3)/2));
const UPS=process.env.UPSTASH_REDIS_REST_URL,UPT=process.env.UPSTASH_REDIS_REST_TOKEN,DBF=path.join(__dirname,"classement.json");
let DB={players:{}},sv=null;
async function ups(cmd){const r=await fetch(UPS,{method:"POST",headers:{Authorization:"Bearer "+UPT},body:JSON.stringify(cmd)});return r.json()}
async function dbLoad(){try{if(UPS&&UPT){const j=await ups(["GET","tp:lb"]);if(j.result)DB=JSON.parse(j.result)}else if(fs.existsSync(DBF))DB=JSON.parse(fs.readFileSync(DBF,"utf8"))}catch(e){console.log("lecture classement impossible:",e.message)}if(!DB.players)DB.players={}}
function dbSave(){clearTimeout(sv);sv=setTimeout(async()=>{try{const t=JSON.stringify(DB);if(UPS&&UPT)await ups(["SET","tp:lb",t]);else fs.writeFileSync(DBF,t)}catch(e){console.log("sauvegarde classement impossible:",e.message)}},5000)}
const dbp=p=>{const d=DB.players[p.id]||(DB.players[p.id]={n:p.n,elo:1000,g:0,w:0,net:0,won:0});d.n=p.n;return d};
const isH=p=>!p.bot&&!p.sim;
const nbH=G=>G.pl.filter(p=>isH(p)&&!p.gone&&!p.dead).length;
function rate(list,pot,lone){
const H=list.filter(e=>isH(e.p)&&!e.p.gone&&!e.p.dead);
if(H.length<2||!H.some(e=>e.win)||!H.some(e=>!e.win))return;
const w=Math.min(2,Math.max(.5,Math.log2(1+pot)/4)),K=24*w/(H.length-1);
const st=H.map(e=>({e,d:dbp(e.p),dl:0}));
for(const a of st)for(const b of st){if(a===b)continue;
const sa=a.e.win&&!b.e.win?1:!a.e.win&&b.e.win?0:(lone?null:.5);if(sa===null)continue;
a.dl+=K*(sa-1/(1+Math.pow(10,(b.d.elo-a.d.elo)/400)))}
st.forEach(x=>{x.d.elo+=x.dl;x.d.g++;if(x.e.win)x.d.w++});dbSave()}
function credit(G,p,x){if(!isH(p)||nbH(G)<2)return;const d=dbp(p);d.won=(d.won||0)+x;dbSave()}
function track(G){const hs=G.pl.filter(isH),ok=nbH(G)>=2;
for(const p of hs){const cur=p.chips-100*p.caisses,dl=cur-(p.nb0||0);p.nb0=cur;if(ok&&dl){const d=dbp(p);d.net=(d.net||0)+dl}}
if(ok)dbSave()}
const pub=(room,id)=>{room.pm=room.pm||{};return room.pm[id]||(room.pm[id]=Math.random().toString(36).slice(2,8))};
const elo=p=>p.bot?null:Math.round((DB.players[p.id]||{}).elo||1000);
dbLoad();
const newOpen=()=>ROOMS.OPEN={code:"OPEN",ph:"lobby",hostId:null,creator:null,members:[],G:null,nb:0,open:1};newOpen();
const clean=s=>String(s||"").replace(/[<>&"']/g,"").trim().slice(0,14)||"Joueur";
function draw(G){if(!G.deck.length){const u=new Set();G.pl.forEach(p=>p.h.forEach(c=>u.add(c.r+c.s)));if(G.joker)u.add(G.joker.r+G.joker.s);G.deck=mk().filter(c=>!u.has(c.r+c.s))}return G.deck.pop()}
function strength(cat,k0,sz){
if(sz==3)return cat==3?.97:cat==1?.5+k0*.027:.12+k0*.02;
return[.1+k0*.01,.35+k0*.02,.6+k0*.012,.75,.85,.9,.95,.98,.99,.995][cat]}
function botTap(G,p,tp){
if(p.chips<1)return true;
const b=best(p.h,G.joker.r),{cat,k}=dec(b.v),sz=p.h.length>=5?5:3,lv=p.lvl||"moyen";
if(lv=="facile"){if(Math.random()<.4)return Math.random()<.5;return Math.random()<(cat>=3?.9:cat>=1?.55:.3)}
if(lv=="expert"){const s=strength(cat,k[0],sz),E=tp+.3*G.pl.filter(q=>q!==p&&!q.a).length;
if(tp==0&&Math.random()<.06)return true;return Math.pow(s,1+E)>.5}
let pr=cat>=3?.95:cat==2?.75:cat==1?(sz==3?.45:.3)+k[0]/35:.1+k[0]/90;
pr-=.08*tp;pr+=.04*G.stage;return Math.random()<pr}
function pay(G,p,due){const x=Math.min(p.chips,due);p.chips-=x;G.pot+=x;return x}
function resFor(r,id){const f=r.tids&&r.tids.includes(id);return{text:r.text,b:r.b||null,pot:r.pot,dead:r.dead,hid:!!(r.rows&&!f),rows:(r.rows||[]).map(e=>f?e:{n:e.n,win:e.win,sh:e.sh,x:e.x})}}
const off=p=>!p.bot&&!(p.ws&&p.ws.readyState==1);
function snap(room,v){
const G=room.G,base={t:"state",code:room.code,ph:room.ph,open:!!room.open,host:v.id==room.hostId,me:pub(room,v.id),lobby:room.members.map(p=>({id:pub(room,p.id),n:p.n,bot:!!p.bot,off:off(p),elo:elo(p)}))};
if(room.ph=="lobby"||!G||!G.joker)return base;
const me=G.pl.find(p=>p.id==v.id),b=me&&me.h.length?best(me.h,G.joker.r):null;
return{...base,pl:G.pl.map(p=>({id:pub(room,p.id),elo:elo(p),n:p.n,c:p.chips,cs:p.caisses,a:p.a||null,k:p.h.length,off:off(p)})),pot:G.pot,j:G.joker,cur:G.cur?pub(room,G.cur.id):null,turn:G.turn,msg:G.msg,hand:me?me.h:[],bst:b?{d:desc(b.v),a:arr(b)}:null,res:G.res?resFor(G.res,v.id):null,wt:!!(room.members.find(p=>p.id==v.id)||{}).wait,ask:G.ask&&G.ask[v.id]?1:0}}
function bc(room){if(BC.size>4000)BC.clear();for(const p of room.members)if(p.ws&&p.ws.readyState==1)p.ws.send(JSON.stringify(snap(room,p)))}
async function game(room){
const G=room.G={turn:0,pl:room.members.map(m=>Object.assign(m,{chips:100,caisses:1,nb0:0,h:[],a:null,dead:0})),ask:null,pot:0,deck:[],dealer:-1,stage:1,joker:null,cur:null,res:null,msg:""};
const up=()=>bc(room),waitHere=async()=>{while(!room.members.some(m=>m.ws&&m.ws.readyState==1)&&!room.expired)await sleep(500);return !room.expired};
const info=async res=>{res.pot=G.pot;res.dead=G.pl.filter(p=>p.dead).map(p=>p.n);G.res=res;up();
if(res.end&&!room.open)await new Promise(r=>room.next=r);else await Promise.race([new Promise(r=>room.next=r),sleep(process.env.FAST?5:(res.end?8000:12000))]);
room.next=null;G.res=null;up()};
const act=async(p,tp)=>{
if(p.gone&&!p.bot&&!p.dead){const t0=Date.now();while(p.gone&&Date.now()-t0<(process.env.FAST?100:20000)&&!room.expired)await sleep(300)}
if(p.bot||p.gone){await sleep(SL);return botTap(G,p,tp)?"tap":"pass"}
const q=new Promise(r=>room.act=r);up();
const t=await Promise.race([q,sleep(process.env.FAST?50:60000).then(()=>"pass")]);room.act=null;return t};
const endIf=async()=>{
G.pl=G.pl.filter(p=>!p.dead);
if(G.pl.length<=1||G.pl.every(p=>p.bot)){const w=G.pl[0];await info({text:w?w.n+" gagne la partie.":"Fin de partie.",end:true,b:"Rejouer"});return 1}
return 0};
const rebuy=async()=>{
const need=G.pl.filter(p=>p.chips<1);if(!need.length)return;
G.ask={};
const prs=need.map(p=>{
if(p.bot||p.gone)return Promise.resolve([p,p.bot?p.caisses<3:true]);
return new Promise(r=>{G.ask[p.id]=v=>{delete G.ask[p.id];r([p,v]);up()};setTimeout(()=>r([p,false]),process.env.FAST?50:30000)})});
G.msg=need.map(p=>p.n).join(", ")+" : reprendre une caisse (100 jetons) ?";up();
const out=await Promise.all(prs);G.ask=null;
const tk=out.filter(([p,v])=>v).map(([p])=>p),ab=out.filter(([p,v])=>!v).map(([p])=>p);
tk.forEach(p=>{p.chips+=100;p.caisses++});ab.forEach(p=>p.dead=1);
G.msg=[tk.length?tk.map(p=>p.n).join(", ")+" reprend"+(tk.length>1?"nent":"")+" une caisse.":"",ab.length?ab.map(p=>p.n).join(", ")+" abandonne"+(ab.length>1?"nt":"")+" la partie.":""].join(" ").trim();
up();await sleep(process.env.FAST?5:1800)};
const settle=async()=>{await rebuy();track(G)};
game:while(true){
if(!await waitHere())return
room.members=room.members.filter(m=>!(m.wait&&!m.ws));
for(const m of room.members)if(m.wait){m.wait=0;Object.assign(m,{chips:100,caisses:1,nb0:0,h:[],a:null,dead:0,gone:0});G.pl.push(m)}
await settle();
if(await endIf())break;
G.deck=mk();G.stage=1;G.dealer=(G.dealer+1)%G.pl.length;G.pot=0;
for(const p of G.pl){p.chips--;G.pot++;p.h=[draw(G),draw(G),draw(G)]}
G.joker=draw(G);
while(true){
const n=G.pl.length;G.pl.forEach(p=>p.a=null);
let nt=true,orb=0;
while(nt){
nt=false;orb++;
G.msg=orb==1?"Chacun son tour : passer ou taper.":"Quelqu’un a tapé : nouveau tour, les autres peuvent encore taper.";
let tp=G.pl.filter(p=>p.a=="tap").length;
for(let k=0;k<n;k++){
if(!await waitHere())return
const p=G.pl[(G.dealer+1+k)%n];if(p.a=="tap")continue;
G.cur=p;G.turn++;
const t=await act(p,tp);
p.a=t;if(t=="tap"){tp++;nt=true}
up()}}
G.cur=null;up();
const T=G.pl.filter(p=>p.a=="tap");
if(T.length==1){const w=T[0];rate([{p:w,win:1},...G.pl.filter(q=>q!==w).map(q=>({p:q,win:0}))],G.pot,1);credit(G,w,G.pot);w.chips+=G.pot;
await info({text:`${w.n} tape seul et gagne le pot : ${G.pot} jetons.`,b:"Nouvelle partie"});
G.pot=0;continue game}
let res;
if(T.length==0){G.pl.forEach(p=>pay(G,p,1,false));res={text:"Personne n’a tapé. Tout le monde remet 1 jeton."}}
else{
const ev=T.map(p=>({p,...best(p.h,G.joker.r)})),top=Math.max(...ev.map(e=>e.v)),pot0=G.pot;
ev.forEach(e=>e.win=e.v==top);rate(ev,pot0);
const wn=ev.filter(e=>e.win),sh=Math.floor(pot0/wn.length);
wn.forEach(e=>e.p.chips+=sh);wn.forEach(e=>credit(G,e.p,sh));G.pot=pot0-sh*wn.length;
for(const p of G.pl){const e=ev.find(x=>x.p==p),lose=e&&!e.win;const x=pay(G,p,lose?pot0+1:1);if(e)e.x=x}
res={text:`Plusieurs joueurs ont tapé ! Le gagnant remporte le pot (${pot0}). Les perdants remettent ${pot0+1}, les autres 1.`,tids:T.map(p=>p.id),rows:ev.map(e=>({n:e.p.n,win:e.win,sh:e.win?sh:0,x:e.x,hand:e.p.h,desc:desc(e.v),arr:arr(e)}))}}
await info(res);
await settle();
if(await endIf())break game;
if(G.pl[0].h.length>=maxH(G.pl.length)){G.deck=mk();G.stage=1;G.pl.forEach(p=>p.h=[]);G.pl.forEach(p=>p.h=[draw(G),draw(G),draw(G)])}
else{G.stage++;G.pl.forEach(p=>p.h.push(draw(G),draw(G)))}
G.joker=draw(G);
G.dealer=G.dealer%G.pl.length}}
room.ph="lobby";room.G=null;room.members.forEach(m=>{delete m.h;m.wait=0});bc(room);if(room.open)setTimeout(()=>maybeStart(room),process.env.FAST?20:3000)}
const srv=http.createServer((q,s)=>{
if(q.url=="/health"){s.end("ok");return}
s.writeHead(200,{"content-type":"text/html; charset=utf-8"});s.end(fs.readFileSync(path.join(__dirname,"index.html")))});
const wss=new WebSocketServer({server:srv});
const send=(ws,o)=>{if(ws.readyState==1)ws.send(JSON.stringify(o))};
function maybeStart(r){if(!r.open||r.ph!="lobby"||r.starting||r.expired)return;
r.members=r.members.filter(m=>m.ws&&m.ws.readyState==1);
if(r.members.length<2){bc(r);return}
r.starting=1;setTimeout(()=>{r.starting=0;if(r.ph!="lobby"||r.expired)return;r.members=r.members.filter(m=>m.ws&&m.ws.readyState==1);if(r.members.length>=2){r.ph="play";game(r)}else bc(r)},process.env.FAST?50:8000)}
function sendHist(ws,r){if(ws.readyState==1)ws.send(JSON.stringify({t:"chathist",c:(r.chat||[]).slice(-30)}))}
function closeRoom(r){if(r.open)return;r.expired=1;delete ROOMS[r.code];if(r.act)r.act("pass");if(r.next)r.next();r.members.forEach(p=>{if(p.ws){p.ws.room=null;send(p.ws,{t:"closed"});p.ws=null}})}
wss.on("connection",ws=>{
ws.id=null;ws.alive=true;ws.on("pong",()=>ws.alive=true);let room=null;
const err=e=>send(ws,{t:"err",e});
ws.on("message",raw=>{let m;try{m=JSON.parse(raw)}catch{return}
ws.alive=true;
if(m.t=="ping")return;
if(m.t=="lb"){const L=Object.values(DB.players),mk=(d)=>({n:d.n,elo:Math.round(d.elo),g:d.g,w:d.w,net:Math.round(d.net||0),won:Math.round(d.won||0),you:!!ws.id&&DB.players[ws.id]===d});
send(ws,{t:"lb",perm:!!(UPS&&UPT),rows:[...L].sort((x,y)=>y.elo-x.elo||y.g-x.g).slice(0,30).map(mk),rows2:L.filter(d=>d.net||d.won).sort((x,y)=>(y.net||0)-(x.net||0)).slice(0,30).map(mk)});return}
if(m.t=="hello"){const pid=String(m.pid||"");if(!/^[a-z0-9]{6,24}$/.test(pid))return;ws.id=pid;
const r=ROOMS[String(m.code||"").toUpperCase()],me=r&&r.members.find(p=>p.id==pid);
if(me){const old=me.ws;me.ws=ws;me.gone=0;me.off=0;if(old&&old!==ws)try{old.terminate()}catch{}
room=ws.room=r;r.emptyAt=0;if(pid==r.creator)r.hostId=pid;bc(r);sendHist(ws,r)}else send(ws,{t:"none"});return}
if(!ws.id)return;
if(m.t=="create"&&!room){let c;do{c=Array.from({length:4},()=>"ABCDEFGHJKLMNPQRSTUVWXYZ"[Math.random()*24|0]).join("")}while(ROOMS[c]);
room=ROOMS[c]={code:c,ph:"lobby",hostId:ws.id,creator:ws.id,members:[{id:ws.id,n:clean(m.name),ws}],G:null,nb:0};ws.room=room;ws.needHist=1}
else if(m.t=="join"&&!room){const r=ROOMS[String(m.code||"").toUpperCase().trim()];
if(!r)return err("Table introuvable.");
const ex=r.members.find(p=>p.id==ws.id);
if(ex){ex.ws=ws;ex.gone=0;ex.off=0}
else{const n=r.G?r.G.pl.length+r.members.filter(p=>p.wait).length:r.members.length;
if(n>=MAXP)return err("Table pleine ("+MAXP+" joueurs max).");
r.members.push({id:ws.id,n:clean(m.name),ws,wait:r.ph=="play"?1:0})}
room=ws.room=r;r.emptyAt=0;ws.needHist=1}
else if(!room)return;
else if(m.t=="bot"&&room.ph=="lobby"&&ws.id==room.hostId){
if(m.d>0&&room.members.length<MAXP){const lv=["facile","moyen","expert"].includes(m.lvl)?m.lvl:"moyen";room.members.push({id:"b"+(++room.nb),n:"Ordi "+room.nb+" ("+lv+")",bot:1,lvl:lv})}
if(m.d<0){const i=room.members.map(p=>!!p.bot).lastIndexOf(true);if(i>=0)room.members.splice(i,1)}}
else if(m.t=="kick"&&room.ph=="lobby"&&ws.id==room.hostId){const i=room.members.findIndex(p=>pub(room,p.id)==m.id&&p.id!=ws.id);if(i>=0){const p=room.members.splice(i,1)[0];if(p.ws){p.ws.room=null;send(p.ws,{t:"kicked"})}}}
else if(m.t=="start"&&room.ph=="lobby"&&ws.id==room.hostId){if(room.members.length<2)return err("Il faut au moins 2 joueurs.");room.ph="play";game(room);return}
else if(m.t=="close"&&ws.id==room.hostId){closeRoom(room);return}
else if(m.t=="leave"){const r=room;
if(ws.id==r.hostId){const nh=r.members.find(p=>p.id!=ws.id&&!p.bot&&p.ws&&p.ws.readyState==1&&!p.gone);if(!nh){closeRoom(r);return}r.hostId=r.creator=nh.id}
const i=r.members.findIndex(p=>p.id==ws.id);
if(i>=0){const me=r.members[i];if(r.ph=="lobby"||me.wait)r.members.splice(i,1);else{me.ws=null;me.gone=1;me.dead=1;r.members.splice(i,1);if(r.act&&r.G&&r.G.cur===me)r.act("pass")}}
ws.room=null;room=null;send(ws,{t:"left"});if(!r.members.some(p=>p.ws))r.emptyAt=Date.now();bc(r);return}
else if(m.t=="caisse"){const G=room.G;if(G&&G.ask&&G.ask[ws.id])G.ask[ws.id](!!m.v);return}
else if(m.t=="chat"){const me=room.members.find(p=>p.id==ws.id),tx=String(m.text||"").replace(/[\u0000-\u001f]/g," ").trim().slice(0,200);
if(!me||!tx)return;const now=Date.now();if(now-(me.lc||0)<700)return;me.lc=now;
const msg={n:me.n,who:pub(room,me.id),tx,ts:now};(room.chat=room.chat||[]).push(msg);if(room.chat.length>40)room.chat.shift();
for(const p of room.members)if(p.ws&&p.ws.readyState==1)send(p.ws,{t:"chat",m:msg});return}
else if(m.t=="act"){const G=room.G;if(room.act&&G&&G.cur&&G.cur.id==ws.id&&m.turn==G.turn)room.act(m.v=="tap"?"tap":"pass");return}
else if(m.t=="next"&&ws.id==room.hostId&&room.next){room.next();return}
if(room&&room.open&&room.ph=="lobby")maybeStart(room);
bc(room);if(ws.needHist&&room){ws.needHist=0;sendHist(ws,room)}});
ws.on("close",()=>{const r=ws.room;if(!r)return;
const me=r.members.find(p=>p.id==ws.id);
if(!me||me.ws!==ws)return;
me.ws=null;me.off=Date.now();if(r.ph!="lobby")me.gone=1;
if(!r.members.some(p=>p.ws))r.emptyAt=Date.now();
bc(r)});
});
setInterval(()=>wss.clients.forEach(c=>{if(!c.alive){c.terminate();return}c.alive=false;if(c.readyState==1)c.ping()}),30000);
setInterval(()=>{const now=Date.now();for(const c in ROOMS){const r=ROOMS[c];
if(r.open&&r.emptyAt&&now-r.emptyAt>120000){r.expired=1;newOpen();continue}
if(!r.open&&r.emptyAt&&now-r.emptyAt>600000){r.expired=1;delete ROOMS[c];continue}
if(r.ph=="lobby"){const n=r.members.length;r.members=r.members.filter(p=>p.bot||p.ws||p.id==r.creator||now-(p.off||now)<120000);if(r.members.length!=n)bc(r)}
const hm=r.members.find(p=>p.id==r.hostId);
if(hm&&hm.off&&now-hm.off>90000){const h=r.members.find(p=>p.ws&&p.ws.readyState==1);if(h){r.hostId=h.id;bc(r)}}}},30000);
srv.listen(process.env.PORT||3000,()=>console.log("Serveur prêt"));
