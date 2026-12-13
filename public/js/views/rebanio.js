/* Bring every stray back to its own animal family. */
import * as audio from "../audio.js";
import { store } from "../store.js";
import { t, shuffle, confetti } from "../content.js";

export function rebanio(app, content) {
  const animals = (content.animals || []).filter(a => a && a.id);
  let round = 0, rescued = 0, selected = false, disposed = false;
  const timers = new Set();
  function later(fn, ms) {
    const id = setTimeout(() => { timers.delete(id); if (!disposed) fn(); }, ms);
    timers.add(id); return id;
  }
  const el = document.createElement("section");
  el.className = "view herd-view";
  el.innerHTML =
    '<div class="herd-instructions" id="herdPrompt"></div>' +
    '<div class="herd-stray-zone"><div class="herd-zone-label" id="strayLabel"></div><div class="herd-strays" id="strays"></div></div>' +
    '<div class="herd-arrow" aria-hidden="true">↓</div>' +
    '<div class="herd-families" id="families"></div>' +
    '<div class="herd-footer"><span id="herdProgress" aria-live="polite"></span><button class="big-btn" id="herdAgain" hidden></button></div>';
  app.appendChild(el);
  const prompt=el.querySelector("#herdPrompt"), strayLabel=el.querySelector("#strayLabel");
  const strays=el.querySelector("#strays"), families=el.querySelector("#families");
  const progress=el.querySelector("#herdProgress"), again=el.querySelector("#herdAgain");
  let target=null, groupSize=1, choices=[];
  const name=a=>store.lang()==="en"?a.en:a.es;
  function progressText(){ progress.textContent=t("Familias reunidas: ","Families reunited: ")+rescued; }
  function newRound(){
    selected=false; again.hidden=true;
    if(animals.length<3){prompt.textContent=t("Necesitamos más animalitos para jugar.","We need more animals to play.");return;}
    const pool=shuffle(animals);
    target=pool[0]; choices=[target,pool[1],pool[2]];
    groupSize=round>1 && Math.random()<0.38? (Math.random()<0.5?2:3):1;
    prompt.textContent=t("¡Unos animalitos se alejaron! Toca para elegirlos.","Some little animals wandered away! Tap to select them.");
    strayLabel.textContent=t("Animalitos perdidos","Stray animals");
    strays.innerHTML=Array.from({length:groupSize},(_,i)=>'<button class="stray-animal" data-stray="'+i+'" aria-label="'+name(target)+'"><img src="img/animals/'+target.id+'" alt="" draggable="false"><span>'+name(target)+'</span></button>').join("");
    families.innerHTML=shuffle(choices).map(a=>'<button class="family-card" data-family="'+a.id+'"><span class="family-name">'+name(a)+'</span><span class="family-animals">'+Array.from({length:3},()=>'<img src="img/animals/'+a.id+'" alt="" draggable="false">').join("")+'</span><span class="family-hint">'+t("Su familia","Their family")+'</span></button>').join("");
    progressText();
  }
  function chooseStray(){
    if(selected)return;
    selected=true;
    strays.classList.add("is-selected");
    Array.from(strays.children).forEach(b=>b.classList.add("chosen"));
    prompt.textContent=t("¡Muy bien! Ahora toca a su familia.","Great! Now tap their family.");
    audio.playTone(523.25,0,0.16,0.1);
  }
  function chooseFamily(button){
    if(!selected || again.hidden===false)return;
    if(button.dataset.family!==target.id){
      button.classList.remove("wrong"); void button.offsetWidth; button.classList.add("wrong");
      prompt.textContent=t("¡Busquemos a su propia familia!","Let's find their own family!");
      audio.playTone(220,0,0.16,0.08);
      later(()=>button.classList.remove("wrong"),500);
      return;
    }
    button.classList.add("reunited");
    strays.classList.add("returning");
    families.querySelectorAll(".family-card").forEach(b=>{if(b!==button)b.disabled=true;});
    prompt.textContent=t("¡Lo logramos! ¡Ya están con su familia!","We did it! They're back with their family!");
    audio.playTone(523.25,0,0.22,0.13); audio.playTone(659.25,0.12,0.24,0.13); audio.playTone(783.99,0.24,0.3,0.13);
    rescued++; round++; progressText();
    if(rescued%3===0) confetti();
    later(()=>{again.hidden=false;again.textContent=t("Otra familia","Next family");},700);
  }
  function onClick(e){
    const stray=e.target.closest("[data-stray]");
    const family=e.target.closest("[data-family]");
    if(stray){chooseStray();return;}
    if(family)chooseFamily(family);
  }
  strays.addEventListener("click",onClick);
  families.addEventListener("click",onClick);
  again.addEventListener("click",newRound);
  newRound();
  return {cleanup(){disposed=true;timers.forEach(clearTimeout);timers.clear();strays.removeEventListener("click",onClick);families.removeEventListener("click",onClick);again.removeEventListener("click",newRound);}};
}
