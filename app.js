(() => {
const $=id=>document.getElementById(id);
const state={name:"Player",team:"blue",room:"",peer:null,host:false,conn:null,connections:[],players:{},target:null,health:100,score:0,playing:false,practice:false,practiceHits:0,endsAt:0,lastFire:0,stream:null,scanTimer:null,targetTimer:null};
const roomCode=()=>Math.random().toString(36).slice(2,8).toUpperCase();
const id=()=>Math.random().toString(36).slice(2,9);
function say(msg){const f=$("feed");f.innerHTML=`<div>${new Date().toLocaleTimeString()} — ${escapeHtml(msg)}</div>`+f.innerHTML;}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function setConnected(v){$("connection").textContent=v?"CONNECTED":"OFFLINE";$("connection").style.color=v?"#70ffc1":"#ff9caf";}
function myId(){return state.peer?.id||"local";}
function badgeValue(pid,name,team){return `NEONTAG:${state.room}:${pid}:${encodeURIComponent(name)}:${team}`;}
function drawBadge(){if(!window.QRCode)return;QRCode.toCanvas($("badgeCanvas"),badgeValue(myId(),state.name,state.team),{width:164,margin:1},e=>e&&say("Badge generation failed."));}
function updatePlayers(){const p=Object.values(state.players);$("players").innerHTML=p.length?p.map(x=>`<div class="player"><span>${escapeHtml(x.name)} <small style="color:${x.team==="red"?"#ff6b88":"#65b4ff"}">● ${x.team.toUpperCase()}</small></span><b>${x.health??100} HP</b></div>`).join(""):"<div class='muted'>Waiting for players…</div>";}
function packet(type,data={}){return {type,data,from:myId()};}
function sendHost(type,data){if(state.host){handleHost(packet(type,data),null);return;}state.conn?.send(packet(type,data));}
function broadcast(message){for(const c of state.connections)if(c.open)c.send(message);if(state.conn?.open)state.conn.send(message);}
function announce(){const msg=packet("state",{players:state.players,playing:state.playing,endsAt:state.endsAt});broadcast(msg);updatePlayers();}
function handleHost(msg,conn){
 if(!msg)return;const d=msg.data||{};
 if(msg.type==="hello"){state.players[msg.from]={id:msg.from,name:d.name,team:d.team,health:100,score:0};if(conn&&!state.connections.includes(conn))state.connections.push(conn);conn?.send(packet("welcome",{room:state.room,players:state.players,playing:state.playing}));announce();say(`${d.name} joined.`);}
 if(msg.type==="tag"){const shooter=state.players[msg.from],victim=state.players[d.target];if(!shooter||!victim||!state.playing||shooter.team===victim.team||victim.health<=0)return;victim.health=Math.max(0,victim.health-20);shooter.score=(shooter.score||0)+10;broadcast(packet("tagResult",{players:state.players,attacker:shooter.name,victim:victim.name,health:victim.health,score:shooter.score}));say(`${shooter.name} tagged ${victim.name}!`);announce();refreshStats();}
 if(msg.type==="leave"){delete state.players[msg.from];announce();}
}
function receive(msg){if(!msg)return;const d=msg.data||{};
 if(state.host){handleHost(msg,state.connections.find(c=>c.peer===msg.from));return;}
 if(msg.type==="welcome"||msg.type==="state"){state.players=d.players||state.players;state.playing=!!d.playing;state.endsAt=d.endsAt||state.endsAt;updatePlayers();refreshStats();}
 if(msg.type==="tagResult"){state.players=d.players||state.players;const me=state.players[myId()];if(me){state.health=me.health;state.score=me.score||0;}say(`${d.attacker} tagged ${d.victim}.`);refreshStats();}
 if(msg.type==="start"){state.playing=true;state.endsAt=d.endsAt;enterGame();}
}
function setupPeer(isHost){
 state.host=isHost;state.room=isHost?roomCode():$("roomInput").value.trim().toUpperCase();
 if(!/^[A-Z0-9]{6}$/.test(state.room)){alert("Enter a valid 6-character room code.");return;}
 const peerId=`neontag-${state.room.toLowerCase()}-${isHost?"host":id()}`;
 state.peer=new Peer(peerId);
 state.peer.on("open",pid=>{setConnected(true);state.players[pid]={id:pid,name:state.name,team:state.team,health:100,score:0};drawBadge();$("roomLabel").textContent=`ROOM CODE: ${state.room}`;$("start").classList.toggle("hidden",!isHost);say(isHost?"Room created. Share the code with your friend.":"Connecting to room…");if(!isHost){const c=state.peer.connect(`neontag-${state.room.toLowerCase()}-host`,{reliable:true});state.conn=c;wire(c);}});
 state.peer.on("connection",c=>wire(c));
 state.peer.on("error",e=>{say(`Connection error: ${e.type}. Check internet and room code.`);setConnected(false);});
}
function wire(c){c.on("open",()=>{if(!state.host)c.send(packet("hello",{name:state.name,team:state.team}));else state.connections.push(c);setConnected(true);});c.on("data",receive);c.on("close",()=>{setConnected(false);});}
$("create").onclick=()=>{state.name=$("playerName").value.trim()||"Player";state.team=$("team").value;setupPeer(true);};
$("joinToggle").onclick=()=>$("joinBox").classList.toggle("hidden");
$("join").onclick=()=>{state.name=$("playerName").value.trim()||"Player";state.team=$("team").value;setupPeer(false);};
$("copyRoom").onclick=async()=>{if(!state.room)return;try{await navigator.clipboard.writeText(state.room);say("Room code copied.");}catch{alert(`Room code: ${state.room}`);}};
$("start").onclick=()=>{if(Object.keys(state.players).length<2){alert("Wait for at least one friend to join.");return;}state.playing=true;state.endsAt=Date.now()+180000;broadcast(packet("start",{endsAt:state.endsAt}));enterGame();announce();};
$("practice").onclick=()=>startPractice();
async function startPractice(){
 state.practice=true;state.practiceHits=0;state.playing=true;state.health=100;state.score=0;state.endsAt=Date.now()+60000;
 $("setup").classList.add("hidden");$("lobby").classList.add("hidden");$("game").classList.remove("hidden");$("stats").classList.remove("hidden");$("logCard").classList.remove("hidden");
 $("teamLabel").textContent="SOLO PRACTICE";$("targetLabel").textContent="VIRTUAL TARGET";$("matchMessage").textContent="Tap TAG when the virtual target appears. No other player is needed.";
 $("practiceTarget").classList.remove("hidden");$("aimControls").classList.remove("hidden");resetAim();setAimStatus("Drag your finger in the play area to move the cyan reticle. The yellow target will stay still.");
 try{state.stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"}},audio:false});$("camera").srcObject=state.stream;}catch(e){$("matchMessage").textContent="Camera unavailable; practice continues with the dark game background.";}
 spawnPracticeTarget();refreshStats();startTimer();say("Solo target practice started — 60 seconds.");
}
function spawnPracticeTarget(){
 if(!state.practice||!state.playing)return;
 const el=$("practiceTarget");
 el.style.left="50%";
 el.style.top="32%";
 el.classList.remove("hidden");
 clearTimeout(state.targetTimer);
}
async function enterGame(){ $("setup").classList.add("hidden");$("game").classList.remove("hidden");$("aimControls").classList.remove("hidden");$("stats").classList.remove("hidden");$("logCard").classList.remove("hidden");$("teamLabel").textContent=state.team.toUpperCase()+" TEAM";try{state.stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"}},audio:false});$("camera").srcObject=state.stream;startScan();}catch(e){$("matchMessage").textContent="Camera unavailable. Allow camera permission and use HTTPS.";say("Camera permission is required for QR target scanning.");}refreshStats();startTimer();}
function startScan(){const v=$("camera"),canvas=document.createElement("canvas"),ctx=canvas.getContext("2d",{willReadFrequently:true});state.scanTimer=setInterval(()=>{if(v.readyState!==v.HAVE_ENOUGH_DATA)return;canvas.width=v.videoWidth;canvas.height=v.videoHeight;ctx.drawImage(v,0,0,canvas.width,canvas.height);const img=ctx.getImageData(0,0,canvas.width,canvas.height);const code=window.jsQR?.(img.data,img.width,img.height,{inversionAttempts:"dontInvert"});if(code?.data?.startsWith("NEONTAG:")){const a=code.data.split(":");if(a[1]===state.room){state.target={id:a[2],name:decodeURIComponent(a[3]),team:a[4]};$("targetLabel").textContent="TARGET: "+state.target.name.toUpperCase();}}},350);}
$("fire").onclick=()=>{if(!state.playing)return;if(state.practice){if(Date.now()-state.lastFire<450)return;state.lastFire=Date.now();const el=$("practiceTarget");if(!el.classList.contains("hidden")){const a=el.getBoundingClientRect(),r=document.querySelector(".reticle").getBoundingClientRect();const ax=a.left+a.width/2,ay=a.top+a.height/2,rx=r.left+r.width/2,ry=r.top+r.height/2;if(Math.hypot(ax-rx,ay-ry)>48){say("Move the cyan reticle over the yellow target, then tap TAG.");return;}state.practiceHits++;state.score=state.practiceHits*10;el.classList.add("hidden");say("Target tagged! +10 points.");clearTimeout(state.targetTimer);state.targetTimer=setTimeout(spawnPracticeTarget,350);}else{say("Miss — wait for the next target.");}refreshStats();return;}if(!state.target){say("Scan your opponent's QR badge first.");return;}if(state.target.team===state.team){say("Friendly fire is disabled.");return;}if(Date.now()-state.lastFire<700)return;state.lastFire=Date.now();refreshStats();sendHost("tag",{target:state.target.id});say("Tag registered.");};

function refreshStats(){const me=state.players[myId()];if(me){state.health=me.health??state.health;state.score=me.score??state.score;}$("healthLabel").textContent="HEALTH "+state.health;$("scoreLabel").textContent="SCORE "+state.score;$("ammoLabel").textContent="TAG READY";$("myHealth").textContent=state.health;$("myScore").textContent=state.score;}
function startTimer(){const t=setInterval(()=>{if(!state.playing){clearInterval(t);return;}const left=Math.max(0,Math.ceil((state.endsAt-Date.now())/1000));$("timeLeft").textContent=left;if(left===0){state.playing=false;$("matchMessage").textContent=state.practice?"PRACTICE COMPLETE — SCORE "+state.score:"MATCH OVER";$("practiceTarget").classList.add("hidden");clearTimeout(state.targetTimer);say(state.practice?"Practice complete.":"Match over.");clearInterval(t);}},500);}
function setAimStatus(message){const el=$("aimStatus");if(el)el.textContent=message;}
function resetAim(){
 const hud=document.querySelector(".hud");
 const reticle=document.querySelector(".reticle");
 if(!hud||!reticle)return;
 reticle.style.left="50%";
 reticle.style.top="48%";
 setAimStatus("Reticle centered. Drag your finger in the play area to aim.");
}
const aimPad=$("aimPad");
let activeAimPointer=null;
function moveReticleToPointer(e){
 const hud=document.querySelector(".hud");
 const reticle=document.querySelector(".reticle");
 if(!hud||!reticle)return;
 const bounds=hud.getBoundingClientRect();
 const x=Math.max(36,Math.min(bounds.width-36,e.clientX-bounds.left));
 const y=Math.max(80,Math.min(bounds.height-145,e.clientY-bounds.top));
 reticle.style.left=x+"px";
 reticle.style.top=y+"px";
}
aimPad.addEventListener("pointerdown",e=>{
 e.preventDefault();
 activeAimPointer=e.pointerId;
 aimPad.setPointerCapture(e.pointerId);
 moveReticleToPointer(e);
 setAimStatus("Aiming with touch. Keep dragging to move the reticle.");
});
aimPad.addEventListener("pointermove",e=>{
 if(activeAimPointer!==e.pointerId)return;
 e.preventDefault();
 moveReticleToPointer(e);
});
function stopAimPointer(e){
 if(activeAimPointer===e.pointerId)activeAimPointer=null;
}
aimPad.addEventListener("pointerup",stopAimPointer);
aimPad.addEventListener("pointercancel",stopAimPointer);
$("resetAim").onclick=resetAim;

window.addEventListener("beforeunload",()=>{if(state.stream)state.stream.getTracks().forEach(t=>t.stop());if(state.peer)state.peer.destroy();});
drawBadge();
})();