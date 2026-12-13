// Vesperine entry: canvas loop, mouse and keyboard input.
// Click a card to select it; targeted cards then wait for an enemy
// click, untargeted cards play on the second click (or immediately
// with number keys 1-9). E ends the turn, D opens the deck, Esc backs out.

import { newRun, enterNode, playCard, endTurn, usePotion, pickRewardCard,
  skipReward, restHeal, restUpgrade, shopBuyCard, shopBuyRelic,
  shopBuyPotion, shopRemove, resolveEvent } from './engine.js';
import { CARDS, RELICS } from './data.js';
import { render, hitboxes, W, H } from './render.js';
import { stageShot } from './shots.js';
import { sfx, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seedParam = Number(params.get('seed'));
let run = params.get('shot')
  ? stageShot(params.get('shot'))
  : newRun(Number.isFinite(seedParam) && seedParam > 0 ? seedParam : Math.floor(Math.random() * 900000) + 100000);
let mouse = { x: -99, y: -99 };

function say(msg) { if (status) status.textContent = msg; }
function announce() {
  const c = run.combat;
  if (run.screen === 'combat' && c) {
    say('Combat, turn ' + c.turn + '. HP ' + run.hp + ' of ' + run.maxHp + ', energy ' + c.energy
      + '. Enemies: ' + c.enemies.filter(e => !e.dead).map(e => e.name + ' ' + e.hp + ' HP').join(', ')
      + '. Hand: ' + c.hand.map(card => CARDS[card.id].name).join(', ') + '.');
  } else say('Vesperine. Screen: ' + run.screen + '. HP ' + run.hp + ' of ' + run.maxHp + ', gold ' + run.gold + '.');
}

function act(action) {
  run.tip = '';
  switch (action.kind) {
    case 'start':
      run.screen = 'map'; sfx.whistle(); break;
    case 'restart':
      run = newRun(Math.floor(Math.random() * 900000) + 100000);
      run.screen = 'map'; sfx.whistle(); break;
    case 'mute': toggleMute(); break;
    case 'deck': run.overlay = run.overlay === 'deck' ? null : 'deck'; break;
    case 'closeOverlay': run.overlay = null; break;
    case 'mapView': if (run.screen !== 'combat') run.screen = 'map'; break;
    case 'toMap': run.screen = 'map'; run.overlay = null; break;
    case 'relicTip': {
      const r = RELICS[action.id];
      run.tip = r.name + ' — ' + r.text;
      break;
    }
    case 'node':
      enterNode(run, action.node);
      sfx.card();
      if (run.screen === 'combat') sfx.whistle();
      break;
    case 'handCard': {
      const card = action.card;
      const d = CARDS[card.id];
      if (run.combat.energy < d.cost) { say('Not enough energy for ' + d.name + '.'); break; }
      if (run.selected && run.selected.uid === card.uid && !d.target) {
        if (playCard(run, card, null)) { sfx.hit(); }
      } else {
        run.selected = card; sfx.card();
        if (!d.target) say(d.name + ' selected. Click it again to play.');
        else say(d.name + ' selected. Click an enemy.');
      }
      break;
    }
    case 'enemy': {
      if (run.selected && CARDS[run.selected.id].target) {
        if (playCard(run, run.selected, action.enemy)) sfx.hit();
      }
      break;
    }
    case 'endTurn': {
      const hpBefore = run.hp;
      endTurn(run); sfx.turn();
      if (run.hp < hpBefore) sfx.hurt();
      if (run.screen === 'reward') sfx.gold();
      if (run.screen === 'victory') sfx.win();
      if (run.screen === 'defeat') sfx.lose();
      break;
    }
    case 'potion': if (usePotion(run, action.index)) sfx.block(); break;
    case 'rewardCard': pickRewardCard(run, action.card); sfx.gold(); break;
    case 'skipReward': skipReward(run); break;
    case 'restHeal': restHeal(run); sfx.block(); break;
    case 'restUpgradeMode': run.overlay = 'upgrade'; break;
    case 'upgradeCard': restUpgrade(run, action.card.uid); run.overlay = null; sfx.gold(); break;
    case 'shopCard': if (shopBuyCard(run, action.item)) sfx.gold(); break;
    case 'shopRelic': if (shopBuyRelic(run)) sfx.gold(); break;
    case 'shopPotion': if (shopBuyPotion(run)) sfx.gold(); break;
    case 'shopRemoveMode': run.overlay = 'remove'; break;
    case 'removeCard': if (shopRemove(run, action.card.uid)) { run.overlay = null; sfx.card(); } break;
    case 'eventChoice': resolveEvent(run, action.choice); sfx.card(); break;
  }
  // Reward/victory/defeat can also arrive from a card play.
  if (run.screen === 'victory') sfx.win();
  if (run.screen === 'defeat') sfx.lose();
  announce();
}

function toCanvas(ev) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (ev.clientX - rect.left) * (W / rect.width),
    y: (ev.clientY - rect.top) * (H / rect.height),
  };
}
canvas.addEventListener('mousemove', (ev) => { mouse = toCanvas(ev); });
canvas.addEventListener('click', (ev) => {
  const p = toCanvas(ev);
  // Topmost hitbox wins: later boxes were drawn later.
  for (let i = hitboxes.length - 1; i >= 0; i--) {
    const b = hitboxes[i];
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      act(b.action);
      return;
    }
  }
  run.selected = null;
});
window.addEventListener('keydown', (ev) => {
  const k = ev.key.toLowerCase();
  if (k === 'escape') { run.overlay = null; run.selected = null; return; }
  if (k === 'd') { run.overlay = run.overlay === 'deck' ? null : 'deck'; return; }
  if (k === 'm') { toggleMute(); return; }
  if (run.screen === 'title' && (k === 'enter' || k === ' ')) { act({ kind: 'start' }); return; }
  if (run.screen === 'combat' && run.combat) {
    if (k === 'e') { act({ kind: 'endTurn' }); return; }
    const idx = Number(k) - 1;
    if (idx >= 0 && idx < run.combat.hand.length) {
      const card = run.combat.hand[idx];
      const d = CARDS[card.id];
      if (!d.target) {
        if (playCard(run, card, null)) sfx.hit();
        announce();
      } else {
        run.selected = card; sfx.card();
      }
    }
  }
});

function frame(t) {
  render(ctx, run, t, mouse);
  requestAnimationFrame(frame);
}
announce();
requestAnimationFrame(frame);
// Exposed for local play-testing in devtools; harmless in production.
window.__vesperine = { get run() { return run; }, act };
