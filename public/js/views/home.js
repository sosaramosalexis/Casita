/* Casita Home — a little world where every place opens its own game. */
import { t } from "../content.js";

const PLACES = [
 {id:"animals",es:"La granja",en:"The Farm",gameEs:"Mundo Animal",gameEn:"Animal World",route:"#/animales",x:13,y:39,art:"🏡",extras:["🐄","🐔","🐷"],kind:"farm"},
 {id:"herd",es:"El cercado",en:"The Sheep Pen",gameEs:"Reúne al rebaño",gameEn:"Gather the Herd",route:"#/rebanio",x:38,y:67,art:"🐑",extras:["🐑","🐑","🐑"],kind:"herd"},
 {id:"hide",es:"El bosque",en:"The Forest",gameEs:"Escondite",gameEn:"Hide & Seek",route:"#/isla",x:76,y:30,art:"🌳",extras:["🦊","🐰"],kind:"forest"},
 {id:"wanted",es:"El puesto de pistas",en:"The Clue Post",gameEs:"¡Se busca!",gameEn:"Wanted",route:"#/wanted",x:88,y:62,art:"🔎",extras:["📜"],kind:"wanted"},
 {id:"memory",es:"El jardín secreto",en:"The Secret Garden",gameEs:"Memoria",gameEn:"Memory",route:"#/memory",x:60,y:26,art:"🌼",extras:["🦋","🌷"],kind:"memory"},
 {id:"count",es:"El caminito",en:"The Counting Path",gameEs:"Contar",gameEn:"Count",route:"#/contar",x:24,y:84,art:"🔢",extras:["🪨","🪨","🪨"],kind:"count"},
 {id:"shapes",es:"El jardín de formas",en:"The Shape Garden",gameEs:"Formas",gameEn:"Shapes",route:"#/formas",x:48,y:87,art:"⭐",extras:["🌻","🌸"],kind:"shapes"},
 {id:"colors",es:"La cesta de colores",en:"The Color Basket",gameEs:"Canasta de colores",gameEn:"Color Basket",route:"#/colores",x:69,y:83,art:"🧺",extras:["🖍️","🟡","🔵"],kind:"colors"},
 {id:"paint",es:"El rincón de arte",en:"The Art Corner",gameEs:"¡A pintar!",gameEn:"Let's Paint",route:"#/pintar",x:87,y:86,art:"🎨",extras:["🖌️","🖼️"],kind:"paint"},
 {id:"piano",es:"La casita musical",en:"The Music Cottage",gameEs:"El piano",gameEn:"The Piano",route:"#/piano",x:12,y:76,art:"🎹",extras:["🎵","🎶"],kind:"piano"}
];

function placeMarkup(p) {
 const extras=p.extras.map((e,i)=>'<span class="place-extra extra-'+i+'" aria-hidden="true">'+e+'</span>').join("");
 return '<button type="button" class="world-place place-'+p.kind+'" data-go="'+p.route+'" style="--place-x:'+p.x+'%;--place-y:'+p.y+'%" aria-label="'+t(p.es+" — "+p.gameEs,p.en+" — "+p.gameEn)+'">'+
 '<span class="place-scene" aria-hidden="true"><span class="place-main">'+p.art+'</span>'+extras+'</span>'+
 '<span class="place-name">'+t(p.es,p.en)+'</span><span class="place-game">'+t(p.gameEs,p.gameEn)+'</span></button>';
}

export function home(app) {
 const el=document.createElement("section");
 el.className="view home home-playground";
 function render(){
  window.dispatchEvent(new CustomEvent("casita:navigation-state",{detail:{canGoBack:false}}));
  el.innerHTML='<header class="home-playground-heading"><h2>'+t("¡Bienvenido a Casita!","Welcome to Casita!")+'</h2><p>'+t("Explora los lugares y descubre qué puedes hacer.","Explore the places and see what you can do.")+'</p></header>'+
  '<div class="casita-world" aria-label="'+t("Un mundo para explorar","A world to explore")+'">'+
  '<div class="world-sky" aria-hidden="true"><span class="world-cloud cloud-a">☁️</span><span class="world-cloud cloud-b">☁️</span><span class="world-sun">☀️</span><span class="world-butterfly butterfly-a">🦋</span><span class="world-butterfly butterfly-b">🪲</span></div>'+
  '<div class="world-far-hills" aria-hidden="true"></div><div class="world-meadow" aria-hidden="true"></div>'+
  '<div class="world-path" aria-hidden="true"></div><div class="world-pond" aria-hidden="true">🪷</div>'+
  '<span class="world-decoration decor-tree tree-a" aria-hidden="true">🌳</span><span class="world-decoration decor-tree tree-b" aria-hidden="true">🌲</span><span class="world-decoration decor-flower flower-a" aria-hidden="true">🌼</span><span class="world-decoration decor-flower flower-b" aria-hidden="true">🌺</span><span class="world-decoration decor-flower flower-c" aria-hidden="true">🌻</span>'+
  '<span class="world-decoration decor-bird bird-a" aria-hidden="true">🐦</span><span class="world-decoration decor-bird bird-b" aria-hidden="true">🐝</span>'+
  PLACES.map(placeMarkup).join("")+
  '<div class="world-welcome" aria-hidden="true">'+t("¡Hola!","Hello!")+'</div></div>';
 }
 function click(event){const b=event.target.closest("[data-go]");if(b&&el.contains(b)){b.classList.add("place-tapped");location.hash=b.dataset.go;}}
 render();el.addEventListener("click",click);app.appendChild(el);
 return {cleanup:function(){el.removeEventListener("click",click);window.dispatchEvent(new CustomEvent("casita:navigation-state",{detail:{canGoBack:false}}));}};
}
