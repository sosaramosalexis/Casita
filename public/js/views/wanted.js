/* Wanted! — one-to-one search-and-tap gameplay, using Casita animal sprites. */
import * as audio from "../audio.js";
import { store } from "../store.js";
import { t, confetti } from "../content.js";

export function wanted(app, content) {
  const all=(content.animals||[]).filter(a=>a&&a.id);
  const poolIds=["perro","gato","vaca","cerdo","oveja","gallina","pato","pajaro","coqui","elefante","cebra","mono","buho","lobo","zorro","ballena","delfin","gaviota","pinguino","foca","osopolar"];
  const pool=poolIds.map(id=>all.find(a=>a.id===id)).filter(Boolean);
  let roster=[],target=null,score=0,seconds=10,round=0,ended=false,clock=null,disposed=false,locked=false;
  const el=document.createElement("section");el.className="view wanted-view";
  el.innerHTML='<div class="wanted-status"><div><small>'+t("PUNTOS","SCORE")+'</small><strong id="score">0</strong></div><div class="wanted-clock"><small>'+t("TIEMPO","TIME")+'</small><strong id="clock">10</strong></div><div><small>'+t("RÉCORD","BEST")+'</small><strong id="best">0</strong></div></div><div class="wanted-target-card"><div class="wanted-target-label">'+t("SE BUSCA","WANTED")+'</div><img id="targetImage" draggable="false"><strong id="targetName"></strong></div><div class="wanted-instruction">'+t("¡Encuentra y toca al animal!","Find and tap the animal!")+'</div><div class="wanted-crowd" id="crowd" aria-label="'+t("Busca el animal entre la multitud","Find the animal in the crowd")+'"></div><div class="wanted-feedback" id="feedback" aria-live="polite"></div>';
  app.appendChild(el);
  const $=s=>el.querySelector(s),crowd=$("#crowd");
  let best=Number(localStorage.getItem("casita-wanted-best")||0);$("#best").textContent=best;
  function shuffle(a){return a.slice().sort(()=>Math.random()-.5)}
  function startTimer(){clearInterval(clock);clock=setInterval(()=>{if(disposed||ended)return;seconds--;$("#clock").textContent=seconds;if(seconds<=0)finish();},1000)}
  function makeRound(){
    if(disposed||ended)return;
    locked=false;round++;
    const distinct=shuffle(pool).slice(0,4);target=distinct[Math.floor(Math.random()*distinct.length)];
    const count=Math.min(24,8+Math.floor((round-1)/2)*2);
    roster=Array.from({length:count},()=>distinct[Math.floor(Math.random()*distinct.length)]);
    if(!roster.includes(target))roster[Math.floor(Math.random()*roster.length)]=target;
    roster=shuffle(roster);
    $("#targetImage").src="img/animals/"+target.id;$("#targetName").textContent=store.lang()==="en"?target.en:target.es;
    crowd.innerHTML=roster.map((a,i)=>'<button class="wanted-face" data-index="'+i+'" aria-label="'+(store.lang()==="en"?a.en:a.es)+'"><img src="img/animals/'+a.id+'" alt="" draggable="false"></button>').join("");
    $("#feedback").textContent="";
  }
  function finish(){if(ended)return;ended=true;clearInterval(clock);crowd.querySelectorAll("button").forEach(b=>b.disabled=true);$("#feedback").textContent=t("¡Se acabó el tiempo!","Time's up!");window.dispatchEvent(new CustomEvent("casita:activity-complete"));confetti();}
  crowd.addEventListener("click",e=>{
    const b=e.target.closest(".wanted-face");if(!b||locked||ended)return;
    const a=roster[Number(b.dataset.index)];if(!a)return;
    if(a.id===target.id){
      locked=true;score++;seconds=Math.min(50,seconds+5);$("#score").textContent=score;$("#clock").textContent=seconds;
      b.classList.add("wanted-correct");audio.playTone(523.25,0,.2);if(score>best){best=score;localStorage.setItem("casita-wanted-best",String(best));$("#best").textContent=best;}
      $("#feedback").textContent=t("¡Lo encontraste! +5 segundos","Found it! +5 seconds");
      setTimeout(()=>{if(!disposed&&!ended)makeRound();},420);
    }else{
      seconds=Math.max(0,seconds-10);$("#clock").textContent=seconds;b.classList.add("wanted-wrong");audio.playTone(164.81,0,.25);$("#feedback").textContent=t("¡Ese no es! −10 segundos","Not that one! −10 seconds");
      if(seconds<=0)finish();
    }
  });
  makeRound();startTimer();
  return {cleanup(){disposed=true;clearInterval(clock);}};
}
