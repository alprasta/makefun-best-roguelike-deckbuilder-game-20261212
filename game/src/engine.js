// Vesperine run engine: the map of cars, combat with intents, rewards,
// shop, rest, events and the boss at the end of the line. Pure state
// transitions — rendering and input live elsewhere, so a staged
// screenshot is a real run driven to a real state.

import { CARDS, CARD_POOL, RELICS, POTIONS, ENEMIES, ENCOUNTERS, EVENTS } from './data.js';
import { makeRng } from './random.js';

let uid = 1;
export const mkCard = (id, up = false) => ({ uid: uid++, id, up });

export function cardDef(card) { return CARDS[card.id]; }
export function cardText(card) { const d = CARDS[card.id]; return card.up ? d.up : d.text; }
export function cardName(card) { return CARDS[card.id].name + (card.up ? '+' : ''); }
const v = (card, key) => {
  const d = CARDS[card.id];
  return card.up && d[key + 'Up'] !== undefined ? d[key + 'Up'] : d[key];
};

export function newRun(seed) {
  const rng = makeRng(seed);
  const deck = [];
  for (let i = 0; i < 5; i++) deck.push(mkCard('shovel'));
  for (let i = 0; i < 4; i++) deck.push(mkCard('brake'));
  deck.push(mkCard('flare'));
  const run = {
    seed, rng, screen: 'title', hp: 78, maxHp: 78, gold: 99,
    deck, relics: [], potions: ['steam', null],
    map: buildMap(rng), floor: -1, node: null,
    combat: null, reward: null, shop: null, event: null, rest: null,
    log: [], floater: [], shake: 0, turnCount: 0, kills: 0,
    message: '', overlay: null, selected: null, hoverCard: null,
    stats: { cardsPlayed: 0, damageDealt: 0, goldEarned: 0 },
  };
  return run;
}

// 15 floors of branching cars; floor 14 is the boss, floor 13 a rest,
// floor 8 treasure. Edges only to the next floor, within one lane.
export function buildMap(rng) {
  const floors = [];
  const FLOORS = 15;
  for (let f = 0; f < FLOORS; f++) {
    let count = f === FLOORS - 1 ? 1 : rng.int(2, 4);
    if (f === 0) count = rng.int(2, 3);
    const lanes = f === FLOORS - 1 ? [2] : rng.shuffle([0, 1, 2, 3, 4, 5]).slice(0, count).sort((a, b) => a - b);
    const nodes = lanes.map((lane) => {
      let type = 'combat';
      if (f === FLOORS - 1) type = 'boss';
      else if (f === FLOORS - 2) type = 'rest';
      else if (f === 8) type = 'treasure';
      else if (f > 0) {
        const r = rng.next();
        if (f >= 4 && r < 0.16) type = 'elite';
        else if (r < 0.30) type = 'event';
        else if (r < 0.42) type = 'rest';
        else if (r < 0.54) type = 'shop';
      }
      return { floor: f, lane, type, next: [], done: false, id: f + ':' + lane };
    });
    floors.push(nodes);
  }
  for (let f = 0; f < FLOORS - 1; f++) {
    for (const n of floors[f]) {
      const cands = floors[f + 1].filter(m => Math.abs(m.lane - n.lane) <= 2);
      const sorted = cands.sort((a, b) => Math.abs(a.lane - n.lane) - Math.abs(b.lane - n.lane));
      n.next = sorted.slice(0, rng.int(1, Math.min(2, sorted.length))).map(m => m.id);
      if (!n.next.length && floors[f + 1].length) n.next = [floors[f + 1][0].id];
    }
    // every next-floor node reachable from somewhere
    for (const m of floors[f + 1]) {
      if (!floors[f].some(n => n.next.includes(m.id))) {
        const near = floors[f].slice().sort((a, b) => Math.abs(a.lane - m.lane) - Math.abs(b.lane - m.lane))[0];
        if (near && !near.next.includes(m.id)) near.next.push(m.id);
      }
    }
  }
  return floors;
}

export function nodeById(run, id) {
  for (const floor of run.map) for (const n of floor) if (n.id === id) return n;
  return null;
}
export function reachable(run) {
  if (!run.node) return run.map[0];
  return run.node.next.map(id => nodeById(run, id)).filter(Boolean);
}

function gainGold(run, amt) {
  if (run.relics.includes('goldwatch')) amt = Math.round(amt * 1.3);
  run.gold += amt; run.stats.goldEarned += amt;
  return amt;
}
function heal(run, amt) { run.hp = Math.min(run.maxHp, run.hp + amt); }
function randomCardId(run, rareBoost = 0) {
  const r = run.rng.next();
  const want = r < 0.08 + rareBoost ? 'rare' : r < 0.42 ? 'uncommon' : 'common';
  const pool = CARD_POOL.filter(id => CARDS[id].rarity === want);
  return run.rng.pick(pool.length ? pool : CARD_POOL);
}
function randomRelic(run) {
  const pool = Object.keys(RELICS).filter(id => !run.relics.includes(id));
  return pool.length ? run.rng.pick(pool) : null;
}
function addPotion(run) {
  const i = run.potions.indexOf(null);
  if (i === -1) return null;
  const id = run.rng.pick(Object.keys(POTIONS));
  run.potions[i] = id;
  return id;
}

export function enterNode(run, node) {
  run.node = node; run.floor = node.floor; node.done = true;
  run.selected = null; run.overlay = null;
  if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') {
    startCombat(run, node.type);
  } else if (node.type === 'rest') {
    run.screen = 'rest'; run.rest = { used: false };
  } else if (node.type === 'shop') {
    run.screen = 'shop';
    run.shop = {
      cards: [0, 1, 2, 3, 4].map(() => {
        const id = randomCardId(run, 0.1);
        return { card: mkCard(id), price: CARDS[id].rarity === 'rare' ? 150 : CARDS[id].rarity === 'uncommon' ? 95 : 55, sold: false };
      }),
      relic: (() => { const id = randomRelic(run); return id ? { id, price: 160, sold: false } : null; })(),
      potion: { id: run.rng.pick(Object.keys(POTIONS)), price: 45, sold: false },
      removePrice: 75, removed: false,
    };
  } else if (node.type === 'treasure') {
    const id = randomRelic(run);
    if (id) run.relics.push(id);
    const gold = gainGold(run, run.rng.int(35, 60));
    run.screen = 'treasure';
    run.reward = { gold, relic: id, cards: [], kind: 'treasure' };
  } else if (node.type === 'event') {
    run.screen = 'event';
    run.event = { ...run.rng.pick(EVENTS), resolved: '' };
  }
}

export function spawnEnemy(run, id, scale) {
  const d = ENEMIES[id];
  const hp = Math.round(run.rng.int(d.hp[0], d.hp[1]) * scale);
  return {
    id, name: d.name, kind: d.kind, hue: d.hue, hp, maxHp: hp, block: 0,
    strength: 0, weak: 0, vuln: 0, cinders: run.relics.includes('ghostticket') ? 2 : 0,
    moveIdx: run.rng.int(0, d.moves.length - 1), intent: null, flash: 0, dead: false,
    elite: !!d.elite, boss: !!d.boss,
  };
}

export function startCombat(run, kind) {
  const tier = run.floor <= 3 ? 'early' : run.floor <= 8 ? 'mid' : 'late';
  const group = kind === 'boss' ? ENCOUNTERS.boss[0]
    : kind === 'elite' ? run.rng.pick(ENCOUNTERS.elite)
    : run.rng.pick(ENCOUNTERS[tier]);
  const scale = 1 + run.floor * 0.028;
  const c = {
    kind, turn: 0, energy: 3, maxEnergy: 3, block: 0, strength: 0,
    weak: 0, vuln: 0, cinders: 0, nextEnergy: 0, powers: [],
    drawPile: run.rng.shuffle(run.deck.map(card => ({ ...card }))),
    hand: [], discard: [], exhaust: [],
    enemies: group.map(id => spawnEnemy(run, id, kind === 'boss' ? 1 : scale)),
    over: false,
  };
  run.combat = c; run.screen = 'combat'; run.selected = null;
  if (run.relics.includes('brasskey')) c.block += 8;
  if (run.relics.includes('bellrope')) c.strength += 1;
  log(run, kind === 'boss' ? 'Conductor Vesper rises from the last car.' : 'The car door slams shut behind you.');
  startTurn(run, true);
}

function log(run, text) { run.log.push(text); if (run.log.length > 6) run.log.shift(); }
function float(run, x, y, text, colour) { run.floater.push({ x, y, text, colour, t: 0 }); }

function drawCards(run, n) {
  const c = run.combat;
  for (let i = 0; i < n; i++) {
    if (!c.drawPile.length) {
      if (!c.discard.length) return;
      c.drawPile = run.rng.shuffle(c.discard); c.discard = [];
    }
    if (c.hand.length < 10) c.hand.push(c.drawPile.pop());
    else c.discard.push(c.drawPile.pop());
  }
}

export function rollIntent(run, e) {
  const moves = ENEMIES[e.id].moves;
  e.intent = moves[e.moveIdx % moves.length];
  e.moveIdx++;
}
export function intentText(e) {
  const m = e.intent; if (!m) return '';
  if (m.k === 'atk') {
    let d = m.d + e.strength;
    if (e.weak > 0) d = Math.floor(d * 0.75);
    return '⚔ ' + d + (m.h ? '×' + m.h : '');
  }
  if (m.k === 'block') return '🛡 ' + m.d;
  if (m.k === 'buff') return '⬆ +' + m.d + ' Str';
  if (m.k === 'debuff') return '☠ ' + [m.weak ? m.weak + ' Weak' : '', m.vuln ? m.vuln + ' Vuln' : ''].filter(Boolean).join(' ');
  if (m.k === 'cinders') return '🔥 ' + m.d + ' Cinders';
  return '';
}

function startTurn(run, first = false) {
  const c = run.combat;
  c.turn++; run.turnCount++;
  c.block = first ? c.block : 0;
  c.maxEnergy = 3 + (run.relics.includes('conductorswatch') && c.turn % 2 === 0 ? 1 : 0);
  c.energy = c.maxEnergy + c.nextEnergy; c.nextEnergy = 0;
  if (first && run.relics.includes('coalbag')) c.energy += 1;
  for (const p of c.powers) {
    if (p.kind === 'coalheart') c.block += p.amt;
  }
  let draw = 5;
  if (first && run.relics.includes('timetable2')) draw += 1;
  for (const p of c.powers) if (p.kind === 'ghostcrew') draw += p.amt;
  drawCards(run, draw);
  for (const e of c.enemies) if (!e.dead) rollIntent(run, e);
  if (c.weak > 0) c.weak--;
  if (c.vuln > 0) c.vuln--;
}

function damageEnemy(run, e, raw, ignoreBlock = false) {
  const c = run.combat;
  let dmg = raw;
  if (e.vuln > 0) dmg = Math.floor(dmg * 1.5);
  if (!ignoreBlock && e.block > 0) {
    const absorbed = Math.min(e.block, dmg);
    e.block -= absorbed; dmg -= absorbed;
  }
  e.hp -= dmg; e.flash = 1;
  run.stats.damageDealt += dmg;
  float(run, e.x || 900, (e.y || 300) - 90, dmg > 0 ? '-' + dmg : 'Blocked', dmg > 0 ? '#ffd166' : '#9ad1ff');
  if (e.hp <= 0 && !e.dead) {
    e.dead = true; e.hp = 0; run.kills++;
    log(run, e.name + ' dissolves into timetable ash.');
    float(run, e.x || 900, (e.y || 300) - 130, 'DEFEATED', '#ff8fa3');
  }
  return dmg;
}

function damagePlayer(run, raw) {
  const c = run.combat;
  let dmg = raw;
  if (c.vuln > 0) dmg = Math.floor(dmg * 1.5);
  if (run.relics.includes('sootcloak') && dmg > 0) dmg = Math.max(0, dmg - 1);
  if (c.block > 0) {
    const absorbed = Math.min(c.block, dmg);
    c.block -= absorbed; dmg -= absorbed;
  }
  run.hp -= dmg; run.shake = dmg > 0 ? 1 : 0.3;
  float(run, 250, 300, dmg > 0 ? '-' + dmg + ' HP' : 'Blocked', dmg > 0 ? '#ff6b6b' : '#9ad1ff');
  if (run.hp <= 0) { run.hp = 0; run.screen = 'defeat'; c.over = true; }
  return dmg;
}

export function playCard(run, card, target) {
  const c = run.combat;
  const d = CARDS[card.id];
  if (!c || c.over || c.energy < d.cost) return false;
  if (d.target && (!target || target.dead)) return false;
  c.energy -= d.cost;
  c.hand = c.hand.filter(h => h.uid !== card.uid);
  run.stats.cardsPlayed++;
  run.selected = null;
  const atkBonus = c.strength + (c.weak > 0 ? -999 : 0);
  const hit = (e, base) => {
    let dmg = base + c.strength;
    if (c.weak > 0) dmg = Math.floor(dmg * 0.75);
    return damageEnemy(run, e, Math.max(0, dmg));
  };
  if (v(card, 'dmg') !== undefined && !d.dmgBlock) {
    const hits = d.hits || 1;
    for (let i = 0; i < hits && target && !target.dead; i++) hit(target, v(card, 'dmg'));
    if (target && target.dead && v(card, 'goldKill')) {
      const g = gainGold(run, v(card, 'goldKill'));
      float(run, target.x || 900, 200, '+' + g + ' gold', '#ffe08a');
    }
  }
  if (d.dmgBlock) hit(target, c.block + (card.up ? d.dmgBlockUp : 0));
  if (v(card, 'dmgAll') !== undefined) {
    for (const e of c.enemies) if (!e.dead) hit(e, v(card, 'dmgAll'));
  }
  if (target && v(card, 'cinders')) target.cinders += v(card, 'cinders');
  if (v(card, 'cindersAll')) for (const e of c.enemies) if (!e.dead) e.cinders += v(card, 'cindersAll');
  if (target && v(card, 'weak')) target.weak += v(card, 'weak');
  if (target && v(card, 'vuln')) target.vuln += v(card, 'vuln');
  if (v(card, 'block')) { c.block += v(card, 'block'); float(run, 250, 330, '+' + v(card, 'block') + ' Block', '#9ad1ff'); }
  if (v(card, 'draw')) drawCards(run, v(card, 'draw'));
  if (v(card, 'energy')) c.energy += v(card, 'energy');
  if (v(card, 'nextEnergy')) c.nextEnergy += v(card, 'nextEnergy');
  if (v(card, 'heal')) { heal(run, v(card, 'heal')); float(run, 250, 270, '+' + v(card, 'heal') + ' HP', '#8affc1'); }
  if (v(card, 'strength')) { c.strength += v(card, 'strength'); float(run, 250, 240, '+' + v(card, 'strength') + ' Strength', '#ffb3c6'); }
  if (d.power) {
    c.powers.push({ kind: d.power, amt: v(card, 'powerAmt'), name: d.name });
    log(run, d.name + ' settles over the car.');
  }
  if (d.type === 'attack') {
    for (const p of c.powers) if (p.kind === 'vigil') c.block += p.amt;
  }
  if (d.type === 'skill' && run.relics.includes('ironshoes')) c.block += 4;
  log(run, 'Played ' + cardName(card) + (d.target && target ? ' on ' + target.name : '') + '.');
  if (d.exhaust || d.type === 'power') c.exhaust.push(card);
  else c.discard.push(card);
  checkCombatEnd(run);
  return true;
}

export function usePotion(run, index) {
  const c = run.combat;
  const id = run.potions[index];
  if (!id || !c || c.over) return false;
  run.potions[index] = null;
  if (id === 'ember') {
    const alive = c.enemies.filter(e => !e.dead);
    if (alive.length) damageEnemy(run, run.rng.pick(alive), 12, true);
  } else if (id === 'steam') c.block += 12;
  else if (id === 'coal') c.energy += 2;
  else if (id === 'moon') heal(run, 12);
  log(run, 'Drank ' + POTIONS[id].name + '.');
  checkCombatEnd(run);
  return true;
}

export function endTurn(run) {
  const c = run.combat;
  if (!c || c.over) return;
  c.discard.push(...c.hand); c.hand = [];
  // Cinders burn at the end of the player's turn, then enemies act.
  for (const e of c.enemies) {
    if (!e.dead && e.cinders > 0) {
      damageEnemy(run, e, e.cinders, true);
      e.cinders = Math.max(0, e.cinders - 1);
    }
  }
  if (checkCombatEnd(run)) return;
  if (c.cinders > 0) {
    run.hp -= c.cinders;
    float(run, 250, 300, '-' + c.cinders + ' cinders', '#ff9f43');
    c.cinders = Math.max(0, c.cinders - 1);
    if (run.hp <= 0) { run.hp = 0; run.screen = 'defeat'; c.over = true; return; }
  }
  for (const e of c.enemies) {
    if (e.dead) continue;
    e.block = 0;
    const m = e.intent;
    if (m) {
      if (m.k === 'atk') {
        const hits = m.h || 1;
        for (let i = 0; i < hits; i++) {
          let dmg = m.d + e.strength;
          if (e.weak > 0) dmg = Math.floor(dmg * 0.75);
          damagePlayer(run, Math.max(0, dmg));
          if (run.screen === 'defeat') return;
        }
        log(run, e.name + ' strikes for ' + m.d + (hits > 1 ? '×' + hits : '') + '.');
      } else if (m.k === 'block') { e.block += m.d; log(run, e.name + ' braces behind luggage.'); }
      else if (m.k === 'buff') { e.strength += m.d; log(run, e.name + ' gathers steam (+' + m.d + ' Strength).'); }
      else if (m.k === 'debuff') {
        if (m.weak) c.weak += m.weak;
        if (m.vuln) c.vuln += m.vuln;
        log(run, e.name + ' marks you for the next stop.');
      } else if (m.k === 'cinders') { c.cinders += m.d; log(run, e.name + ' showers you in cinders.'); }
    }
    if (e.weak > 0) e.weak--;
    if (e.vuln > 0) e.vuln--;
  }
  startTurn(run);
}

function checkCombatEnd(run) {
  const c = run.combat;
  if (!c || c.over) return true;
  if (c.enemies.every(e => e.dead)) {
    c.over = true;
    heal(run, 2); // the train rolls on; you catch your breath
    if (run.relics.includes('emberheart')) heal(run, 6);
    if (c.kind === 'boss') { run.screen = 'victory'; return true; }
    const base = c.kind === 'elite' ? run.rng.int(55, 80) : run.rng.int(18, 38);
    const gold = gainGold(run, base);
    const cards = [0, 1, 2].map(() => mkCard(randomCardId(run, c.kind === 'elite' ? 0.25 : 0)));
    let relic = null;
    if (c.kind === 'elite') { relic = randomRelic(run); if (relic) run.relics.push(relic); }
    const potion = run.rng.chance(0.35) ? addPotion(run) : null;
    run.reward = { gold, cards, relic, potion, kind: c.kind, picked: false };
    run.screen = 'reward';
    return true;
  }
  return false;
}

export function pickRewardCard(run, card) {
  if (card) run.deck.push(mkCard(card.id, card.up));
  run.reward = null;
  run.screen = 'map';
}
export function skipReward(run) { run.reward = null; run.screen = 'map'; }

export function restHeal(run) {
  heal(run, Math.round(run.maxHp * 0.3));
  run.rest.used = true;
}
export function restUpgrade(run, cardUid) {
  const card = run.deck.find(c => c.uid === cardUid && !c.up);
  if (card) card.up = true;
  run.rest.used = true;
}

export function shopBuyCard(run, item) {
  if (item.sold || run.gold < item.price) return false;
  run.gold -= item.price; item.sold = true;
  run.deck.push(mkCard(item.card.id));
  return true;
}
export function shopBuyRelic(run) {
  const s = run.shop;
  if (!s.relic || s.relic.sold || run.gold < s.relic.price) return false;
  run.gold -= s.relic.price; s.relic.sold = true;
  run.relics.push(s.relic.id);
  return true;
}
export function shopBuyPotion(run) {
  const s = run.shop;
  if (s.potion.sold || run.gold < s.potion.price) return false;
  const i = run.potions.indexOf(null);
  if (i === -1) return false;
  run.gold -= s.potion.price; s.potion.sold = true;
  run.potions[i] = s.potion.id;
  return true;
}
export function shopRemove(run, cardUid) {
  const s = run.shop;
  if (s.removed || run.gold < s.removePrice) return false;
  const i = run.deck.findIndex(c => c.uid === cardUid);
  if (i === -1) return false;
  run.gold -= s.removePrice; s.removed = true;
  run.deck.splice(i, 1);
  return true;
}

export function resolveEvent(run, choice) {
  const ev = run.event;
  if (choice.needGold && run.gold < choice.needGold) return false;
  if (choice.needGold) run.gold -= choice.needGold;
  let text = '';
  switch (choice.effect) {
    case 'relic': { const id = randomRelic(run); if (id) { run.relics.push(id); text = 'She presses the ' + RELICS[id].name + ' into your palm. It is warm.'; } else text = 'She has nothing left to give.'; break; }
    case 'rob': { const g = gainGold(run, 60); run.hp -= 6; text = 'The coins are real. So is the cold that follows you (+' + g + ' gold, -6 HP).'; break; }
    case 'cardHp': { const id = randomCardId(run, 0.15); run.deck.push(mkCard(id)); run.hp -= 5; text = 'Your fingers close on ' + CARDS[id].name + ' (-5 HP).'; break; }
    case 'heal': heal(run, 14); text = 'It tastes of rain and Sunday roasts. Heal 14 HP.'; break;
    case 'upgrade': { const pool = run.deck.filter(c => !c.up); if (pool.length) { const c = run.rng.pick(pool); c.up = true; text = cardName(c) + ' — the tag rewrites itself.'; } else text = 'Every card already shines.'; break; }
    case 'remove': { if (run.deck.length > 5) { const c = run.rng.pick(run.deck); run.deck = run.deck.filter(x => x.uid !== c.uid); text = CARDS[c.id].name + ' burns without smoke.'; } else text = 'Your deck is too thin to burn.'; break; }
    case 'maxhp': run.maxHp += 2; heal(run, 2); text = 'Somewhere, a track clicks into place. +2 max HP.'; break;
    case 'potionGold': { const p = addPotion(run); const g = gainGold(run, 40); text = 'A bottle rolls out' + (p ? ' (' + POTIONS[p].name + ')' : '') + ' with +' + g + ' gold.'; break; }
    case 'weep': { if (run.rng.chance(0.5)) { const id = randomRelic(run); if (id) run.relics.push(id); text = 'The weeping stops. Something kind was listening.' + (id ? ' Gained ' + RELICS[id].name + '.' : ''); } else { run.hp -= 8; text = 'The weeping gets louder, inside your ribs (-8 HP).'; } break; }
    default: text = 'The train rolls on.';
  }
  if (run.hp <= 0) { run.hp = 0; run.screen = 'defeat'; return true; }
  ev.resolved = text;
  return true;
}
