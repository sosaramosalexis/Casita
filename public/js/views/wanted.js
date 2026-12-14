/* Wanted! — arcade-style port of the Super Mario 64 DS search mechanic.
   Casita artwork replaces the four original character portraits. */
import * as audio from "../audio.js";
import { store } from "../store.js";
import { t, confetti } from "../content.js";

export function wanted(app, content) {
  const animals=(content.animals||[]).filter(a=>a&&a.id);
  const roster=animals.slice().sort(()=>Math.random()-.5).slice(0,4);
  let score=0,seconds=10,level=1,ended=false,disposed=false,last=0,raf=0,timer=0,revealTimer=0,phase="reveal",mergeStart=0;
  let target=null,faces=[],W=0,H=0,dpr=1,images=new Map(),best=0;
  const root=document.createElement("section");
  root.className="view wanted-view wanted-arcade";
  root.innerHTML=
    '<header class="wanted-hud">'+
      '<div class="wanted-hud-score"><small>'+t("PUNTOS","SCORE")+'</small><strong id="wScore">0000</strong></div>'+
      '<div class="wanted-hud-time"><small>'+t("TIEMPO","TIME")+'</small><strong id="wTime">10</strong></div>'+
      '<div class="wanted-hud-level"><small>'+t("RÉCORD","BEST")+'</small><strong id="wBest">0000</strong></div>'+
    '</header>'+
    '<div class="wanted-upper">'+
      '<div class="wanted-poster"><span>'+t("SE BUSCA","WANTED")+'</span><img id="wTarget" draggable="false"><b id="wTargetName"></b></div>'+
      '<div class="wanted-level-label" id="wLevel">1</div>'+
    '</div>'+
    '<div class="wanted-playfield-wrap"><canvas id="wCanvas" aria-label="'+t("Multitud de animales. Encuentra el animal del cartel.","Crowd of animals. Find the animal on the poster.")+'"></canvas></div>'+
    '<div class="wanted-bottom"><span id="wMessage">'+t("¡Encuéntralo!","Find him!")+'</span><span>'+t("TOCA EL ROSTRO","TAP THE FACE")+'</span></div>';
  app.appendChild(root);
  const $=s=>root.querySelector(s),canvas=$("#wCanvas"),ctx=canvas.getContext("2d");
  try{best=Number(localStorage.getItem("casita-wanted-best")||0)||0;}catch(e){}
  $("#wBest").textContent=String(best).padStart(4,"0");
  const name=a=>store.lang()==="en"?(a.en||a.es):(a.es||a.en);
  function load(a){
    if(images.has(a.id))return images.get(a.id);
    const img=new Image();img.src="img/animals/"+a.id+".svg";images.set(a.id,img);return img;
  }
  roster.forEach(load);
  function rand(a,b){return a+Math.random()*(b-a);}
  function countForLevel(n){
    // Crowd grows in measured steps; later levels add more faces and motion.
    return Math.min(48,8+Math.floor((n-1)*1.65));
  }
  function resize(){
    const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;
    dpr=Math.min(2,window.devicePixelRatio||1);W=r.width;H=r.height;
    canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    if(faces.length)faces.forEach(f=>{f.x=Math.min(W-f.r,Math.max(f.r,f.x));f.y=Math.min(H-f.r,Math.max(f.r,f.y));});
  }

  function showReveal(first=false){
    phase="reveal";clearTimeout(revealTimer);
    let intro=root.querySelector(".wanted-reveal");
    if(!intro){intro=document.createElement("div");intro.className="wanted-reveal";root.appendChild(intro);}
    intro.innerHTML='<div class="wanted-reveal-card"><span class="wanted-reveal-kicker">'+t("SE BUSCA","WANTED")+'</span><div class="wanted-reveal-portrait"><img draggable="false" src="img/animals/'+target.id+'.svg"></div><strong>'+name(target)+'</strong><small>'+(first?t("¡MEMORIZA SU CARA!","MEMORIZE THIS FACE!"):t("¡NUEVO OBJETIVO!","NEW TARGET!"))+'</small><b>'+t("PREPÁRATE","GET READY")+'</b></div>';
    intro.classList.remove("is-leaving");
    revealTimer=setTimeout(()=>{if(disposed||ended)return;intro.classList.add("is-leaving");setTimeout(()=>{intro.remove();if(level>1&&level%5===0){beginMerge();}else{phase="hunt";$("#wMessage").textContent=t("¡Encuéntralo!","Find him!");}},220);},first?2200:1050);
  }
  function newRound(){
    if(disposed||ended)return;
    target=roster[Math.floor(Math.random()*roster.length)];
    const n=countForLevel(level),others=roster.filter(a=>a!==target);
    const speed=level<3?0:Math.min(1.25,0.16+level*.055);
    const r=Math.max(17,Math.min(35,Math.sqrt((W*H)/(n*5.2))));
    faces=[];
    const wantedIndex=Math.floor(Math.random()*n);
    // Each round gets several loose crowd clusters. A portion of the faces
    // are placed close together so they can obscure one another from the start.
    const clusterCount=Math.max(2,Math.min(5,Math.ceil(n/10)));
    const clusters=Array.from({length:clusterCount},()=>({x:rand(W*.18,W*.82),y:rand(H*.18,H*.82)}));
    const moveChance=level<3?0:Math.min(.78,.22+(level-3)*.045);
    for(let i=0;i<n;i++){
      const animal=i===wantedIndex?target:others[Math.floor(Math.random()*others.length)];
      const clustered=Math.random()<(n<12?.22:.42);
      const cluster=clusters[Math.floor(Math.random()*clusters.length)];
      const spread=clustered?r*rand(.12,1.05):0;
      let x=clustered?cluster.x+rand(-spread,spread):rand(r,W-r);
      let y=clustered?cluster.y+rand(-spread,spread):rand(r,H-r);
      x=Math.max(-r*.35,Math.min(W+r*.35,x));
      y=Math.max(-r*.35,Math.min(H+r*.35,y));
      const moving=speed>0&&Math.random()<moveChance;
      const angle=rand(0,Math.PI*2),v=moving?rand(speed*.55,speed*1.5):0;
      faces.push({animal,x,y,r,vx:Math.cos(angle)*v,vy:Math.sin(angle)*v,moving,phase:rand(0,7),wanted:i===wantedIndex,depth:Math.random()});
    }
    $("#wTarget").src="img/animals/"+target.id+".svg";
    $("#wTargetName").textContent=name(target);
    $("#wLevel").textContent=String(level).padStart(2,"0");
    $("#wMessage").textContent=t("¡Prepárate!","Get ready!");
    showReveal(level===1&&score===0);
  }

  function beginMerge(){
    phase="merge";mergeStart=performance.now();
    const cx=W/2,cy=H/2,step=Math.max(9,faces[0]?.r*.62||16);
    faces.forEach((f,i)=>{
      const angle=i*2.399963,ring=Math.floor(Math.sqrt(i));
      f.mergeX=cx+Math.cos(angle)*ring*step;
      f.mergeY=cy+Math.sin(angle)*ring*step*.72;
    });
    $("#wMessage").textContent=t("¡LA MULTITUD SE AGRUPA!","THE CROWD IS MERGING!");
  }
  function drawFace(f){
    const img=load(f.animal);
    ctx.save();
    ctx.translate(f.x,f.y);
    ctx.rotate(Math.sin(f.phase)*.035);
    // DS-like compact circular portrait tokens; overlap is intentional.
    ctx.beginPath();ctx.arc(0,0,f.r,0,Math.PI*2);ctx.fillStyle="#f7e8c6";ctx.fill();
    ctx.lineWidth=Math.max(2,f.r*.09);ctx.strokeStyle="#473a30";ctx.stroke();
    ctx.save();ctx.beginPath();ctx.arc(0,0,f.r*.88,0,Math.PI*2);ctx.clip();
    if(img.complete&&img.naturalWidth)ctx.drawImage(img,-f.r*.9,-f.r*.9,f.r*1.8,f.r*1.8);
    ctx.restore();ctx.restore();
  }
  function frame(ts){
    if(disposed||ended)return;
    const dt=Math.min(34,ts-(last||ts));last=ts;
    ctx.clearRect(0,0,W,H);
    ctx.fillStyle="#d8e9bd";ctx.fillRect(0,0,W,H);
    // A subtle paper grain and irregular speckles, not a clean card grid.
    ctx.globalAlpha=.11;ctx.fillStyle="#786b50";
    for(let i=0;i<55;i++){const x=(i*83+ts*.008)%W,y=(i*47)%H;ctx.fillRect(x,y,1.5,1.5);}
    ctx.globalAlpha=1;
    for(const f of faces){
      f.phase+=dt*.001;
      if(phase==="merge"){
        const p=Math.min(1,(ts-mergeStart)/720),ease=1-Math.pow(1-p,3);
        f.x+=(f.mergeX-f.x)*ease*.22;f.y+=(f.mergeY-f.y)*ease*.22;
      }
      if(f.moving){
        // Only selected portraits move. Each travels beyond the boundary
        // and re-enters from the opposite side without bouncing.
        f.x+=f.vx*dt;f.y+=f.vy*dt;
        if(f.x < -f.r) f.x = W + f.r;
        else if(f.x > W + f.r) f.x = -f.r;
        if(f.y < -f.r) f.y = H + f.r;
        else if(f.y > H + f.r) f.y = -f.r;
        f.vx+=rand(-.00022,.00022)*dt;f.vy+=rand(-.00022,.00022)*dt;
        const max=.18+level*.045,mag=Math.hypot(f.vx,f.vy);
        if(mag>max){f.vx=f.vx/mag*max;f.vy=f.vy/mag*max;}
      }
    }
    // Draw in changing depth order so faces pass in front of / behind others.
    faces.slice().sort((a,b)=>a.y-b.y).forEach(drawFace);
    if(phase==="merge"&&ts-mergeStart>=720){phase="hunt";$("#wMessage").textContent=t("¡Encuéntralo!","Find him!");}
    raf=requestAnimationFrame(frame);
  }
  function finish(){
    if(ended)return;ended=true;phase="ended";clearTimeout(revealTimer);clearInterval(timer);cancelAnimationFrame(raf);
    // Mark the target's true location, even if its face is partially obscured.
    const f=faces.find(x=>x.wanted);
    if(f){ctx.save();ctx.beginPath();ctx.arc(f.x,f.y,f.r+5,0,Math.PI*2);ctx.strokeStyle="#f0a52c";ctx.lineWidth=5;ctx.stroke();ctx.restore();}
    $("#wMessage").textContent=t("TIEMPO AGOTADO — ¡Ahí estaba!","TIME UP — There he was!");
    const panel=document.createElement("div");
    panel.className="wanted-gameover";
    panel.innerHTML='<div class="wanted-gameover-panel"><strong>GAME OVER</strong><span>'+t("PUNTUACIÓN","SCORE")+'</span><b>'+String(score).padStart(4,"0")+'</b><button type="button">'+t("JUGAR OTRA VEZ","PLAY AGAIN")+'</button></div>';
    root.appendChild(panel);
    panel.querySelector("button").addEventListener("click",()=>{
      panel.remove();ended=false;phase="reveal";score=0;seconds=10;level=1;last=0;
      $("#wScore").textContent="0000";$("#wTime").textContent="10";
      newRound();timer=setInterval(()=>{if(disposed||ended||phase!=="hunt")return;seconds=Math.max(0,seconds-1);$("#wTime").textContent=seconds;if(seconds<=0)finish();},1000);
      raf=requestAnimationFrame(frame);
    });
  }
  function hit(x,y){
    if(ended||phase!=="hunt")return;
    // Test the wanted face first. The DS game accepts a tap on its position
    // even when another portrait is drawn over it.
    const wanted=faces.find(f=>f.wanted);
    if(wanted&&Math.hypot(x-wanted.x,y-wanted.y)<=wanted.r*1.02){
      score=Math.min(9999,score+1);
      seconds=Math.min(50,seconds+5);
      $("#wScore").textContent=String(score).padStart(4,"0");
      $("#wTime").textContent=seconds;
      if(score>best){best=score;try{localStorage.setItem("casita-wanted-best",String(best));}catch(e){}$("#wBest").textContent=String(best).padStart(4,"0");}
      audio.playTone(659.25,0,.12);
      if(score<9999)level++;
      newRound();
      return;
    }
    // Any other face is a penalty; determine face under the stylus from front to back.
    const hitFace=faces.slice().sort((a,b)=>b.y-a.y).find(f=>Math.hypot(x-f.x,y-f.y)<=f.r);
    if(hitFace){
      seconds=Math.max(0,seconds-10);$("#wTime").textContent=seconds;
      audio.playTone(164.81,0,.18);
      $("#wMessage").textContent=t("¡Fallaste! −10 segundos","Wrong! −10 seconds");
      if(seconds<=0)finish();
    }
  }
  function pointer(e){
    const r=canvas.getBoundingClientRect();
    const x=(e.clientX-r.left),y=(e.clientY-r.top);
    hit(x,y);
  }
  canvas.addEventListener("pointerdown",pointer);
  resize();window.addEventListener("resize",resize);
  newRound();
  timer=setInterval(()=>{
    if(disposed||ended||phase!=="hunt")return;
    seconds=Math.max(0,seconds-1);$("#wTime").textContent=seconds;
    if(seconds<=0)finish();
  },1000);
  raf=requestAnimationFrame(frame);
  return {cleanup(){disposed=true;clearTimeout(revealTimer);clearInterval(timer);cancelAnimationFrame(raf);window.removeEventListener("resize",resize);canvas.removeEventListener("pointerdown",pointer);}};
}
