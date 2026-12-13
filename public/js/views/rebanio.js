/* A family waits in its biome for the stray animal to come home. */
import * as audio from "../audio.js";
import { store } from "../store.js";
import { t, shuffle, confetti } from "../content.js";
import { HABITATS } from "./isla.js";

export function rebanio(app, content) {
  const timers = new Set();
  let disposed = false, round = 0, rescued = 0, selected = false;
  let habitatIndex = -1, habitat = null, target = null, straysCount = 1, familyCount = 4;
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
      '<div class="herd-waiting" id="waiting"></div><div class="herd-lost" id="lost"></div>' +
      '<div class="herd-path" aria-hidden="true">〰　〰　〰</div>' +
    '</div>' +
    '<div class="herd-footer"><span id="herdProgress" aria-live="polite"></span><button class="big-btn" id="herdAgain" hidden></button></div>';
  app.appendChild(el);
  const scene=el.querySelector("#herdScene"), flora=el.querySelector("#herdFlora");
  const biomeName=el.querySelector("#biomeName"), prompt=el.querySelector("#herdPrompt");
  const waiting=el.querySelector("#waiting"), lost=el.querySelector("#lost");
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
    waiting.classList.add("herd-reunited");
    lost.classList.add("herd-returning");
    prompt.textContent=t("¡Muy bien! ¡Ya está con su familia!","Wonderful! Back together with the family!");

    // Animate each selected stray along the path and into the waiting family.
    const destination=waiting.getBoundingClientRect();
    const destinationX=destination.left+destination.width/2;
    const destinationY=destination.top+destination.height/2;
    lost.querySelectorAll(".herd-stray").forEach(animal=>{
      const start=animal.getBoundingClientRect();
      const dx=destinationX-(start.left+start.width/2);
      const dy=destinationY-(start.top+start.height/2);
      animal.style.transition="transform 720ms cubic-bezier(.2,.75,.25,1), opacity 620ms ease";
      animal.style.zIndex="8";
      animal.style.transform="translate("+dx+"px,"+dy+"px) scale(.48)";
      animal.style.opacity=".12";
    });
    waiting.querySelectorAll(".herd-member").forEach(member=>member.classList.add("herd-welcoming"));

    audio.playTone(523.25,0,.22,.13); audio.playTone(659.25,.12,.24,.13); audio.playTone(783.99,.24,.3,.13);
    rescued++; updateProgress(); if(rescued%3===0)confetti();
    later(()=>{again.hidden=false;again.textContent=t("Siguiente lugar","Next biome");},850);
  }
  function onClick(e){
    const stray=e.target.closest('[data-side="lost"]');
    const family=e.target.closest('[data-side="family"]');
    if(stray){selectStray();return;}
    if(family)reunite();
  }
  scene.addEventListener("click",onClick);
  again.addEventListener("click",newRound);
  newRound();
  return {cleanup(){disposed=true;timers.forEach(clearTimeout);timers.clear();scene.removeEventListener("click",onClick);again.removeEventListener("click",newRound);}};
}
