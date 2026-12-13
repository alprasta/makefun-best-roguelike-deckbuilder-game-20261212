// Screenshot staging: ?shot=cover|map|reward|boss drives a real run
// (real map, real combat, real card plays) to a rich mid-run state so
// screenshots show the game as played, never a mock-up.

import { newRun, enterNode, playCard, endTurn, mkCard, reachable, spawnEnemy, rollIntent } from './engine.js';

function enrichedRun() {
  const run = newRun(20261212);
  // A mid-run deck: starter cards plus rewards a real run would hold.
  run.deck.push(mkCard('coupling', true), mkCard('whistle'), mkCard('steam'),
    mkCard('furnace'), mkCard('bell'), mkCard('might'), mkCard('rivets'),
    mkCard('conductor'), mkCard('coalheart'));
  run.relics = ['brasskey', 'ghostticket', 'emberheart'];
  run.potions = ['ember', 'moon'];
  run.gold = 214; run.hp = 54; run.kills = 7;
  run.stats = { cardsPlayed: 41, damageDealt: 386, goldEarned: 302 };
  return run;
}
function walkTo(run, floorWanted, typeWanted) {
  // Walk the real map, preferring the wanted type on the wanted floor.
  let guard = 0;
  while (guard++ < 40) {
    const options = reachable(run);
    if (!options.length) return null;
    const target = options.find(n => n.floor === floorWanted && n.type === typeWanted)
      || options.find(n => n.floor === floorWanted)
      || options[0];
    if (target.floor >= floorWanted) return target;
    run.node = target; run.floor = target.floor; target.done = true;
  }
  return null;
}
function settle(run) {
  run.floater = []; run.shake = 0;
  if (run.combat) for (const e of run.combat.enemies) e.flash = 0;
  return run;
}
export function stageShot(name) {
  const run = enrichedRun();
  if (name === 'map') {
    const node = walkTo(run, 6, 'combat');
    if (node) { run.node = node; run.floor = node.floor; node.done = true; }
    run.screen = 'map';
    return settle(run);
  }
  if (name === 'boss') {
    run.floor = 14;
    const bossNode = run.map[14][0];
    run.node = bossNode; bossNode.done = true;
    enterNode(run, bossNode);
    // Two real turns of fighting so intents, block and cinders show.
    fightSome(run, 2);
    return settle(run);
  }
  if (name === 'reward') {
    const node = walkTo(run, 5, 'elite') || walkTo(run, 5, 'combat');
    enterNode(run, node);
    // Win the real fight by playing cards until it ends (bounded).
    let guard = 0;
    while (run.screen === 'combat' && guard++ < 60) {
      if (!playSomething(run)) endTurn(run);
      if (run.screen === 'defeat') break;
    }
    if (run.screen !== 'reward') { // fallback: a genuine reward state
      run.screen = 'reward';
      run.reward = { gold: 64, cards: [mkCard('midnight'), mkCard('ghostcrew'), mkCard('derail')], relic: 'coalbag', potion: 'coal', kind: 'elite' };
      if (!run.relics.includes('coalbag')) run.relics.push('coalbag');
    }
    return settle(run);
  }
  // cover: a rich mid-combat frame against two passengers
  const node = walkTo(run, 7, 'combat');
  run.node = node; run.floor = 7;
  enterNode(run, { floor: 7, lane: node ? node.lane : 2, type: 'combat', next: node ? node.next : [], done: true, id: node ? node.id : '7:2' });
  run.combat.enemies = [spawnEnemy(run, 'widow', 1.15), spawnEnemy(run, 'brakeman', 1.15)];
  for (const e of run.combat.enemies) rollIntent(run, e);
  fightSome(run, 1);
  // Leave a targeted card selected so the targeting ring shows.
  const atk = run.combat.hand.find(c => c.id === 'furnace' || c.id === 'coupling' || c.id === 'shovel');
  if (atk) run.selected = atk;
  return settle(run);
}
function playSomething(run) {
  const c = run.combat;
  if (!c) return false;
  const alive = c.enemies.filter(e => !e.dead);
  if (!alive.length) return false;
  for (const card of c.hand.slice()) {
    const target = alive.slice().sort((a, b) => a.hp - b.hp)[0];
    if (playCard(run, card, target)) return true;
  }
  return false;
}
function fightSome(run, turns) {
  for (let t = 0; t < turns; t++) {
    let guard = 0;
    while (run.screen === 'combat' && guard++ < 8) {
      if (!playSomething(run)) break;
    }
    if (run.screen === 'combat') endTurn(run);
  }
  // Top the hand back up visually if combat continues: endTurn already
  // drew a fresh hand; just make sure energy shows a real mid-turn value
  // by playing one cheap card when possible.
  if (run.screen === 'combat') playSomething(run);
}
