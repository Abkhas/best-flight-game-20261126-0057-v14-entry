// hud.js — ALPINE LIFELINE v14: the sparse flight HUD.
// Written fresh. The v13 failure was "wall of text boxes / stacked text
// banners / five competing text banners that fight the pilot's eye": this
// HUD is v12's readability — text only at the edges, ONE gold banner in the
// lower third, ONE decision line, ONE radio line, a bottom gauge row, and
// speed/altitude tapes. Nothing stacks in the middle of the view.
import { DECISION, GOALS, MISSION, clamp } from './config.js';

const FRONT_CLOSES_T = MISSION.coverT + 270; // deadline clock hits 0 at t=575 s

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

function fmtClock(sec) {
  sec = Math.max(0, Math.round(sec));
  return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
}

// One round gauge (SVG): face + ticks + a needle rotated by value.
function makeGauge(label, unit) {
  const wrap = el('div', 'gauge');
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 64 64');
  svg.innerHTML = `
    <circle cx="32" cy="32" r="29" fill="#10151c" stroke="#c8cdd4" stroke-width="2"/>
    <circle cx="32" cy="32" r="24" fill="none" stroke="#5a636e" stroke-width="1"/>
    <g stroke="#c8cdd4" stroke-width="2">
      <line x1="32" y1="8" x2="32" y2="14"/><line x1="32" y1="50" x2="32" y2="56"/>
      <line x1="8" y1="32" x2="14" y2="32"/><line x1="50" y1="32" x2="56" y2="32"/>
    </g>
    <line class="needle" x1="32" y1="32" x2="32" y2="12" stroke="#e33" stroke-width="2.5"/>
    <circle cx="32" cy="32" r="3" fill="#e33"/>`;
  wrap.appendChild(svg);
  const val = el('div', 'gval', '—');
  wrap.appendChild(val);
  const lab = el('div', 'glabel', label + (unit ? ' ' + unit : ''));
  wrap.appendChild(lab);
  return { wrap, needle: svg.querySelector('.needle'), val };
}

export function buildHud() {
  const hud = el('div', 'hud');
  hud.id = 'hud';

  // Compass tape (top edge, thin).
  const compass = el('div', 'compass');
  compass.innerHTML = '<span class="ctick">300</span><span class="ctick">315</span><span class="ctick cur">336°</span><span class="ctick">345</span><span class="ctick">000</span>';
  hud.appendChild(compass);

  // Wind (top-right, small).
  hud.appendChild(el('div', 'wind', 'WIND 295/26 KT'));

  // ONE deadline banner, top-center.
  const deadline = el('div', 'deadline', 'SNOW FRONT IN 04:30');
  hud.appendChild(deadline);

  // Score + damage block, top-right (3 short lines, corner only).
  const score = el('div', 'scoreblock');
  score.appendChild(el('div', 'score1', `SCORE ${MISSION.totalScore.toLocaleString('en-US')} · EST GRADE A 92`));
  score.appendChild(el('div', 'dmg', DECISION.damageCargo));
  score.appendChild(el('div', 'dmg', DECISION.damageEngine));
  hud.appendChild(score);

  // Goals checklist, top-left (5 short lines).
  const check = el('div', 'checklist');
  check.appendChild(el('div', 'chk-head', 'SORTIE 1/4 · GOALS 3/6'));
  for (const g of GOALS) {
    const line = el('div', 'chk-line' + (g.active ? ' active' : ''));
    line.textContent = (g.done ? '✓ ' : g.active ? '▸ ' : '· ') + g.label;
    check.appendChild(line);
  }
  hud.appendChild(check);

  // ONE gold banner (the moment), lower third.
  const banner = el('div', 'banner', DECISION.banner);
  hud.appendChild(banner);

  // ONE decision line.
  const decision = el('div', 'decision',
    `${DECISION.title}: ${DECISION.opt1} · ${DECISION.opt2} — AUTO · LAND IN ${DECISION.autoS} S · FUEL 29%`);
  hud.appendChild(decision);

  // ONE radio line.
  const radio = el('div', 'radio', `${DECISION.radioName} — “${DECISION.radioLine}”`);
  hud.appendChild(radio);

  // Speed tape (left edge) + altitude tape (right edge).
  const tapeS = el('div', 'tape tape-l');
  tapeS.innerHTML = '<div class="tval">65</div><div class="tlab">KT</div>';
  hud.appendChild(tapeS);
  const tapeA = el('div', 'tape tape-r');
  tapeA.innerHTML = '<div class="tval">2,722</div><div class="tlab">FT</div>';
  hud.appendChild(tapeA);

  // Bottom gauge row: precision line on top, then 5 gauges + warning lights.
  const row = el('div', 'gaugerow');
  const thin = el('div', 'thinline', DECISION.glide);
  row.appendChild(thin);
  const gaugeFlex = el('div', 'gaugeflex');
  const gauges = {
    speed: makeGauge('AIRSPEED', 'KT'),
    att: makeGauge('ATTITUDE', ''),
    alt: makeGauge('ALTITUDE', 'FT'),
    hdg: makeGauge('HEADING', '°'),
    fuel: makeGauge('FUEL', '%'),
  };
  for (const k of ['speed', 'att', 'alt', 'hdg', 'fuel']) gaugeFlex.appendChild(gauges[k].wrap);
  const lights = el('div', 'lights');
  for (const [name, lit] of [['STALL', false], ['LOW FUEL', true], ['HOT ENG', true], ['OVER G', false], ['CARGO', true]]) {
    lights.appendChild(el('div', 'light' + (lit ? ' on' : ''), name));
  }
  gaugeFlex.appendChild(lights);
  row.appendChild(gaugeFlex);
  hud.appendChild(row);

  document.getElementById('game').appendChild(hud);
  return { hud, gauges, deadline, decision, tapeS, tapeA, compass };
}

export function updateHud(ui, st) {
  const g = ui.gauges;
  setNeedle(g.speed, st.speedKt, 0, 120);
  g.speed.val.textContent = `${Math.round(st.speedKt)} KT`;
  setNeedle(g.att, st.bank, -30, 30);
  g.att.val.textContent = `${Math.round(st.bank)}°`;
  setNeedle(g.alt, st.y * 3.28084, 0, 10000);
  g.alt.val.textContent = `${Math.round(st.y * 3.28084).toLocaleString('en-US')} FT`;
  setNeedle(g.hdg, st.hdg, 0, 360);
  g.hdg.val.textContent = `${String(Math.round(st.hdg)).padStart(3, '0')}°`;
  setNeedle(g.fuel, st.fuelPct, 0, 100);
  g.fuel.val.textContent = `${Math.round(st.fuelPct)}%`;
  ui.deadline.textContent = `SNOW FRONT IN ${fmtClock(FRONT_CLOSES_T - st.t)}`;
  ui.decision.textContent =
    `${DECISION.title}: ${DECISION.opt1} · ${DECISION.opt2} — AUTO · LAND IN ${DECISION.autoS} S · FUEL ${Math.round(st.fuelPct)}%`;
  ui.tapeS.querySelector('.tval').textContent = String(Math.round(st.speedKt));
  ui.tapeA.querySelector('.tval').textContent = Math.round(st.y * 3.28084).toLocaleString('en-US');
  const cur = ui.compass.querySelector('.cur');
  if (cur) cur.textContent = `${String(Math.round(st.hdg)).padStart(3, '0')}°`;
}

function setNeedle(g, value, lo, hi) {
  const u = clamp((value - lo) / (hi - lo), 0, 1);
  const deg = -135 + u * 270;
  g.needle.setAttribute('transform', `rotate(${deg} 32 32)`);
}

// --- Board screen (shot 03): flight recorder / logbook ---
export function buildBoardScreen(record) {
  const board = el('div', 'screen board');
  board.id = 'board-screen';
  const ev = record.events;
  board.innerHTML = `
    <div class="board-head">ALPINE LIFELINE — FLIGHT RECORDER</div>
    <div class="board-cols">
      <div class="board-col"><div class="board-title">SORTIE LOG</div>
        ${record.log.map((l) => `<div class="logline">${l}</div>`).join('')}
      </div>
      <div class="board-col"><div class="board-title">SORTIE STATS</div>
        <div class="stat">SCORE <b>${record.score.toLocaleString('en-US')}</b></div>
        <div class="stat">CLIMB <b>9,500 FT · 420 FPM · POWER 78%</b></div>
        <div class="stat">DROP <b>1 · 2,753 FT · ACCURACY 400 M</b></div>
        <div class="stat">CLINIC LANDING <b>GRADE ${ev.landing.grade} · ${ev.landing.fpm} FPM · ZONE ${ev.landing.zoneM} M · CRAB ${ev.landing.crabDeg}°</b></div>
        <div class="stat">PATIENT <b>1 ABOARD · DELIVERED</b></div>
        <div class="stat">HOSPITAL LANDING <b>GRADE ${ev.landingHospital.grade}</b></div>
        <div class="stat">FLIGHT TIME <b>928 S · FUEL 0% AT DELIVERY</b></div>
        <div class="board-title" style="margin-top:14px">CAMPAIGN</div>
        <div class="stat">SORTIE <b>1/4 · 3 MEDALS · 6 REFITS</b></div>
        <div class="stat">REFIT PICK <b>1 TUNED PROP +8% CLIMB · 2 CARGO NETS — NO SHIFT · 3 BIGGER TANKS +12% FUEL</b></div>
      </div>
    </div>
    <div class="board-foot">FLY · CLIMB · DROP · LAND · DELIVER — ALPINE LIFELINE v14</div>`;
  board.style.display = 'none';
  document.getElementById('game').appendChild(board);
  return board;
}

// --- Title screen (shot 04) ---
export function buildTitleScreen() {
  const title = el('div', 'screen title');
  title.id = 'title-screen';
  title.innerHTML = `
    <div class="title-main">ALPINE LIFELINE</div>
    <div class="title-sub">CLEAR RIDGE — MOUNTAIN AIR AMBULANCE</div>
    <div class="title-verbs">FLY · CLIMB · DROP · LAND · DELIVER</div>
    <div class="title-menu">CAMPAIGN &nbsp;·&nbsp; LOGBOOK &nbsp;·&nbsp; REFIT &nbsp;·&nbsp; SETTINGS &nbsp;·&nbsp; CONTROLS</div>
    <div class="title-foot">KEYBOARD + MOUSE · v14 · THREE.JS</div>`;
  title.style.display = 'none';
  document.getElementById('game').appendChild(title);
  return title;
}
