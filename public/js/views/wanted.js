/* Wanted! — Casita animal port of the SM64 DS search-and-tap minigame. */
import * as audio from "../audio.js";
import { store } from "../store.js";
import { t, confetti } from "../content.js";

export function wanted(app, content) {
  const all=(content.animals||[]).filter(a=>a&&a.id);
  const preferred=["leon","perro","gato","vaca","cerdo","oveja","gallina","pato","pajaro","coqui","elefante","cebra","mono","buho","lobo","zorro","ballena","delfin","gaviota","pinguino","foca","osopolar"];
  const pool=preferred.map(id=>all.find(a=>a.id===id)).filter(Boolean);
  if(pool.length<4){
    const fallback=all.filter(a=>!pool.some(p=>p.id===a.id));
    pool.push(...fallback);
  }
  let roster=[],target=null,score=0,seconds=10,round=0,ended=false,clock=null,disposed=false,locked=false;
  const el=document.createElement("section");
  el.className="view wanted-view";
  el.innerHTML=
    '<div class="wanted-status">'+
      '<div><small>'+t("PUNTOS","SCORE")+'</small><strong id="score">0</strong></div>'+
      '<div class="wanted-clock"><small>'+t("TIEMPO","TIME")+'</small><strong id="clock">10</strong></div>'+
      '<div><small>'+t("RÉCORD","BEST")+'</small><strong id="best">0</strong></div>'+
    '</div>'+
    '<div class="wanted-target-card">'+
      '<div class="wanted-target-label">'+t("SE BUSCA","WANTED")+'</div>'+
      '<img id="targetImage" draggable="false">'+
      '<strong id="targetName"></strong>'+
    '</div>'+
    '<div class="wanted-instruction">'+t("¡Encuentra y toca al animal!","Find and tap the animal!")+'</div>'+
    '<div class="wanted-level" id="level"></div>'+
    '<div class="wanted-crowd" id="crowd" aria-label="'+t("Busca el animal entre la multitud","Find the animal in the crowd")+'"></div>'+
    '<div class="wanted-feedback" id="feedback" aria-live="polite"></div>';
  app.appendChild(el);
  const $=s=>el.querySelector(s),crowd=$("#crowd");
  let best=0;
  try{best=Number(localStorage.getItem("casita-wanted-best")||0)||0;}catch(e){}
  $("#best").textContent=best;
  function shuffle(a){
    const out=a.slice();
    for(let i=out.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[out[i],out[j]]=[out[j],out[i]];}
    return out;
  }
  function nameOf(a){return store.lang()==="en"?(a.en||a.es):(a.es||a.en);}
  function crowdSize(){return Math.min(40,8+(round-1)*2);}
  function startTimer(){
    clearInterval(clock);
    clock=setInterval(()=>{
      if(disposed||ended)return;
      seconds=Math.max(0,seconds-1);
      $("#clock").textContent=seconds;
      if(seconds<=0)finish();
    },1000);
  }
  function makeRound(){
    if(disposed||ended||pool.length<4)return;
    locked=false;
    round++;
    if(!roster.length)roster=shuffle(pool).slice(0,4);
    target=roster[Math.floor(Math.random()*roster.length)];
    const count=crowdSize();
    const distractors=roster.filter(a=>a.id!==target.id);
    const faces=Array.from({length:count-1},()=>distractors[Math.floor(Math.random()*distractors.length)]);
    const targetIndex=Math.floor(Math.random()*count);
    faces.splice(targetIndex,0,target); // Exactly one wanted animal in the crowd.
    const moving=round>=4;
    const overlapping=round>=7;
    crowd.classList.toggle("is-moving",moving);
    crowd.classList.toggle("is-overlapping",overlapping);
    $("#level").textContent=t("RONDA "+round+" · "+count+" animales","ROUND "+round+" · "+count+" animals");
    $("#targetImage").src="img/animals/"+target.id+".svg";
    $("#targetName").textContent=nameOf(target);
    crowd.innerHTML=faces.map((a,i)=>{
      const dx=moving?Math.round(Math.random()*18-9):0;
      const dy=moving?Math.round(Math.random()*16-8):0;
      const tilt=moving?Math.round(Math.random()*12-6):0;
      const delay=-(Math.random()*4).toFixed(2);
      const z=overlapping?Math.floor(Math.random()*8)+1:i+1;
      return '<button class="wanted-face" data-index="'+i+'" data-correct="'+(i===targetIndex)+'" aria-label="'+nameOf(a)+'" style="--drift-x:'+dx+'px;--drift-y:'+dy+'px;--tilt:'+tilt+'deg;--delay:'+delay+'s;--face-z:'+z+'">'+
        '<img src="img/animals/'+a.id+'.svg" alt="" draggable="false">'+
      '</button>';
    }).join("");
    $("#feedback").textContent="";
  }
  function finish(){
    if(ended)return;
    ended=true;
    clearInterval(clock);
    crowd.querySelectorAll("button").forEach(b=>{
      b.disabled=true;
      if(b.dataset.correct==="true")b.classList.add("wanted-reveal");
    });
    $("#feedback").textContent=t("¡Se acabó el tiempo! El animal era: ","Time's up! The animal was: ")+nameOf(target);
    window.dispatchEvent(new CustomEvent("casita:activity-complete"));
    confetti();
  }
  crowd.addEventListener("click",e=>{
    const b=e.target.closest(".wanted-face");
    if(!b||locked||ended)return;
    if(b.dataset.correct==="true"){
      locked=true;
      score=Math.min(9999,score+1);
      seconds=Math.min(50,seconds+5);
      $("#score").textContent=score;
      $("#clock").textContent=seconds;
      b.classList.add("wanted-correct");
      audio.playTone(659.25,0,.18);
      if(score>best){
        best=score;
        try{localStorage.setItem("casita-wanted-best",String(best));}catch(e){}
        $("#best").textContent=best;
      }
      $("#feedback").textContent=t("¡Lo encontraste! +5 segundos","Found it! +5 seconds");
      setTimeout(()=>{if(!disposed&&!ended)makeRound();},360);
    }else{
      seconds=Math.max(0,seconds-10);
      $("#clock").textContent=seconds;
      b.classList.add("wanted-wrong");
      audio.playTone(164.81,0,.25);
      $("#feedback").textContent=t("¡Ese no es! −10 segundos","Not that one! −10 seconds");
      if(seconds<=0)finish();
    }
  });
  if(pool.length>=4){makeRound();startTimer();}
  else $("#feedback").textContent=t("Necesitamos al menos cuatro animales.","We need at least four animals.");
  return {cleanup(){disposed=true;clearInterval(clock);}};
}
