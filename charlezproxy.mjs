// CHARLEZPROXY - one file: installer + server + site
// Run:  node charlezproxy.mjs      (Node 22+)
// On first run it installs everything it needs by itself.
import { execSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import http from "node:http";

const DIR = dirname(fileURLToPath(import.meta.url));
const run = (cmd) => execSync(cmd, { cwd: DIR, stdio: "inherit" });
const hasPnpm = () => { try { execSync("pnpm -v", { stdio: "ignore" }); return true; } catch { return false; } };

// ---- Self-install ----
const need = ["express", "@mercuryworkshop/proxy-bootstrap"];
if (need.some((p) => !existsSync(join(DIR, "node_modules", p)))) {
	console.log("First run: installing packages...");
	const add = hasPnpm() ? "pnpm add" : "npm install";
	run(`${add} ${need.join(" ")}`);
}
// Scramjet package pinned as requested (extra; bootstrap also fetches its own build).
if (!existsSync(join(DIR, "node_modules", "@mercuryworkshop", "scramjet"))) {
	try {
		run(`${hasPnpm() ? "pnpm add" : "npm install"} @mercuryworkshop/scramjet@2.0.0-alpha`);
	} catch {
		console.warn("Could not install @mercuryworkshop/scramjet@2.0.0-alpha (version may not exist). Continuing with bootstrap's own copy.");
	}
}

const express = (await import("express")).default;
const { bootstrap } = await import("@mercuryworkshop/proxy-bootstrap");

const PAGE = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>CHARLEZPROXY</title>
<script src="/bootstrap-init.js"></script>
<style>
:root{--bg:#0a0d14;--panel:#121826;--line:#232c42;--tx:#e8ecf8;--mu:#8793b3;--ac:#3de0c0;--ac2:#ff6b9a}
*{box-sizing:border-box;margin:0}
body{background:var(--bg);color:var(--tx);font:16px/1.5 "Trebuchet MS",system-ui,sans-serif;min-height:100vh}
header{display:flex;align-items:center;justify-content:space-between;padding:16px 22px;border-bottom:1px solid var(--line);flex-wrap:wrap;gap:10px}
.logo{font:800 22px/1 "Arial Black",Impact,sans-serif;letter-spacing:1px}
.logo i{font-style:normal;color:var(--ac)}
nav{display:flex;gap:6px}
nav button,.chip,.go{font:inherit;border:1px solid var(--line);background:var(--panel);color:var(--tx);padding:8px 16px;border-radius:999px;cursor:pointer}
nav button.on,.chip.on{background:var(--ac);color:#04110e;border-color:var(--ac);font-weight:700}
button:focus-visible,input:focus-visible{outline:2px solid var(--ac2);outline-offset:2px}
main{max-width:980px;margin:0 auto;padding:28px 18px 60px}
.hero{padding:56px 0 30px;text-align:center}
.hero h1{font:800 clamp(40px,9vw,84px)/1 "Arial Black",Impact,sans-serif;letter-spacing:-1px}
.hero h1 span{color:var(--ac)}
.hero p{color:var(--mu);margin:12px 0 26px}
.bar{display:flex;max-width:640px;margin:0 auto;border:1px solid var(--line);background:var(--panel);border-radius:999px;padding:5px}
.bar input{flex:1;background:none;border:0;color:var(--tx);font:inherit;padding:10px 16px;min-width:0}
.bar input:focus-visible{outline:none}
.go{background:var(--ac);color:#04110e;border-color:var(--ac);font-weight:700}
.quick{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:20px}
.note{max-width:640px;margin:22px auto 0;padding:12px 16px;border:1px dashed var(--ac2);border-radius:12px;color:var(--mu);font-size:14px}
#frameWrap{display:none;margin-top:22px}
#frameWrap iframe{width:100%;height:70vh;border:1px solid var(--line);border-radius:12px;background:#fff}
.tools{display:flex;gap:10px;flex-wrap:wrap;margin:6px 0 20px}
.tools input{flex:1;min-width:160px;background:var(--panel);border:1px solid var(--line);color:var(--tx);padding:9px 16px;border-radius:999px;font:inherit}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px}
.g{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:18px 12px;text-align:center;cursor:pointer;color:var(--tx);font:inherit}
.g:hover{border-color:var(--ac)}
.g b{display:block;font-size:34px}
.g small{color:var(--mu)}
#modal{position:fixed;inset:0;background:rgba(5,7,12,.92);display:none;flex-direction:column;align-items:center;padding:20px;overflow:auto;z-index:9}
#modal.open{display:flex}
#modal h2{margin-bottom:6px}
.hud{color:var(--mu);margin:6px 0 10px;min-height:24px;text-align:center}
canvas{max-width:100%;background:#05070c;border:1px solid var(--line);border-radius:10px;touch-action:none}
.x{align-self:flex-end}
.ttt{display:grid;grid-template-columns:repeat(3,90px);gap:6px}
.ttt button,.mem button{height:90px;font-size:38px;background:var(--panel);border:1px solid var(--line);color:var(--tx);border-radius:10px;cursor:pointer}
.mem{display:grid;grid-template-columns:repeat(4,72px);gap:8px}
.mem button{height:72px;font-size:30px}
.big{font-size:90px;background:none;border:0;cursor:pointer;user-select:none}
.hide{display:none!important}
@media(prefers-reduced-motion:no-preference){.g{transition:border-color .15s}}
</style>
</head>
<body>
<header>
  <div class="logo">CHARLEZ<i>PROXY</i></div>
  <nav><button id="t-home" class="on">Browse</button><button id="t-games">Games</button></nav>
</header>
<main>
<section id="home">
  <div class="hero">
    <h1>CHARLEZ<span>PROXY</span></h1>
    <p>Type a site or search anything.</p>
    <form class="bar" id="f"><input id="q" placeholder="Search or enter a website" autocomplete="off"><button class="go">Go</button></form>
    <div class="quick" id="quick"></div>
    <div class="note" id="note">Starting the proxy engine. If this message stays, make sure the site is served over HTTPS and the Node server is running.</div>
  </div>
  <div id="frameWrap"><iframe id="sj-frame" title="CHARLEZPROXY browser" allow="fullscreen"></iframe></div>
</section>

<section id="gamesPage" class="hide">
  <div class="tools"><input id="gs" placeholder="Search games"><span id="cats"></span></div>
  <div class="grid" id="grid"></div>
</section>
</main>

<div id="modal"><button class="chip x" id="close">Close</button><h2 id="gt"></h2><div class="hud" id="hud"></div><div id="stage"></div></div>

<script>
/* ===== SETTINGS ===== */

/* ===== BROWSE ===== */
const $ = id => document.getElementById(id);
const quick = [["Google","google.com"],["YouTube","youtube.com"],["Wikipedia","wikipedia.org"],["Reddit","reddit.com"],["Discord","discord.com"],["Spotify","spotify.com"]];
quick.forEach(([n,u])=>{const b=document.createElement("button");b.className="chip";b.textContent=n;b.onclick=()=>go(u);$("quick").appendChild(b)});
function go(v){
  v=(v||"").trim(); if(!v) return;
  const isUrl=/^(https?:\\/\\/)?([\\w-]+\\.)+[a-z]{2,}(\\/.*)?$/i.test(v);
  const target=isUrl?(/^https?:\\/\\//i.test(v)?v:"https://"+v):"https://duckduckgo.com/?q="+encodeURIComponent(v);
  if(!window.sjFrame){$("note").classList.remove("hide");return}
  $("frameWrap").style.display="block";
  window.sjFrame.go(target);
}
$("f").onsubmit=e=>{e.preventDefault();go($("q").value)};

/* ===== TABS ===== */
function tab(g){$("home").classList.toggle("hide",g);$("gamesPage").classList.toggle("hide",!g);$("t-home").classList.toggle("on",!g);$("t-games").classList.toggle("on",g)}
$("t-home").onclick=()=>tab(false);$("t-games").onclick=()=>tab(true);

/* ===== GAME HELPERS ===== */
const rnd=n=>Math.floor(Math.random()*n);
let stopFn=null;
function cv(el,w,h){const c=document.createElement("canvas");c.width=w;c.height=h;el.appendChild(c);return c}
function loop(fn){let id,on=true;const t=()=>{if(!on)return;fn();id=requestAnimationFrame(t)};t();return()=>{on=false;cancelAnimationFrame(id)}}
function ptrY(c,e){const r=c.getBoundingClientRect(),p=e.touches?e.touches[0]:e;return(p.clientY-r.top)*c.height/r.height}
function ptrX(c,e){const r=c.getBoundingClientRect(),p=e.touches?e.touches[0]:e;return(p.clientX-r.left)*c.width/r.width}
const hud=t=>$("hud").textContent=t;

/* ===== GAMES ===== */
function snake(el){
  const c=cv(el,360,360),x=c.getContext("2d");let s,d,f,sc,dead,nd;
  const reset=()=>{s=[{x:9,y:9}];d={x:1,y:0};nd=d;f={x:5,y:5};sc=0;dead=false;hud("Arrow keys or swipe")};reset();
  const dir=(a,b)=>{if(!(a==-d.x&&b==-d.y))nd={x:a,y:b}};
  const key=e=>{const m={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0],w:[0,-1],s:[0,1],a:[-1,0],d:[1,0]}[e.key];if(m){dir(...m);e.preventDefault()}};
  addEventListener("keydown",key);
  let sx,sy;c.ontouchstart=e=>{sx=e.touches[0].clientX;sy=e.touches[0].clientY};
  c.ontouchend=e=>{const dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy;if(Math.abs(dx)>Math.abs(dy))dir(Math.sign(dx),0);else dir(0,Math.sign(dy))};
  c.onclick=()=>dead&&reset();
  const t=setInterval(()=>{
    if(dead)return;d=nd;const h={x:s[0].x+d.x,y:s[0].y+d.y};
    if(h.x<0||h.y<0||h.x>17||h.y>17||s.some(p=>p.x==h.x&&p.y==h.y)){dead=true;hud("Game over, score "+sc+". Click to retry.");return}
    s.unshift(h);if(h.x==f.x&&h.y==f.y){sc++;f={x:rnd(18),y:rnd(18)};hud("Score "+sc)}else s.pop();
    x.fillStyle="#05070c";x.fillRect(0,0,360,360);x.fillStyle="#ff6b9a";x.fillRect(f.x*20+2,f.y*20+2,16,16);
    x.fillStyle="#3de0c0";s.forEach(p=>x.fillRect(p.x*20+1,p.y*20+1,18,18));
  },110);
  return()=>{clearInterval(t);removeEventListener("keydown",key)};
}
function pong(el){
  const c=cv(el,480,320),x=c.getContext("2d");let py=130,ay=130,b,a=0,p=0;
  const srv=()=>{b={x:240,y:160,vx:(Math.random()<.5?-1:1)*4,vy:(Math.random()-.5)*5}};srv();
  c.onmousemove=c.ontouchmove=e=>{py=ptrY(c,e)-30;e.preventDefault&&e.preventDefault()};
  hud("Move your mouse or finger");
  return loop(()=>{
    b.x+=b.vx;b.y+=b.vy;if(b.y<0||b.y>320)b.vy*=-1;
    ay+=Math.max(-3.2,Math.min(3.2,b.y-30-ay));
    if(b.x<20&&b.y>py&&b.y<py+60&&b.vx<0){b.vx*=-1.06;b.vy+=(b.y-py-30)/8}
    if(b.x>460&&b.y>ay&&b.y<ay+60&&b.vx>0){b.vx*=-1.06;b.vy+=(b.y-ay-30)/10}
    if(b.x<0){a++;srv()}if(b.x>480){p++;srv()}
    x.fillStyle="#05070c";x.fillRect(0,0,480,320);x.fillStyle="#3de0c0";x.fillRect(8,py,8,60);
    x.fillStyle="#ff6b9a";x.fillRect(464,ay,8,60);x.fillStyle="#fff";x.fillRect(b.x-5,b.y-5,10,10);
    x.font="24px sans-serif";x.fillText(p+"   "+a,222,30);
  });
}
function breakout(el){
  const c=cv(el,480,360),x=c.getContext("2d");let px=200,b,br,sc,live;
  const reset=()=>{b={x:240,y:260,vx:3,vy:-4};br=[];for(let r=0;r<5;r++)for(let i=0;i<8;i++)br.push({x:i*60+4,y:r*22+30,on:1});sc=0;live=true;hud("Move to bounce the ball")};reset();
  c.onmousemove=c.ontouchmove=e=>{px=ptrX(c,e)-40};c.onclick=()=>live||reset();
  const k=e=>{if(e.key=="ArrowLeft")px-=30;if(e.key=="ArrowRight")px+=30};addEventListener("keydown",k);
  const st=loop(()=>{
    x.fillStyle="#05070c";x.fillRect(0,0,480,360);
    if(live){b.x+=b.vx;b.y+=b.vy;if(b.x<0||b.x>480)b.vx*=-1;if(b.y<0)b.vy*=-1;
      if(b.y>340&&b.y<352&&b.x>px&&b.x<px+80&&b.vy>0){b.vy*=-1;b.vx=(b.x-px-40)/10}
      if(b.y>360){live=false;hud("Game over, score "+sc+". Click to retry.")}
      br.forEach(r=>{if(r.on&&b.x>r.x&&b.x<r.x+56&&b.y>r.y&&b.y<r.y+18){r.on=0;b.vy*=-1;sc++;hud("Score "+sc)}});
      if(br.every(r=>!r.on)){live=false;hud("You cleared it!")}}
    br.forEach((r,i)=>{if(r.on){x.fillStyle=\`hsl(\${i*9+160},70%,55%)\`;x.fillRect(r.x,r.y,56,18)}});
    x.fillStyle="#3de0c0";x.fillRect(px,345,80,10);x.fillStyle="#fff";x.beginPath();x.arc(b.x,b.y,6,0,7);x.fill();
  });
  return()=>{st();removeEventListener("keydown",k)};
}
function flappy(el){
  const c=cv(el,320,440),x=c.getContext("2d");let y,v,pipes,sc,dead,n;
  const reset=()=>{y=200;v=0;pipes=[];sc=0;dead=false;n=0;hud("Click, tap or press space")};reset();
  const flap=()=>{dead?reset():v=-6.2};
  const k=e=>{if(e.code=="Space"){flap();e.preventDefault()}};addEventListener("keydown",k);c.onmousedown=flap;c.ontouchstart=e=>{flap();e.preventDefault()};
  const st=loop(()=>{
    x.fillStyle="#0e1630";x.fillRect(0,0,320,440);
    if(!dead){v+=.36;y+=v;if(++n%90==0)pipes.push({x:320,g:80+rnd(220),s:0});
      pipes.forEach(p=>{p.x-=2.4;if(!p.s&&p.x<60){p.s=1;sc++;hud("Score "+sc)}
        if(p.x<86&&p.x>34&&(y<p.g||y>p.g+120))dead=true});
      if(y>430||y<0)dead=true;if(dead)hud("Game over, score "+sc+". Tap to retry.")}
    x.fillStyle="#3de0c0";pipes.forEach(p=>{x.fillRect(p.x,0,50,p.g);x.fillRect(p.x,p.g+120,50,440)});
    x.fillStyle="#ff6b9a";x.beginPath();x.arc(60,y,13,0,7);x.fill();
  });
  return()=>{st();removeEventListener("keydown",k)};
}
function ttt(el){
  const w=document.createElement("div");w.className="ttt";el.appendChild(w);let B,over;
  const L=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  const win=(b,m)=>L.some(l=>l.every(i=>b[i]==m));
  const draw=()=>{w.innerHTML="";B.forEach((v,i)=>{const b=document.createElement("button");b.textContent=v;b.onclick=()=>play(i);w.appendChild(b)})};
  const reset=()=>{B=Array(9).fill("");over=false;hud("You are X");draw()};
  const best=()=>{for(const m of["O","X"])for(let i=0;i<9;i++)if(!B[i]){B[i]=m;const ok=win(B,m);B[i]="";if(ok)return i}
    if(!B[4])return 4;const e=B.map((v,i)=>v?-1:i).filter(i=>i>=0);return e[rnd(e.length)]};
  function play(i){
    if(over){reset();return}if(B[i])return;B[i]="X";
    if(win(B,"X")){over=true;hud("You win! Tap to restart.")}
    else if(B.every(v=>v)){over=true;hud("Draw. Tap to restart.")}
    else{B[best()]="O";if(win(B,"O")){over=true;hud("CPU wins. Tap to restart.")}else if(B.every(v=>v)){over=true;hud("Draw. Tap to restart.")}}
    draw();
  }
  reset();return()=>{};
}
function memory(el){
  const w=document.createElement("div");w.className="mem";el.appendChild(w);
  const E=["🍕","🚀","🎸","🐙","🌵","🍩","👾","⚡"];let cards,open=[],done=0,mv=0,lock=false;
  cards=[...E,...E].sort(()=>Math.random()-.5);
  cards.forEach((e,i)=>{const b=document.createElement("button");b.textContent="?";w.appendChild(b);
    b.onclick=()=>{if(lock||b.dataset.f||open.includes(b))return;b.textContent=e;open.push(b);
      if(open.length==2){mv++;const[a,c]=open;if(a.textContent==c.textContent){a.dataset.f=c.dataset.f=1;done++;open=[];hud(done==8?"Solved in "+mv+" moves!":"Moves "+mv)}
        else{lock=true;setTimeout(()=>{open.forEach(o=>o.textContent="?");open=[];lock=false},700);hud("Moves "+mv)}}}});
  hud("Match all the pairs");return()=>{};
}
function clicker(el){
  const b=document.createElement("button");b.className="big";b.textContent="🍪";el.appendChild(b);
  const u=document.createElement("button");u.className="chip";el.appendChild(u);
  let n=0,per=1,cost=25,auto=0;
  const upd=()=>{hud(Math.floor(n)+" cookies  |  "+per+" per click  |  "+auto+" per second");u.textContent="Upgrade (+1 click, +1/sec) costs "+cost};
  b.onclick=()=>{n+=per;upd()};u.onclick=()=>{if(n>=cost){n-=cost;per++;auto++;cost=Math.round(cost*1.6);upd()}};
  const t=setInterval(()=>{n+=auto;upd()},1000);upd();return()=>clearInterval(t);
}
function reaction(el){
  const b=document.createElement("button");b.className="chip";b.style.cssText="width:300px;height:200px;font-size:22px";el.appendChild(b);
  let st=0,t0,to;const arm=()=>{st=1;b.style.background="#3a1020";b.textContent="Wait for green...";to=setTimeout(()=>{st=2;t0=performance.now();b.style.background="#0f6b55";b.textContent="CLICK!"},1000+rnd(3000))};
  b.onclick=()=>{if(st==0||st==3){arm()}else if(st==1){clearTimeout(to);st=3;b.textContent="Too early. Click to retry."}else{st=3;b.textContent=Math.round(performance.now()-t0)+" ms. Click to retry."}};
  b.textContent="Click to start";hud("How fast are you?");return()=>clearTimeout(to);
}

const GAMES=[
 {n:"Snake",i:"🐍",c:"Arcade",f:snake},{n:"Pong",i:"🏓",c:"Arcade",f:pong},
 {n:"Breakout",i:"🧱",c:"Arcade",f:breakout},{n:"Flappy Dot",i:"🐤",c:"Arcade",f:flappy},
 {n:"Tic-Tac-Toe",i:"❌",c:"Puzzle",f:ttt},{n:"Memory Match",i:"🧠",c:"Puzzle",f:memory},
 {n:"Cookie Clicker",i:"🍪",c:"Idle",f:clicker},{n:"Reaction Test",i:"⚡",c:"Puzzle",f:reaction}
];

/* ===== GAME LIST UI ===== */
let cat="All";
const cats=["All",...new Set(GAMES.map(g=>g.c))];
cats.forEach(c=>{const b=document.createElement("button");b.className="chip"+(c==cat?" on":"");b.textContent=c;
  b.onclick=()=>{cat=c;[...$("cats").children].forEach(x=>x.classList.toggle("on",x==b));render()};$("cats").appendChild(b);$("cats").style.cssText="display:flex;gap:6px;flex-wrap:wrap"});
function render(){
  const q=$("gs").value.toLowerCase();$("grid").innerHTML="";
  GAMES.filter(g=>(cat=="All"||g.c==cat)&&g.n.toLowerCase().includes(q)).forEach(g=>{
    const b=document.createElement("button");b.className="g";b.innerHTML="<b>"+g.i+"</b>"+g.n+"<br><small>"+g.c+"</small>";
    b.onclick=()=>open(g);$("grid").appendChild(b)});
}
$("gs").oninput=render;render();
function open(g){$("gt").textContent=g.n;$("stage").innerHTML="";hud("");$("modal").classList.add("open");stopFn=g.f($("stage"))}
$("close").onclick=()=>{stopFn&&stopFn();stopFn=null;$("stage").innerHTML="";$("modal").classList.remove("open")};
</script>
<script type="module">
const note=document.getElementById("note");
try{
  const controller=await initBootstrap();
  window.sjFrame=controller.createFrame(document.getElementById("sj-frame"),{plugins:[new $scramjetUtils.HttpCachePlugin()]});
  note.classList.add("hide");
}catch(e){note.textContent="Proxy failed to start: "+e.message;note.classList.remove("hide")}
</script>
</body>
</html>
`;

// Downloads Scramjet, controller, utils and transport on startup.
const { routeRequest, routeUpgrade } = await bootstrap();

const app = express();
app.use((req, res, next) => {
	if (routeRequest(req, res)) return;
	next();
});
app.get(["/", "/index.html"], (req, res) => {
	res.type("html").send(PAGE);
});

const server = http.createServer(app);
server.on("upgrade", routeUpgrade);

const PORT = process.env.PORT || 3030;
server.listen(PORT, () => console.log(`CHARLEZPROXY running on port ${PORT}`));
