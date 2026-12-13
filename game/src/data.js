// Vesperine — card, enemy, relic and potion tables. Every name, number
// and flavour line here is original to this game: a night train that
// only stops for the dead, and the stoker who deals its tickets.

export const CARDS = {
  shovel:   { name:'Shovel Coal', cost:1, type:'attack', rarity:'starter', target:true,  art:'shovel',  text:'Deal 6 damage.', up:'Deal 9 damage.', dmg:6, dmgUp:9 },
  brake:    { name:'Iron Brake', cost:1, type:'skill', rarity:'starter', target:false, art:'shield', text:'Gain 5 Block.', up:'Gain 8 Block.', block:5, blockUp:8 },
  flare:    { name:'Signal Flare', cost:1, type:'attack', rarity:'starter', target:true, art:'flare', text:'Deal 4 damage. Apply 2 Cinders.', up:'Deal 6 damage. Apply 3 Cinders.', dmg:4, dmgUp:6, cinders:2, cindersUp:3 },
  coupling: { name:'Heavy Coupling', cost:2, type:'attack', rarity:'common', target:true, art:'chain', text:'Deal 14 damage.', up:'Deal 19 damage.', dmg:14, dmgUp:19 },
  timetable:{ name:'Torn Timetable', cost:0, type:'skill', rarity:'common', target:false, art:'paper', text:'Draw 2 cards. Exhaust.', up:'Draw 3 cards. Exhaust.', draw:2, drawUp:3, exhaust:true },
  steam:    { name:'Steam Veil', cost:1, type:'skill', rarity:'common', target:false, art:'steam', text:'Gain 7 Block. Draw 1 card.', up:'Gain 10 Block. Draw 1 card.', block:7, blockUp:10, draw:1, drawUp:1 },
  whistle:  { name:'Banshee Whistle', cost:1, type:'attack', rarity:'common', target:false, art:'whistle', text:'Deal 5 damage to ALL enemies.', up:'Deal 8 damage to ALL enemies.', dmgAll:5, dmgAllUp:8 },
  stoke:    { name:'Stoke the Boiler', cost:0, type:'skill', rarity:'common', target:false, art:'flame', text:'Gain 1 Energy. Exhaust.', up:'Gain 2 Energy. Exhaust.', energy:1, energyUp:2, exhaust:true },
  rivets:   { name:'Rivet Storm', cost:1, type:'attack', rarity:'common', target:true, art:'rivet', text:'Deal 3 damage 3 times.', up:'Deal 4 damage 3 times.', hits:3, dmg:3, dmgUp:4 },
  conductor:{ name:"Conductor's Glare", cost:1, type:'skill', rarity:'common', target:true, art:'eye', text:'Apply 2 Weak and 2 Vulnerable.', up:'Apply 3 Weak and 3 Vulnerable.', weak:2, weakUp:3, vuln:2, vulnUp:3 },
  coalheart:{ name:'Coal Heart', cost:1, type:'power', rarity:'uncommon', target:false, art:'heart', text:'At the start of your turn, gain 3 Block.', up:'At the start of your turn, gain 5 Block.', power:'coalheart', powerAmt:3, powerAmtUp:5 },
  furnace:  { name:'Open Furnace', cost:2, type:'attack', rarity:'uncommon', target:true, art:'furnace', text:'Deal 10 damage. Apply 4 Cinders.', up:'Deal 14 damage. Apply 6 Cinders.', dmg:10, dmgUp:14, cinders:4, cindersUp:6 },
  sidings:  { name:'Dead Sidings', cost:1, type:'skill', rarity:'uncommon', target:false, art:'track', text:'Gain 11 Block. Gain 2 Energy next turn.', up:'Gain 15 Block. Gain 2 Energy next turn.', block:11, blockUp:15, nextEnergy:2, nextEnergyUp:2 },
  ticket:   { name:'One-Way Ticket', cost:1, type:'attack', rarity:'uncommon', target:true, art:'ticket', text:'Deal 8 damage. If this kills, gain 25 gold.', up:'Deal 12 damage. If this kills, gain 40 gold.', dmg:8, dmgUp:12, goldKill:25, goldKillUp:40 },
  bell:     { name:'Station Bell', cost:1, type:'skill', rarity:'uncommon', target:false, art:'bell', text:'Draw 2 cards. Gain 4 Block.', up:'Draw 3 cards. Gain 6 Block.', draw:2, drawUp:3, block:4, blockUp:6 },
  might:    { name:'Boiler Pressure', cost:1, type:'power', rarity:'uncommon', target:false, art:'gauge', text:'Gain 2 Strength.', up:'Gain 3 Strength.', strength:2, strengthUp:3 },
  derail:   { name:'Derailment', cost:3, type:'attack', rarity:'rare', target:false, art:'crash', text:'Deal 18 damage to ALL enemies. Exhaust.', up:'Deal 26 damage to ALL enemies. Exhaust.', dmgAll:18, dmgAllUp:26, exhaust:true },
  midnight: { name:'Midnight Express', cost:2, type:'attack', rarity:'rare', target:true, art:'train', text:'Deal 9 damage twice. Draw 1 card.', up:'Deal 12 damage twice. Draw 2 cards.', hits:2, dmg:9, dmgUp:12, draw:1, drawUp:2 },
  ghostcrew:{ name:'Ghost Crew', cost:2, type:'power', rarity:'rare', target:false, art:'ghost', text:'At the start of your turn, draw 1 extra card.', up:'At the start of your turn, draw 2 extra cards.', power:'ghostcrew', powerAmt:1, powerAmtUp:2 },
  laststop: { name:'The Last Stop', cost:2, type:'skill', rarity:'rare', target:false, art:'moon', text:'Gain 16 Block. Heal 4 HP. Exhaust.', up:'Gain 22 Block. Heal 7 HP. Exhaust.', block:16, blockUp:22, heal:4, healUp:7, exhaust:true },
  ashfall:  { name:'Ashfall', cost:1, type:'attack', rarity:'uncommon', target:false, art:'ash', text:'Apply 3 Cinders to ALL enemies.', up:'Apply 5 Cinders to ALL enemies.', cindersAll:3, cindersAllUp:5 },
  lantern:  { name:'Green Lantern', cost:1, type:'skill', rarity:'common', target:false, art:'lantern', text:'Heal 5 HP. Exhaust.', up:'Heal 8 HP. Exhaust.', heal:5, healUp:8, exhaust:true },
  switchback:{ name:'Switchback', cost:0, type:'attack', rarity:'common', target:true, art:'switch', text:'Deal 4 damage. Draw 1 card.', up:'Deal 7 damage. Draw 1 card.', dmg:4, dmgUp:7, draw:1, drawUp:1 },
  plating:  { name:'Riveted Plating', cost:2, type:'skill', rarity:'uncommon', target:false, art:'plate', text:'Gain 14 Block.', up:'Gain 20 Block.', block:14, blockUp:20 },
  soot:     { name:'Soot in the Eyes', cost:0, type:'skill', rarity:'common', target:true, art:'soot', text:'Apply 2 Weak. Exhaust.', up:'Apply 3 Weak. Exhaust.', weak:2, weakUp:3, exhaust:true },
  overdrive:{ name:'Overdrive', cost:1, type:'skill', rarity:'rare', target:false, art:'gear', text:'Gain 2 Energy. Draw 2 cards. Exhaust.', up:'Gain 3 Energy. Draw 2 cards. Exhaust.', energy:2, energyUp:3, draw:2, drawUp:2, exhaust:true },
  epitaph:  { name:'Epitaph', cost:1, type:'attack', rarity:'uncommon', target:true, art:'stone', text:'Deal damage equal to your Block.', up:'Deal damage equal to your Block + 6.', dmgBlock:true, dmgBlockUp:6 },
  vigil:    { name:'Night Vigil', cost:1, type:'power', rarity:'uncommon', target:false, art:'candle', text:'Whenever you play an Attack, gain 2 Block.', up:'Whenever you play an Attack, gain 3 Block.', power:'vigil', powerAmt:2, powerAmtUp:3 },
};

export const CARD_POOL = Object.keys(CARDS).filter(id => CARDS[id].rarity !== 'starter');

export const RELICS = {
  brasskey: { name:'Brass Master Key', art:'key', text:'Start each combat with 8 Block.' },
  coalbag:  { name:'Bottomless Coal Bag', art:'bag', text:'Start each combat with 1 extra Energy.' },
  timetable2:{ name:'Punctual Timetable', art:'paper', text:'Draw 1 extra card on turn 1.' },
  emberheart:{ name:'Ember Heart', art:'heart', text:'Heal 6 HP after every combat.' },
  ironshoes:{ name:'Iron-Soled Shoes', art:'shoe', text:'Gain 4 Block whenever you play a Skill.' },
  ghostticket:{ name:'Ghost Ticket', art:'ticket', text:'Enemies start with 2 Cinders.' },
  conductorswatch:{ name:"Conductor's Watch", art:'watch', text:'+1 max Energy every other turn (even turns).' },
  sootcloak:{ name:'Soot Cloak', art:'cloak', text:'Take 1 less damage from every hit.' },
  goldwatch:{ name:'Melted Gold Watch', art:'watch', text:'Gain 30% more gold.' },
  bellrope: { name:'Bell Rope', art:'bell', text:'Start each combat with 1 Strength.' },
};

export const POTIONS = {
  ember: { name:'Ember Draught', art:'flask', text:'Deal 12 damage to a random enemy.' },
  steam: { name:'Steam Tonic', art:'flask', text:'Gain 12 Block.' },
  coal:  { name:'Liquid Coal', art:'flask', text:'Gain 2 Energy.' },
  moon:  { name:'Moonwater', art:'flask', text:'Heal 12 HP.' },
};

// Enemy intents cycle through `moves`: atk (damage x hits), block,
// buff (strength), debuff (weak/vuln on player), cinders (on player),
// summon is boss-only flavour handled as buff+attack.
export const ENEMIES = {
  porter:   { name:'Hollow Porter', hp:[28,34], hue:265, kind:'porter', moves:[{k:'atk',d:7},{k:'atk',d:9},{k:'block',d:8}] },
  ticketless:{ name:'The Ticketless', hp:[24,30], hue:200, kind:'shade', moves:[{k:'atk',d:6,h:2},{k:'debuff',weak:1},{k:'atk',d:11}] },
  sootimp:  { name:'Soot Imp', hp:[18,24], hue:20, kind:'imp', moves:[{k:'atk',d:5},{k:'cinders',d:2},{k:'atk',d:8}] },
  brakeman: { name:'Brakeman Wraith', hp:[36,44], hue:160, kind:'wraith', moves:[{k:'block',d:10},{k:'atk',d:12},{k:'buff',d:2}] },
  widow:    { name:'Widow in Car Nine', hp:[32,40], hue:320, kind:'widow', moves:[{k:'debuff',vuln:2},{k:'atk',d:10},{k:'atk',d:6,h:2}] },
  engineer: { name:'The Drowned Engineer', hp:[42,50], hue:190, kind:'engineer', moves:[{k:'atk',d:13},{k:'block',d:12},{k:'atk',d:7,h:3},{k:'buff',d:2}] },
  coalgolem:{ name:'Coal Golem', hp:[48,58], hue:30, kind:'golem', moves:[{k:'atk',d:16},{k:'block',d:14},{k:'atk',d:9,h:2}] },
  choir:    { name:'Choir of Whistles', hp:[40,48], hue:45, kind:'choir', moves:[{k:'cinders',d:3},{k:'atk',d:8,h:2},{k:'debuff',weak:2}] },
  inspector:{ name:'The Inspector', hp:[74,84], hue:0, kind:'inspector', elite:true, moves:[{k:'atk',d:14},{k:'debuff',weak:1,vuln:1},{k:'atk',d:8,h:3},{k:'buff',d:3},{k:'block',d:16}] },
  conductor:{ name:'Conductor Vesper', hp:[132,146], hue:275, kind:'boss', boss:true, moves:[{k:'atk',d:16},{k:'cinders',d:3},{k:'atk',d:9,h:3},{k:'buff',d:3},{k:'debuff',weak:2,vuln:1},{k:'atk',d:22},{k:'block',d:20}] },
};

export const ENCOUNTERS = {
  early: [['porter'],['sootimp','sootimp'],['ticketless'],['porter','sootimp']],
  mid:   [['brakeman'],['widow','sootimp'],['ticketless','ticketless'],['porter','widow']],
  late:  [['engineer'],['coalgolem'],['choir','sootimp'],['brakeman','widow'],['engineer','ticketless']],
  elite: [['inspector'],['coalgolem','choir']],
  boss:  [['conductor']],
};

export const EVENTS = [
  { title:'A Passenger With No Reflection', art:'ghost',
    body:'In Car Four a woman counts coins that make no sound. "For the fare," she says, "or for your luck. Choose."',
    choices:[
      { label:'Pay 30 gold for her blessing', hint:'Gain a random relic', needGold:30, effect:'relic' },
      { label:'Take her coins instead', hint:'Gain 60 gold, lose 6 HP', effect:'rob' },
      { label:'Walk on down the aisle', hint:'Nothing happens', effect:'leave' } ] },
  { title:'The Flooded Buffet Car', art:'steam',
    body:'Black water laps at the tables. Something glitters under the surface, beside a menu written in ash.',
    choices:[
      { label:'Reach into the black water', hint:'Gain a random card, lose 5 HP', effect:'cardHp' },
      { label:'Eat what the menu offers', hint:'Heal 14 HP', effect:'heal' },
      { label:'Leave it flooded', hint:'Nothing happens', effect:'leave' } ] },
  { title:'A Shrine of Lost Luggage', art:'bag',
    body:'Suitcases stacked to the ceiling, each tagged with a name you almost remember. One tag bears yours.',
    choices:[
      { label:'Open your suitcase', hint:'Upgrade a random card', effect:'upgrade' },
      { label:'Burn the whole shrine', hint:'Remove a random card from your deck', effect:'remove' },
      { label:'Leave the luggage lost', hint:'Nothing happens', effect:'leave' } ] },
  { title:'The Signal Box', art:'switch',
    body:'Levers for tracks that no longer exist. One lever is warm. One is humming. One is weeping.',
    choices:[
      { label:'Pull the warm lever', hint:'Gain 2 max HP', effect:'maxhp' },
      { label:'Pull the humming lever', hint:'Gain a potion and 40 gold', effect:'potionGold' },
      { label:'Pull the weeping lever', hint:'???', effect:'weep' } ] },
];
