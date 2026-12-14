/* Memory Match — Casita's arcade card-pair game.
   Original green-capped dealer character; no Nintendo artwork or audio. */
import * as audio from "../audio.js";
import { store } from "../store.js";
import { t, shuffle } from "../content.js";

export function memoryMatch(app, content) {
  const animals = (content.animals || []).filter(a => a && a.id && a.es && a.en);
  let stars = 0, bank = 3, coins = 3, misses = 0, first = null, locked = true;
  let cards = [], disposed = false, dealTimer = null, flipTimer = null, best = 0;
  const root = document.createElement("section");
  root.className = "view memory-arcade";
  root.innerHTML = `
    <style>
      .memory-arcade{--ink:#493a30;--felt:#668c58;--felt-dark:#426b46;max-width:980px;margin:0 auto;padding:clamp(10px,2vw,22px);color:var(--ink)}
      .memory-hud{display:grid;grid-template-columns:repeat(4,1fr);gap:9px;margin-bottom:12px}
      .memory-stat{background:#fff8e9;border:2px solid #806c50;border-radius:14px;padding:7px 10px;text-align:center;box-shadow:2px 3px 0 #b5a17c}
      .memory-stat small{display:block;font-size:clamp(10px,1.5vw,13px);font-weight:800;letter-spacing:.08em}
      .memory-stat strong{display:block;font: bold clamp(20px,3vw,29px) "Caveat Brush",cursive;line-height:1.15}
      .memory-table{position:relative;overflow:hidden;border:7px solid #7a5839;border-radius:24px;background:radial-gradient(ellipse at center,#82a66b 0%,var(--felt) 72%,var(--felt-dark) 100%);box-shadow:inset 0 0 0 3px #d2b47c,0 5px 0 #59412f;padding:clamp(12px,3vw,28px);min-height:330px}
      .memory-table:before{content:"";position:absolute;inset:12px;border:2px dashed #e5d5a0;opacity:.42;border-radius:15px;pointer-events:none}
      .memory-dealer-row{position:relative;z-index:2;display:flex;align-items:center;justify-content:center;gap:clamp(12px,3vw,28px);min-height:86px;margin-bottom:14px}
      .memory-dealer{position:relative;width:84px;height:78px;flex:0 0 84px}
      .memory-dealer-head{position:absolute;width:47px;height:48px;left:18px;top:22px;border:3px solid var(--ink);border-radius:48% 48% 43% 43%;background:#e8b98d;box-shadow:inset -5px -3px #c98e6a}
      .memory-dealer-head:before{content:"";position:absolute;width:7px;height:7px;border-radius:50%;background:var(--ink);left:9px;top:17px;box-shadow:18px 0 var(--ink)}
      .memory-dealer-head:after{content:"";position:absolute;width:14px;height:7px;left:14px;top:30px;border-bottom:2px solid var(--ink);border-radius:50%}
      .memory-dealer-cap{position:absolute;z-index:2;width:54px;height:19px;left:14px;top:11px;background:#4d9855;border:3px solid var(--ink);border-radius:22px 22px 7px 7px;transform:rotate(-5deg)}
      .memory-dealer-cap:after{content:"";position:absolute;width:29px;height:7px;right:-14px;bottom:-6px;background:#4d9855;border:2px solid var(--ink);border-radius:8px}
      .memory-dealer-body{position:absolute;left:17px;bottom:-2px;width:49px;height:30px;background:#4d9855;border:3px solid var(--ink);border-radius:18px 18px 8px 8px}
      .memory-dealer-arm{position:absolute;z-index:3;right:-7px;top:42px;width:35px;height:12px;border:3px solid var(--ink);border-radius:12px;background:#4d9855;transform-origin:5px center;transform:rotate(-25deg)}
      .memory-dealer.is-shuffling .memory-dealer-arm{animation:memory-deal-sweep .58s ease-in-out 2}
      .memory-dealer.is-shuffling .memory-dealer-head{animation:memory-dealer-nod .58s ease-in-out 2}
      .memory-deck{position:relative;width:76px;height:55px;flex:0 0 76px}
      .memory-deck i{position:absolute;inset:0;border:2px solid #493a30;border-radius:7px;background:repeating-linear-gradient(45deg,#f6d98f 0 5px,#dcae58 5px 7px);box-shadow:2px 3px 0 #493a30}
      .memory-deck i:nth-child(1){transform:rotate(-12deg) translate(-5px,0)}
      .memory-deck i:nth-child(2){transform:rotate(8deg) translate(3px,-2px)}
      .memory-deck i:nth-child(3){transform:rotate(-2deg) translate(0,-5px)}
      .memory-dealer-copy{max-width:290px;color:#fff7dc;text-shadow:1px 2px 1px #35533a}
      .memory-dealer-copy strong{display:block;font: bold clamp(19px,3vw,27px) "Caveat Brush",cursive}
      .memory-dealer-copy small{font-size:clamp(11px,1.5vw,14px);font-weight:700}
      .memory-board{position:relative;z-index:1;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:clamp(7px,1.5vw,14px);max-width:690px;margin:0 auto}
      .memory-board.is-large{grid-template-columns:repeat(4,minmax(0,1fr))}
      .memory-card{position:relative;aspect-ratio:1.18;border:0;background:transparent;padding:0;perspective:700px;cursor:pointer;min-width:0;touch-action:manipulation}
      .memory-card-inner{position:absolute;inset:0;transition:transform .38s cubic-bezier(.2,.7,.2,1);transform-style:preserve-3d}
      .memory-card.is-flipped .memory-card-inner,.memory-card.is-matched .memory-card-inner{transform:rotateY(180deg)}
      .memory-card-face{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;backface-visibility:hidden;border:3px solid #493a30;border-radius:10px;box-shadow:2px 4px 0 #493a30;overflow:hidden}
      .memory-card-back{background:repeating-linear-gradient(135deg,#f7e4ad 0 8px,#e8c77e 8px 11px);color:#8a6035;font: bold clamp(22px,4vw,38px) "Caveat Brush",cursive}
      .memory-card-back:before{content:"";position:absolute;inset:5px;border:2px dashed #a77d4c;border-radius:5px}
      .memory-card-front{transform:rotateY(180deg);background:#fff8e8;padding:5px}
      .memory-card-front img{width:100%;height:100%;object-fit:contain;filter:drop-shadow(1px 2px 1px #b9a58a)}
      .memory-card.is-matched{animation:memory-match-pop .42s ease forwards;pointer-events:none}
      .memory-card.is-dealing{animation:memory-card-deal .48s cubic-bezier(.2,.8,.2,1) both;animation-delay:var(--deal-delay,0ms)}
      .memory-message{position:relative;z-index:2;text-align:center;color:#fff8df;font-weight:800;min-height:28px;margin:13px 0 0;text-shadow:1px 2px 1px #35533a}
      .memory-actions{display:flex;justify-content:center;gap:10px;margin-top:16px;flex-wrap:wrap}
      .memory-btn{border:2px solid #493a30;border-radius:999px;padding:10px 22px;background:#f5d56f;color:#493a30;font-weight:900;box-shadow:0 4px 0 #8b693d;cursor:pointer}
      .memory-btn:active{transform:translateY(3px);box-shadow:0 1px 0 #8b693d}
      .memory-overlay{position:absolute;z-index:5;inset:0;display:grid;place-items:center;background:#203a2bbd;padding:18px}
      .memory-dialog{width:min(360px,94%);background:#fff5dc;border:4px solid #493a30;border-radius:22px;padding:22px;text-align:center;box-shadow:5px 7px 0 #30271f}
      .memory-dialog h2{margin:0 0 8px;font: bold 34px "Caveat Brush",cursive}
      .memory-dialog p{margin:5px 0 16px;font-weight:700}
      .memory-dialog strong{display:block;font: bold 38px "Caveat Brush",cursive;color:#56824d}
      .memory-card:focus-visible,.memory-btn:focus-visible{outline:4px solid #fff;outline-offset:3px}
      @keyframes memory-deal-sweep{0%,100%{transform:rotate(-25deg)}50%{transform:rotate(75deg)}}
      @keyframes memory-dealer-nod{0%,100%{transform:rotate(0)}50%{transform:rotate(8deg)}}
      @keyframes memory-card-deal{from{opacity:0;transform:translate(var(--deal-x,0),-65px) rotate(var(--deal-rot,0deg)) scale(.55)}to{opacity:1;transform:translate(0,0) rotate(0) scale(1)}}
      @keyframes memory-match-pop{50%{transform:scale(1.13)}100%{opacity:0;transform:scale(.55)}}
      @media(max-width:520px){.memory-table{padding:12px 8px;min-height:300px;border-width:5px}.memory-dealer-row{min-height:72px;gap:8px}.memory-dealer{transform:scale(.82);margin:-6px}.memory-board{gap:7px}.memory-card-face{border-width:2px;border-radius:8px}.memory-stat{padding:6px 3px}.memory-stat small{letter-spacing:0}}
      @media(prefers-reduced-motion:reduce){.memory-card-inner{transition:none}.memory-card.is-dealing,.memory-dealer.is-shuffling,.memory-card.is-matched{animation:none}}
    </style>
    <header class="memory-hud">
      <div class="memory-stat"><small>${t("ESTRELLAS","STARS")}</small><strong id="mStars">0</strong></div>
      <div class="memory-stat"><small>${t("APUESTA / BANCO","BET / BANK")}</small><strong id="mCoins">3 / 3</strong></div>
      <div class="memory-stat"><small>${t("ERRORES","MISSES")}</small><strong id="mMisses">0 / 3</strong></div>
      <div class="memory-stat"><small>${t("RÉCORD","BEST")}</small><strong id="mBest">0</strong></div>
    </header>
    <div class="memory-table">
      <div class="memory-dealer-row">
        <div class="memory-dealer" id="mDealer" aria-hidden="true"><div class="memory-dealer-cap"></div><div class="memory-dealer-head"></div><div class="memory-dealer-body"></div><div class="memory-dealer-arm"></div></div>
        <div class="memory-deck" aria-hidden="true"><i></i><i></i><i></i></div>
        <div class="memory-dealer-copy"><strong>${t("¡A jugar!","Let's play!")}</strong><small id="mDealerText">${t("Nuestro repartidor está mezclando las cartas…","Our card dealer is shuffling…")}</small></div>
      </div>
      <div class="memory-board" id="mBoard" aria-label="${t("Tablero de cartas","Card board")}"></div>
      <div class="memory-message" id="mMessage" aria-live="polite">${t("Encuentra las parejas iguales.","Find the matching pairs.")}</div>
      <div class="memory-actions"><button class="memory-btn" id="mRestart" type="button">${t("↻ Reiniciar","↻ Restart")}</button></div>
      <div id="mOverlay"></div>
    </div>`;
  app.appendChild(root);
  const $ = s => root.querySelector(s);
  const board = $("#mBoard"), dealer = $("#mDealer"), overlay = $("#mOverlay");
  const names = a => store.lang() === "en" ? a.en : a.es;
  try { best = Number(localStorage.getItem("casita-memory-best") || 0) || 0; } catch (e) {}
  function updateHud() {
    $("#mStars").textContent = stars;
    $("#mCoins").textContent = coins + " / " + bank;
    $("#mMisses").textContent = misses + " / 3";
    $("#mBest").textContent = best;
  }
  function setMessage(es, en) { $("#mMessage").textContent = t(es, en); }
  function stopTimers() {
    clearTimeout(dealTimer); clearTimeout(flipTimer);
    dealTimer = flipTimer = null;
  }
  function makeDeck() {
    const pairCount = stars >= 10 ? 6 : stars >= 5 ? 5 : 4;
    const chosen = shuffle(animals).slice(0, pairCount);
    const deck = shuffle(chosen.flatMap(animal => [
      { id:animal.id, animal, key:animal.id + "-a" },
      { id:animal.id, animal, key:animal.id + "-b" }
    ]));
    return deck;
  }
  function deal() {
    if (disposed) return;
    if (bank < 3) { gameOver(); return; }
    bank -= 3;
    locked = true; first = null; misses = 0; coins = 3;
    cards = makeDeck();
    updateHud();
    board.innerHTML = "";
    board.classList.toggle("is-large", cards.length > 8);
    dealer.classList.remove("is-shuffling");
    $("#mDealerText").textContent = t("Mezclando…","Shuffling…");
    setMessage("¡Mira cómo mezcla las cartas!","Watch the cards being shuffled!");
    // The deck is shuffled first, then the dealer sweeps and deals cards out.
    void dealer.offsetWidth;
    dealer.classList.add("is-shuffling");
    dealTimer = setTimeout(() => {
      if (disposed) return;
      dealer.classList.remove("is-shuffling");
      $("#mDealerText").textContent = t("¡Ya están repartidas! Encuentra las parejas.","All dealt! Find the matching pairs.");
      board.innerHTML = cards.map((card, i) => `
        <button class="memory-card is-dealing" type="button" data-card="${card.key}" aria-label="${t("Carta boca abajo","Face-down card")}" style="--deal-delay:${i*65}ms;--deal-rot:${(Math.random()*24-12).toFixed(1)}deg;--deal-x:${(Math.random()*90-45).toFixed(0)}px">
          <span class="memory-card-inner">
            <span class="memory-card-face memory-card-back" aria-hidden="true">✦</span>
            <span class="memory-card-face memory-card-front"><img src="img/animals/${card.id}.svg" alt="${names(card.animal)}" draggable="false"></span>
          </span>
        </button>`).join("");
      dealTimer = setTimeout(() => {
        if (disposed) return;
        board.querySelectorAll(".memory-card").forEach(c => c.classList.remove("is-dealing"));
        shufflePositions(2);
      }, cards.length*65 + 520);
    }, 1180);
  }
  function shufflePositions(passesLeft) {
    if (disposed) return;
    locked = true;
    dealer.classList.remove("is-shuffling");
    void dealer.offsetWidth;
    dealer.classList.add("is-shuffling");
    const current = Array.from(board.children);
    const before = new Map(current.map(card => [card, card.getBoundingClientRect()]));
    shuffle(current).forEach(card => board.appendChild(card));
    current.forEach(card => {
      const a = before.get(card), b = card.getBoundingClientRect();
      const dx = a.left - b.left, dy = a.top - b.top;
      if (card.animate && (dx || dy)) {
        card.animate([
          { transform: `translate(${dx}px,${dy}px) rotate(${(Math.random()*18-9).toFixed(1)}deg)` },
          { transform: "translate(0,0) rotate(0)" }
        ], { duration: 520, easing: "cubic-bezier(.2,.75,.25,1)" });
      }
    });
    $("#mDealerText").textContent = t("¡Mezclando las cartas!","Shuffling the cards!");
    if (passesLeft > 1) {
      dealTimer = setTimeout(() => shufflePositions(passesLeft - 1), 590);
    } else {
      dealTimer = setTimeout(() => {
        if (disposed) return;
        dealer.classList.remove("is-shuffling");
        locked = false;
        setMessage("¡Encuentra las parejas iguales!","Find the matching pairs!");
      }, 590);
    }
  }
  function gameOver() {
    locked = true;
    overlay.innerHTML = `<div class="memory-overlay"><div class="memory-dialog">
      <h2>${t("¡Se acabaron las monedas!","Out of coins!")}</h2>
      <p>${t("Estrellas conseguidas","Stars earned")}</p><strong>${stars}</strong>
      <p>${t("Banco: ","Bank: ")}${bank} ${t("monedas","coins")}</p>
      <button class="memory-btn" id="mPlayAgain" type="button">${t("JUGAR OTRA VEZ","PLAY AGAIN")}</button>
    </div></div>`;
    $("#mPlayAgain").addEventListener("click", () => {
      stars = 0; bank = 3; overlay.innerHTML = ""; deal();
    }, { once:true });
  }
  function boardCleared() {
    locked = true;
    const prize = coins * 6;
    bank += prize;
    stars++;
    if (stars > best) {
      best = stars;
      try { localStorage.setItem("casita-memory-best", String(best)); } catch (e) {}
    }
    updateHud();
    audio.playTone(523.25,0,.18); audio.playTone(659.25,.12,.2); audio.playTone(783.99,.24,.3);
    overlay.innerHTML = `<div class="memory-overlay"><div class="memory-dialog">
      <h2>${t("¡Tablero despejado!","Board cleared!")}</h2>
      <p>${t("¡Conseguiste una estrella!","You earned a star!")}</p><strong>★ ${stars}</strong>
      <p>${t("Premio: ","Prize: ")}${prize} ${t("monedas","coins")}</p>
      <button class="memory-btn" id="mContinue" type="button">${t("SIGUIENTE RONDA","NEXT ROUND")}</button>
    </div></div>`;
    $("#mContinue").addEventListener("click", () => { overlay.innerHTML = ""; deal(); }, { once:true });
  }
  function choose(button) {
    if (locked || disposed || !button || button.classList.contains("is-flipped") || button.classList.contains("is-matched")) return;
    const card = cards.find(c => c.key === button.dataset.card);
    if (!card) return;
    button.classList.add("is-flipped");
    button.setAttribute("aria-label", names(card.animal));
    if (!first) { first = { button, card }; return; }
    locked = true;
    const second = { button, card };
    if (first.card.id === second.card.id) {
      const pair = [first, second]; first = null;
      pair.forEach(({button:b}) => b.classList.add("is-matched"));
      audio.playTone(659.25,0,.12); audio.playTone(783.99,.1,.18);
      setMessage("¡Pareja encontrada!","It's a match!");
      flipTimer = setTimeout(() => {
        if (disposed) return;
        pair.forEach(({button:b}) => { b.remove(); });
        if (!board.querySelector(".memory-card")) boardCleared();
        else locked = false;
      }, 440);
    } else {
      misses++; coins--; updateHud();
      audio.playTone(196,0,.18);
      setMessage("No son iguales. ¡Inténtalo de nuevo!","Not a match. Try again!");
      flipTimer = setTimeout(() => {
        if (disposed) return;
        first.button.classList.remove("is-flipped");
        second.button.classList.remove("is-flipped");
        first.button.setAttribute("aria-label", t("Carta boca abajo","Face-down card"));
        second.button.setAttribute("aria-label", t("Carta boca abajo","Face-down card"));
        first = null;
        if (coins <= 0) {
          // In the DS game, losing all three wager coins costs a Star.
          // The run continues if the player can afford another three-coin bet.
          stars = Math.max(0, stars - 1);
          updateHud();
          if (bank >= 3) {
            overlay.innerHTML = `<div class="memory-overlay"><div class="memory-dialog">
              <h2>${t("¡Luigi gana esta ronda!","Luigi wins this round!")}</h2>
              <p>${t("Perdiste una estrella. Puedes volver a intentarlo.","You lost a Star. You can try again.")}</p><strong>★ ${stars}</strong>
              <p>${t("Banco: ","Bank: ")}${bank} ${t("monedas","coins")}</p>
              <button class="memory-btn" id="mTryAgain" type="button">${t("OTRA RONDA","TRY AGAIN")}</button>
            </div></div>`;
            $("#mTryAgain").addEventListener("click", () => { overlay.innerHTML = ""; deal(); }, { once:true });
          } else {
            gameOver();
          }
        } else locked = false;
      }, 850);
    }
  }
  function onBoardClick(e) {
    const button = e.target.closest(".memory-card");
    if (button) choose(button);
  }
  function restart() {
    stopTimers(); overlay.innerHTML = ""; stars = 0; bank = 3; coins = 3; misses = 0;
    updateHud(); deal();
  }
  board.addEventListener("click", onBoardClick);
  $("#mRestart").addEventListener("click", restart);
  updateHud(); deal();
  return { cleanup() {
    disposed = true; stopTimers();
    board.removeEventListener("click", onBoardClick);
    $("#mRestart").removeEventListener("click", restart);
  }};
}
