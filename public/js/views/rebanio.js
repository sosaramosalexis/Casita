/* A family waits in its biome for the stray animal to come home. */
import * as audio from "../audio.js";
import { store } from "../store.js";
import { t, shuffle, confetti } from "../content.js";
import { HABITATS } from "./isla.js";

export function rebanio(app, content, options) {
  const timers = new Set();
  let disposed = false, round = 0, rescued = 0, selected = false;
  const requestedHabitat = options && options.habitat;
  const requestedIndex = HABITATS.findIndex(function (h) { return h.id === requestedHabitat; });
  let habitatIndex = requestedIndex >= 0 ? requestedIndex - 1 : -1, habitat = null, target = null, straysCount = 1, familyCount = 4;
  function later(fn, ms) {
    const id = setTimeout(() => { timers.delete(id); if (!disposed) fn(); }, ms);
    timers.add(id); return id;
  }
  const el = document.createElement("section");
  el.className = "view herd-view";
  el.innerHTML =
    '<div class="herd-heading"><div class="herd-biome" id="biomeName"></div><div class="herd-instructions" id="herdPrompt"></div></div>' +
    '<div class="isla-scene herd-scene" id="herdScene">' +
      '<div class="scene-sun"></div><div class="scene-flora" id="herdFlora"></div><div class="scene-hill hill-back"></div><div class="scene-hill hill-front"></div>' +
      '<div class="herd-waiting" id="waiting"></div><div class="herd-lost" id="lost"></div><div class="herd-flight-layer" id="flightLayer" aria-hidden="true"></div>' +
      '<div class="herd-path" aria-hidden="true">〰　〰　〰</div>' +
    '</div>' +
    '<div class="herd-footer"><span id="herdProgress" aria-live="polite"></span><button class="big-btn" id="herdAgain" hidden></button></div>';
  app.appendChild(el);
  const scene=el.querySelector("#herdScene"), flora=el.querySelector("#herdFlora");
  const biomeName=el.querySelector("#biomeName"), prompt=el.querySelector("#herdPrompt");
  const waiting=el.querySelector("#waiting"), lost=el.querySelector("#lost");
  const flightLayer=el.querySelector("#flightLayer");
  const progress=el.querySelector("#herdProgress"), again=el.querySelector("#herdAgain");
  const name=a=>store.lang()==="en"?a.en:a.es;
  const label=h=>store.lang()==="en"?h.en:h.es;
  function updateProgress(){progress.textContent=t("Familias reunidas: ","Families reunited: ")+rescued;}
  function nextBiome(){
    habitatIndex=(habitatIndex+1)%HABITATS.length;
    habitat=HABITATS[habitatIndex];
    const available=shuffle(habitat.animals.map(id=>content.byId[id]).filter(Boolean));
    if(!available.length) return false;
    target=available[0];
    return true;
  }
  function animalButtons(count,side){
    return Array.from({length:count},(_,i)=>'<button class="herd-animal '+(side==="lost"?"herd-stray":"herd-member")+'" data-side="'+side+'" aria-label="'+name(target)+'"><img src="img/animals/'+target.id+'" alt="" draggable="false"></button>').join("");
  }
  function newRound(){
    selected=false; again.hidden=true;
    waiting.classList.remove("herd-reunited"); lost.classList.remove("herd-selected","herd-returning"); flightLayer.replaceChildren();
    if(!nextBiome()){prompt.textContent=t("No hay animales disponibles en este lugar.","No animals are available in this biome.");return;}
    round++;
    straysCount=round>2 && Math.random()<0.38?(Math.random()<0.5?2:3):1;
    familyCount=3+Math.floor(Math.random()*3);
    scene.dataset.habitat=habitat.id;
    flora.className="scene-flora flora-"+habitat.id;
    biomeName.textContent=label(habitat);
    prompt.textContent=t("¡Un animalito se quedó atrás! Ayúdalo a volver con su familia.","One little animal was left behind! Help it return to its family.");
    waiting.innerHTML='<div class="herd-label">'+t("Su familia lo espera","Its family is waiting")+'</div><div class="herd-family-animals">'+animalButtons(familyCount,"family")+'</div><button class="herd-home" data-side="family">'+t("Toca aquí para reunirlos","Tap here to reunite them")+'</button>';
    lost.innerHTML='<div class="herd-label">'+t("Se quedó atrás","Left behind")+'</div><div class="herd-lost-animals">'+animalButtons(straysCount,"lost")+'</div>';
    updateProgress();
  }
  function selectStray(){
    if(selected || !again.hidden)return;
    selected=true;
    lost.classList.add("herd-selected");
    prompt.textContent=t("¡Lo encontraste! Ahora toca donde está su familia.","You found them! Now tap where their family is waiting.");
    audio.playTone(523.25,0,.16,.1);
  }
  function reunite(){
    if(!selected || !again.hidden)return;
    selected=false;
    lost.classList.remove("herd-selected");
    lost.classList.add("herd-returning");
    waiting.classList.add("herd-reunited");
    prompt.textContent=t("¡Muy bien! ¡Mira cómo vuelven con su familia!","Wonderful! Watch them go back to their family!");

    // Animate independent image copies inside the scene. This avoids the
    // selected-button pulse animation fighting the reunion movement.
    const sceneRect=scene.getBoundingClientRect();
    const familyRect=waiting.querySelector(".herd-family-animals").getBoundingClientRect();
    const destinationX=familyRect.left-sceneRect.left+familyRect.width/2;
    const destinationY=familyRect.top-sceneRect.top+familyRect.height/2;
    const strays=Array.from(lost.querySelectorAll(".herd-stray"));
    strays.forEach((button,index)=>{
      const image=button.querySelector("img");
      const rect=image.getBoundingClientRect();
      const size=Math.max(42,Math.min(rect.width,rect.height));
      const flyer=document.createElement("img");
      flyer.src=image.currentSrc||image.src;
      flyer.alt="";
      flyer.draggable=false;
      flyer.className="herd-flight-animal";
      flyer.style.width=size+"px";
      flyer.style.height=size+"px";
      flyer.style.left=(rect.left-sceneRect.left+(rect.width-size)/2)+"px";
      flyer.style.top=(rect.top-sceneRect.top+(rect.height-size)/2)+"px";
      flightLayer.appendChild(flyer);
      image.style.visibility="hidden";
      const offset=(index-(strays.length-1)/2)*Math.min(18,familyRect.width/Math.max(3,strays.length+1));
      requestAnimationFrame(()=>{
        flyer.classList.add("herd-flight-started");
        flyer.style.left=(destinationX-size/2+offset)+"px";
        flyer.style.top=(destinationY-size/2)+"px";
      });
    });
    waiting.querySelectorAll(".herd-member").forEach(member=>member.classList.add("herd-welcoming"));
    audio.playTone(523.25,0,.22,.13);
    audio.playTone(659.25,.16,.24,.13);
    audio.playTone(783.99,.32,.3,.13);
    rescued++; updateProgress();
    window.dispatchEvent(new CustomEvent("casita:activity-complete"));
    confetti();
    later(()=>{
      strays.forEach(button=>{
        const image=button.querySelector("img");
        image.style.visibility="";
        button.classList.remove("herd-stray");
        button.classList.add("herd-member","herd-just-arrived");
        button.dataset.side="family";
        waiting.querySelector(".herd-family-animals").appendChild(button);
      });
      waiting.querySelectorAll(".herd-member").forEach(member=>member.classList.add("herd-welcoming"));
      flightLayer.replaceChildren();
      again.hidden=false;
      again.textContent=t("Siguiente lugar","Next biome");
    },1050);
  }
  function onClick(e){
    // The whole illustrated paper panels are touch targets, not just their contents.
    if(lost.contains(e.target)){selectStray();return;}
    if(waiting.contains(e.target))reunite();
  }
  scene.addEventListener("click",onClick);
  again.addEventListener("click",newRound);
  newRound();
  return {cleanup(){disposed=true;timers.forEach(clearTimeout);timers.clear();scene.removeEventListener("click",onClick);again.removeEventListener("click",newRound);}};
}
