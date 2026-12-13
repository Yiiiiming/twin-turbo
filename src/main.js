import { displayNickname } from './display-names.js';
import './ui-effects.js';
import { ControlBindings, ACTION_LABELS } from './controls.js';
import { createI18n } from './i18n.js';
import { SplitTiming } from './split-timing.js';
import { GhostClient } from './ghost-client.js';
import { GhostRecorder, sampleReplay } from './ghost-replay.js';
import { RaceEngine, TRACK, TRACKS, trackPoint, projectTrack, mod, OFFROAD_GRACE_SECONDS } from './engine.js';
import { RaceRenderer, sceneWeights } from './renderer.js';
import { loadGhostChallenge } from './ghost-challenge.js';
import { ghostProgressTimeline, liveGhostPosition } from './race-hud.js';
import { UnifiedRecordsClient } from './unified-records.js';
import { createRaceEntry } from './race-entry.js';
import { createDrivingTutorial } from './driving-tutorial.js';
import { applyColorTheme } from './color-theme-ui.js';
import { themeForTrack } from './color-themes.js';
import { DEFAULT_TRACK_ID, getVisibleTracks, isTrackSelectable, trackDisplayName } from './track-visibility.js';

const $ = id => document.getElementById(id);
const canvas = $('game');
const hud = $('hud');
const ctx = hud.getContext('2d');
const engine = new RaceEngine({laps:1});
const visibleTracks = getVisibleTracks(TRACKS);
let renderer;
const keys = new Set();
// A modifier such as Shift does not repeat its keydown. Keep the physical
// boost hold separate from driving inputs cleared by setup and cinematic cuts.
const heldBoostKeys = new Set();
let controlStorage; try { controlStorage = window.localStorage; } catch {}
const bindings = new ControlBindings(controlStorage);
const i18n = createI18n({ document, storage: controlStorage, onChange: () => {refreshTrackUI();refreshFullscreenUI();refreshPauseUI();renderChallengeRoster();buildChallengeRacePanel();drivingTutorial.refresh();if(engine.state==='finished'&&raceMode==='ai')renderChallengeResults(engine.cars[0]);} });
let bindingCapture = null;

const leaderboard = new UnifiedRecordsClient({ document, onSaved: () => {
  if (engine.state === 'finished') returnToMenu();
}, onChallenge: async entry => {
  if (entry.city && !isTrackSelectable(entry.city, TRACKS)) return;
  if (selectedMode==='tutorial' || ghostClient.locked || entry.kind === 'race' || entry.laps === 3) return;
  if (engine.state === 'finished') returnToMenu();
  if (!['menu','finished'].includes(engine.state)) return;
  if (entry.city && entry.city !== TRACK.id) selectCircuit(entry.city);
  selectLaps();
  openRaceSetup();
  chooseManualGhosts();
  await ghostClient.challenge(entry);
} });

const ghostClient = new GhostClient({ document, recordsManaged: true, onSelection: selections => {
  if (selectedMode === 'local' && ['menu','finished'].includes(engine.state)) $('ghost-race-label').textContent = selections.length
    ? selections.map(ghost => `${ghost.colorLabel}幽灵 · 「${ghost.entry.name}」`).join('  /  ') : '';
} });
const ghostRecorder = new GhostRecorder();
const splitTiming = new SplitTiming();
let activeGhosts = [];
let challengeSetup = null, challengeRequest = 0, challengeAbort = null, manualGhosts = false;
let challengeRows = [];
let ghostTimelines = [];
function cancelChallengeLoad() {
  challengeRequest++; challengeAbort?.abort(); challengeAbort = null;
}
function challengeLabel(ghost) { return ghost.synthetic ? (i18n.language==='en'?ghost.entry.nameEn:ghost.entry.name) : ghost.displayName || displayNickname(ghost.entry.name); }
function renderChallengeRoster() {
  const roster = $('challenge-roster'); roster.replaceChildren();
  for (const ghost of challengeSetup?.ghosts || []) {
    const item = document.createElement('li'); item.className = 'challenge-driver'; item.style.setProperty('--ghost-color', ghost.color);
    const name = document.createElement('strong'); name.textContent = challengeLabel(ghost); name.setAttribute('data-i18n-skip','');name.setAttribute('title',ghost.displayFullName||ghost.entry.name);
    const kind = document.createElement('small'); kind.textContent = i18n.t(ghost.synthetic ? '配速幽灵' : '人类纪录');
    const identity = document.createElement('div'); identity.append(name,kind);
    const time = document.createElement('span'); time.textContent = fmt(ghost.entry.timeMs/1000);
    item.append(identity,time); roster.appendChild(item);
  }
}
function updateSetupMode() {
  const auto = selectedMode === 'ai' && !manualGhosts;
  $('challenge-setup').hidden = !auto;
  $('manual-ghost-setup').hidden = auto;
  $('setup-auto').hidden = selectedMode !== 'ai' || auto;
  $('setup-manual').hidden = !auto;
  $('setup-launch').disabled = auto && Boolean(challengeSetup?.loading);
  $('setup-launch').textContent = i18n.t(auto && challengeSetup?.ghosts?.length ? '开始挑战' : '确认发车');
  $('setup-skip').textContent = i18n.t('不带幽灵');
}
async function matchChallenge() {
  cancelChallengeLoad(); const request = challengeRequest, city = TRACK.id, laps = selectedLaps;
  challengeAbort = new AbortController(); challengeSetup = {city,laps,ghosts:[],loading:true};
  $('challenge-status').textContent = i18n.t('正在匹配…');
  $('challenge-status').hidden = false;
  $('challenge-retry').hidden = true; $('challenge-shortfall').hidden=true; renderChallengeRoster(); updateSetupMode();
  try {
    const result = await loadGhostChallenge({city,laps,signal:challengeAbort.signal});
    if(request !== challengeRequest || city !== TRACK.id || laps !== selectedLaps || manualGhosts || !$('race-setup-dialog').open)return;
    challengeSetup = {...result,loading:false}; renderChallengeRoster();
    const failed = !result.humanCount && result.failedCount > 0;
    $('challenge-status').textContent = failed ? i18n.t('暂时无法连接幽灵榜，可以重试或自由计时。') : '';
    $('challenge-status').hidden = !failed;
    $('challenge-shortfall').hidden = true;
    $('challenge-retry').hidden = !failed;
  } catch {
    if(request !== challengeRequest)return;
    challengeSetup = {city,laps,ghosts:[],loading:false,error:true};
    $('challenge-status').textContent = i18n.t('暂时无法连接幽灵榜，可以重试或自由计时。');
    $('challenge-status').hidden = false;
    $('challenge-retry').hidden = false;
  }
  updateSetupMode();
}
function chooseManualGhosts() {
  cancelChallengeLoad(); manualGhosts = true; updateSetupMode(); void ghostClient.openPicker(selectedLaps);
}
function buildChallengeRacePanel() {
  $('challenge-live-list').replaceChildren(); challengeRows = [];
  for (const ghost of activeGhosts) {
    const row = document.createElement('li'); row.style.setProperty('--ghost-color',ghost.color);
    const name = document.createElement('span'); name.textContent=challengeLabel(ghost); name.setAttribute('data-i18n-skip','');name.setAttribute('title',ghost.displayFullName||ghost.entry.name);
    const time = document.createElement('b'); time.textContent=fmt(ghost.entry.timeMs/1000);
    row.append(name,time); $('challenge-live-list').appendChild(row); challengeRows.push(row);
  }
}
function challengeElapsed(car) { return (selectedLaps===3 ? engine.time : car._started ? car.finished ? car.lastLap : car.lapTime : 0)*1000; }
function renderChallengeResults(car) {
  const timeMs = Math.round((engine.laps===3 ? car.finishTime : car.lastLap)*1000);
  const rows = activeGhosts.map((ghost,index)=>({name:challengeLabel(ghost),fullName:ghost.displayFullName||ghost.entry.name,timeMs:ghost.entry.timeMs,color:ghost.color,order:index,human:false}));
  rows.push({name:i18n.t('你'),timeMs,color:colors[0],order:rows.length,human:true});
  rows.sort((a,b)=>a.timeMs-b.timeMs||Number(b.human)-Number(a.human)||a.order-b.order);
  const place = rows.findIndex(row=>row.human)+1;
  $('winner-name').textContent = i18n.t(activeGhosts.length ? `第 ${place} 名 · 挑战完成` : '自由计时完成');
  $('winner-name').style.color=colors[0];
  $('result-subtitle').textContent=i18n.t(engine.laps===1?'以起终点之间的单圈用时比较幽灵。':'以从 GO 开始的整场用时比较幽灵。');
  $('challenge-results-list').replaceChildren();
  for(const [index,result] of rows.entries()) {
    const row=document.createElement('li'); row.className='challenge-result-row'+(result.human?' is-you':''); row.style.setProperty('--ghost-color',result.color);
    const rank=document.createElement('small');rank.textContent=String(index+1).padStart(2,'0');
    const name=document.createElement('strong');name.textContent=result.name;name.setAttribute('data-i18n-skip','');name.setAttribute('title',result.fullName||result.name);
    const time=document.createElement('span');time.textContent=fmt(result.timeMs/1000);row.append(rank,name,time);$('challenge-results-list').appendChild(row);
  }
}
void ghostClient.init();

const colors = ['#51dfe5', '#ff9870'];
const names = ['青色闪电', '橙色风暴'];
const selectedLaps = 1;
let selectedMode = 'ai', raceMode = 'local', lastRescueCounts = [0, 0];
let lastRaceSettings = null;
let rememberedGhostMode = {ai:false,local:true};
let lastTime = performance.now(), lastState = '', lastCount = 0;
let soundEnabled = false, audio = null, audioNodes = [];
let lastLaps = [0, 0], notices = ['', ''], noticeUntil = [0, 0], toastTime = 0;
let lastLaunchResetCounts = [0, 0];
let entryWindowFocused=true;
const raceEntry=createRaceEntry(document);
const drivingTutorial=createDrivingTutorial(document,{bindings,language:()=>i18n.language,translate:value=>i18n.t(value),
  onExit:()=>returnToMenu(),onComplete:()=>{keys.clear();pauseRace();}});
function cancelRaceEntry(){raceEntry.cancel();renderer?.setEntryProgress?.(null);keys.clear();}
function skipRaceEntry(){raceEntry.skip();renderer.setEntryProgress?.(null);renderer.resetCameras(engine);keys.clear();}
const tau = Math.PI * 2;
const fmt = value => {
  const centiseconds = Math.round(Math.max(0, value || 0) * 100);
  return `${String(Math.floor(centiseconds / 6000)).padStart(2, '0')}:${((centiseconds % 6000) / 100).toFixed(2).padStart(5, '0')}`;
};
function rounded(c, x, y, w, h, r, color) {
  c.fillStyle = color;
  c.beginPath(); c.roundRect(x, y, w, h, r); c.fill();
}
function trackPath(c) {
  c.beginPath();
  for (let s = 0; s < TRACK.length; s += 20) {
    const p = trackPoint(s);
    if (s === 0) c.moveTo(p.x, p.y); else c.lineTo(p.x, p.y);
  }
  c.closePath();
}
function drawMiniMap(c, x, y, playerId) {
  c.save(); c.translate(x, y);
  rounded(c, -8, -9, 162, 108, 18, '#101b25d9');
  const scale = Math.min(144 / TRACK.width, 87 / TRACK.height);
  const cityScale = 1;
  c.translate((146 - TRACK.width * scale) / 2, 0);
  c.scale(scale, scale);
  trackPath(c); c.strokeStyle = '#aec0cd33'; c.lineWidth = TRACK.roadWidth; c.stroke();
  trackPath(c); c.strokeStyle = '#c1d4de99'; c.lineWidth = 22 * cityScale; c.stroke();
  const a = trackPoint(TRACK.startDistance, -60), b = trackPoint(TRACK.startDistance, 60);
  c.strokeStyle = '#f5ecc8'; c.lineWidth = 36 * cityScale;
  c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
  const player=engine.cars.find(car=>car.id===playerId);
  if(player && ['countdown','racing','paused'].includes(engine.state))for(const ghost of activeGhosts) {
    if(ghost.replay.kind!=='race'&&!player._started)continue;
    const elapsed=(ghost.replay.kind==='race'?engine.time:player.lapTime)*1000;
    if(raceMode==='ai'&&elapsed>ghost.replay.durationMs)continue;
    const pose=sampleReplay(ghost.replay,elapsed);if(!Number.isFinite(pose?.x))continue;
    c.beginPath();c.arc(pose.x,pose.y,25*cityScale,0,tau);c.fillStyle=ghost.color;c.fill();
  }
  for (const car of engine.cars) {
    c.beginPath(); c.arc(car.x, car.y, (car.id === playerId ? 48 : 35) * cityScale, 0, tau);
    c.fillStyle = colors[car.id - 1]; c.fill();
    if (car.id === playerId) { c.lineWidth = 15; c.strokeStyle = '#ffffff'; c.stroke(); }
  }
  c.restore();
}
function drawHUD(now) {
  ctx.setTransform(hud.width / 1200, 0, 0, hud.height / 700, 0, 0);
  ctx.clearRect(0, 0, 1200, 700);
  const solo=selectedMode!=='local', viewWidth=solo?1200:600;
  for (const [i, car] of engine.cars.slice(0,solo?1:2).entries()) {
    const x = i * 600, center=x+viewWidth/2;
    drawMiniMap(ctx, x + viewWidth - 182, 577, car.id);
    if (notices[i] && toastTime < noticeUntil[i] && engine.state === 'racing') {
      rounded(ctx, center - 137, 120, 274, 38, 7, '#10222ddd');
      ctx.font = '12px "Chakra Petch", sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = colors[i];
      ctx.fillText(i18n.t(notices[i]), center, 144);
    }
    const p = projectTrack(car.x, car.y, car._lastTrackS, car.elevation);
    const headingError = Math.abs(mod(car.angle - p.angle + Math.PI, tau) - Math.PI);
    if (engine.state === 'racing' && !car.finished && !car.offroad && Math.abs(car.speed) > 50 && headingError > Math.PI * .65) {
      rounded(ctx, center - 69, 76, 138, 29, 6, '#302715d9');
      ctx.fillStyle = '#ffd08b'; ctx.font = 'bold 12px "Chakra Petch", sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(i18n.t('↶  逆向行驶'), center, 95);
    }
    const region = Object.entries(sceneWeights(car.x, car.y)).sort((a, b) => b[1] - a[1])[0][0];
    const street = TRACK.streets?.find(street => p.s >= street.start && p.s < street.end);
    const sceneName = {coast:'海岸港湾', alpine:'松林山谷', city:'霓虹城区'}[region];
    $('scene' + car.id).textContent = trackDisplayName(TRACK,i18n.language);
  }
  if(!solo){
  ctx.fillStyle = '#101921'; ctx.fillRect(597, 0, 6, 700);
  ctx.fillStyle = '#b2c6d250'; ctx.fillRect(599, 0, 2, 700);
  rounded(ctx, 585, 20, 30, 30, 15, '#172632');
  ctx.font = 'bold 8px "Chakra Petch", sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#bacada'; ctx.fillText('VS', 600, 38);
  }
  $('graphics-note').classList.toggle('hidden', renderer.available);
  $('start').disabled = !renderer.available; $('again').disabled = !renderer.available;
}
function updateRaceNotices() {
  for (const [i, car] of engine.cars.entries()) {
    if (car.launchResetCount > lastLaunchResetCounts[i]) {
      notices[i] = '发车前请向前行驶，已回到起跑位。';
      noticeUntil[i] = toastTime + 3;
    }
    lastLaunchResetCounts[i] = car.launchResetCount;
    if (car.lap > lastLaps[i]) {
      notices[i] = `第 ${car.lap} 圈完成 · ${fmt(car.lastLap)}`;
      noticeUntil[i] = toastTime + 3; lastLaps[i] = car.lap; tone(660 + i * 110, .11, .045);
    }
  }
}
function resize() {
  // Smooth thin rails and body highlights on standard-density screens.
  // Bound the extra work to 2.4 MP and leave native Retina rendering alone.
  const pixels = Math.max(1,canvas.clientWidth*canvas.clientHeight);
  const sampling = Math.min(1.5, Math.sqrt(2400000/pixels));
  const ratio = Math.min(2, Math.max(window.devicePixelRatio || 1, sampling));
  const width = Math.round(canvas.clientWidth * ratio), height = Math.round(canvas.clientHeight * ratio);
  if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
  if (hud.width !== width || hud.height !== height) { hud.width = width; hud.height = height; }
}
new ResizeObserver(resize).observe(canvas);
// A stale hidden circuit or retired prototype link always starts in London.
// Stored records are left untouched; visibility only controls map choices.
engine.selectTrack(DEFAULT_TRACK_ID);
ghostClient.setTrack(TRACK.id);
renderer = new RaceRenderer(canvas, { sceneUrls: globalThis.TWIN_SCENE_ART });
applyColorTheme(document, themeForTrack(TRACK.id));
engine.setObstacles(renderer.obstacles || []);
renderer.resetCameras(engine);

keys.clear();
void leaderboard.init(TRACK.id);

function trackName(track = TRACK) {
  return trackDisplayName(track,i18n.language);
}
const trackCards = new Map();
function circuitOutline(track) {
  const points=[];
  for(const seg of track.segments) {
    const steps=Math.max(2,Math.ceil(seg.length/45));
    for(let i=0;i<steps;i++) {
      const u=i/steps,angle=seg.startAngle+seg.direction*seg.length*u/seg.radius;
      points.push(seg.kind==='line'?[seg.x1+(seg.x2-seg.x1)*u,seg.y1+(seg.y2-seg.y1)*u]
        :[seg.cx+Math.cos(angle)*seg.radius,seg.cy+Math.sin(angle)*seg.radius]);
    }
  }
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),minX=Math.min(...xs),minY=Math.min(...ys);
  return {viewBox:`${minX-150} ${minY-150} ${Math.max(...xs)-minX+300} ${Math.max(...ys)-minY+300}`,
    path:points.map((p,i)=>`${i?'L':'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')+' Z'};
}
function refreshTrackUI() {
  applyColorTheme(document, themeForTrack(TRACK.id));
  $('map-count').textContent=`${String(visibleTracks.length).padStart(2,'0')} CIRCUITS`;
  for(const [id,card]of trackCards) {
    const active=id===TRACK.id;card.label.textContent=trackName(TRACKS[id]);card.button.setAttribute('aria-label',trackName(TRACKS[id]));
    card.button.classList.toggle('selected',active);card.button.setAttribute('aria-pressed',String(active));
  }
  for(const option of $('records-track-choice').children) option.textContent=trackName(TRACKS[option.value]);
  $('records-track-choice').value=leaderboard.city;
  const name=trackName();
  $('track-title').textContent=name;
  $('track-english').textContent=`${String(visibleTracks.findIndex(track=>track.id===TRACK.id)+1).padStart(2,'0')} / ${trackDisplayName(TRACK,'en').toUpperCase()}`;
  $('route-description').textContent=i18n.language==='en'
    ?TRACK.descriptionEn||'Coast, pines and neon. Fast straights, flowing S bends and a hairpin.'
    :TRACK.description||'长直道、连续 S 弯和发夹弯，穿越海岸、松林与霓虹城区。';
  $('route-title').textContent=TRACK.id==='coast'?(i18n.language==='en'?'Race through the scenery.':'沿着风景，一路较量。'):name;
  const boardName=trackName(TRACKS[leaderboard.city]);
  $('records-track').textContent=boardName;
  $('records-table').setAttribute('aria-label',`${boardName} · ${i18n.language==='en'?'Top five records':'全站前五名'}`);
}
for(const [index,track]of visibleTracks.entries()) {
  const button=document.createElement('button');button.type='button';button.className='track-card';button.dataset.track=track.id;
  const scene=['neon','london','beijing','austin','paris'].includes(track.theme)?'city':['pines','ridge'].includes(track.theme)?'alpine':'coast';
  button.style.setProperty('--card-scene',`url('${globalThis.TWIN_SCENE_ART?.[scene] || `./assets/${scene}.png`}')`);
  button.style.setProperty('--card-position',`${35+index*6}% 60%`);
  const number=document.createElement('small');number.className='track-card-number';number.textContent=String(index+1).padStart(2,'0');button.appendChild(number);
  const preview=document.createElementNS('http://www.w3.org/2000/svg','svg');preview.classList.add('track-card-preview');preview.setAttribute('aria-hidden','true');
  const outline=circuitOutline(track);preview.setAttribute('viewBox',outline.viewBox);
  const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d',outline.path);path.setAttribute('fill','none');preview.appendChild(path);button.appendChild(preview);
  const label=document.createElement('span');label.className='track-card-name';label.setAttribute('data-i18n-skip','');button.appendChild(label);
  trackCards.set(track.id,{button,label,preview});button.addEventListener('click',()=>selectCircuit(track.id));$('track-cards').appendChild(button);
  const option=document.createElement('option');option.value=track.id;$('records-track-choice').appendChild(option);
}
function selectCircuit(id) {
  if(engine.state!=='menu'||!isTrackSelectable(id,TRACKS))return;
  cancelChallengeLoad();challengeSetup=null;keys.clear();engine.selectTrack(id);renderer.rebuild(engine);applyPlayerColors();
  ghostRecorder.reset();splitTiming.reset();activeGhosts=[];lastRescueCounts=[0,0];renderer.setGhostPoses?.([]);
  ghostClient.setTrack(id);ghostClient.setLaps(selectedLaps);void leaderboard.setTrack(id);
  lastLaps=[0,0];notices=['',''];lastState='';refreshTrackUI();
}
$('records-track-choice').addEventListener('change',()=>{
  const city=$('records-track-choice').value;
  if(isTrackSelectable(city,TRACKS))void leaderboard.setTrack(city,{preserveResults:true});
  refreshTrackUI();
});

function renderSplitRow(row, name, deltaMs, rankChange = null, fullName = name) {
  const label=document.createElement('span');label.className='split-identity';label.textContent=name;label.setAttribute('data-i18n-skip','');label.setAttribute('title',fullName);
  if(Number.isInteger(rankChange)&&rankChange!==0){
    const movement=document.createElement('i'),nickname=document.createElement('span');
    movement.className=`split-rank-change ${rankChange>0?'rank-up':'rank-down'}`;
    movement.textContent=`${rankChange>0?'↑':'↓'}${Math.abs(rankChange)}`;
    movement.setAttribute('aria-label',i18n.language==='en'?`${Math.abs(rankChange)} places ${rankChange>0?'up':'down'}`:`${rankChange>0?'上升':'下降'} ${Math.abs(rankChange)} 名`);
    nickname.className='split-name';nickname.textContent=name;label.replaceChildren(movement,nickname);
  }
  const time=document.createElement('b'),value=Math.abs(deltaMs)<5?0:deltaMs;
  time.textContent=`${value<0?'−':'+'}${(Math.round(Math.abs(value)/10)/100).toFixed(2)} ${i18n.t('秒')}`;
  row.replaceChildren(label,time);
}
function updateSplitUI(car) {
  const split = splitTiming.latest(car.id), panel = $('split'+car.id);
  const visible = split && engine.state === 'racing';
  panel.classList.toggle('hidden', !visible);
  if (!visible) return;
  $('split-point'+car.id).textContent = `第 ${split.lap} 圈 · ${split.index === 4 ? '终点' : `计时点 0${split.index}`}`;
  const selfName=raceMode==='local'?`P${car.id} · ${i18n.t('你')}`:i18n.t('你');
  const standings=[{name:selfName,fullName:selfName,deltaMs:0,color:colors[car.id-1],rankChange:split.playerRankChange,self:true,order:-2}];
  if(raceMode==='local'&&Number.isFinite(split.deltaMs)){
    const name=i18n.t(names[split.opponentId-1]||'对手');
    standings.push({name,fullName:name,deltaMs:split.deltaMs,color:colors[split.opponentId-1],rankChange:split.opponentRankChange,order:-1});
  }
  for(const comparison of (split.ghostDeltas||[]).filter(value=>Number.isFinite(value.deltaMs)).slice(0,raceMode==='local'?2:6)){
    const ghost=activeGhosts.find(value=>value.slotId===comparison.slotId);
    const name=ghost?challengeLabel(ghost):i18n.t(`${comparison.colorLabel}幽灵`);
    standings.push({...comparison,name,fullName:ghost?.displayFullName||ghost?.entry.name||name,color:ghost?.color||comparison.color,order:comparison.slotId});
  }
  // Delta is the player's passage minus this driver's passage. Larger deltas
  // therefore crossed earlier; use raw milliseconds, with the player first in a tie.
  standings.sort((a,b)=>b.deltaMs-a.deltaMs||a.order-b.order);
  const renderStanding=(row,standing)=>{
    row.style.color=standing.color||'';
    row.classList.toggle('split-self',Boolean(standing.self));
    row.classList.toggle('split-ahead',standing.deltaMs<=-5);
    row.classList.toggle('split-behind',standing.deltaMs>=5);
    renderSplitRow(row,standing.name,standing.deltaMs,standing.rankChange,standing.fullName);
  };
  const primary=$('split-gap'+car.id);primary.hidden=false;renderStanding(primary,standings[0]);
  const remaining=$('split-ghost'+car.id);remaining.replaceChildren();
  for(const standing of standings.slice(1)){
    const row=document.createElement('span');renderStanding(row,standing);remaining.appendChild(row);
  }
}
function updateUI(now) {
  drivingTutorial.element.hidden=!drivingTutorial.active||(!drivingTutorial.completed&&engine.state!=='racing');
  $('timer').textContent=fmt(engine.time);
  $('challenge-live').hidden = raceMode !== 'ai' || !activeGhosts.length || !['countdown','racing','paused'].includes(engine.state) || engine.time>=3;
  $('challenge-live').classList.toggle('roster-fading',engine.time>=2.5);
  if(raceMode==='ai' && engine.cars[0])challengeRows.forEach((row,index)=>row.classList.toggle('ghost-finished',challengeElapsed(engine.cars[0])>=activeGhosts[index].entry.timeMs));
  const statuses={menu:'等待发车',countdown:'准备出发',racing:'比赛进行中',paused:'比赛已暂停',finished:'比赛结束'};
  const finishers = engine.cars.filter(car => car.finished).sort((a, b) => a.finishTime - b.finishTime
    || (a === engine.winner ? -1 : b === engine.winner ? 1 : a.id - b.id));
  $('race-status').textContent=engine.state==='racing' && finishers.length ? '等待另一位完赛' : statuses[engine.state];
  for(const [i,car] of engine.cars.entries()) {
    const place = finishers.indexOf(car) + 1;
    updateSplitUI(car);
    $('lap'+car.id).textContent=car.lap;
    $('current-lap'+car.id).textContent = car._started ? fmt(car.lapTime) : '—';
    $('personal-best'+car.id).textContent = car.bestLap === null ? '—' : fmt(car.bestLap);
    $('boost'+car.id).style.width=car.boost+'%';$('boost-label'+car.id).textContent=Math.round(car.boost)+'%';
    $('speed'+car.id).textContent=Math.round(Math.abs(car.speed)*(TRACK.unitsPerMeter ? 3.6/TRACK.unitsPerMeter : .66));
    const speed=Math.abs(car.speed)*(TRACK.unitsPerMeter ? 3.6/TRACK.unitsPerMeter : .66);
    const gaugeFraction=Math.max(0,Math.min(speed/420,1));
    $('speed-fill'+car.id).style.strokeDashoffset=String(100-gaugeFraction*100);
    $('speed-needle'+car.id).style.transform=`rotate(${-130+gaugeFraction*260}deg)`;
    const nitroCharge=Math.max(0,Math.min(100,car.boost));
    $('speed-nitro'+car.id).style.strokeDashoffset=String(100-nitroCharge);
    $('speed-nitro'+car.id).style.opacity=nitroCharge>0?'1':'0';
    $('speed-gauge'+car.id).classList.toggle('is-boosting',car.boosting);
    $('speed-mode'+car.id).textContent=car.boosting?'BOOST':car.speed<-.5?'REVERSE':'KM/H';
    const position=raceMode==='ai'?liveGhostPosition(car,ghostTimelines):{
      place:1+engine.cars.filter(other=>other!==car&&(other.finished?(!car.finished||other.finishTime<car.finishTime):!car.finished&&other.progress>car.progress+.00001)).length,
      total:engine.cars.length
    };
    $('race-position'+car.id).hidden=raceMode==='tutorial'||!['countdown','racing','paused'].includes(engine.state);
    $('position-place'+car.id).textContent=position.place;
    $('position-total'+car.id).textContent=`/ ${position.total}`;
    const warning=engine.state==='racing'&&!car.finished&&car.offroad&&car.offroadTime>=OFFROAD_GRACE_SECONDS-3-1e-8;
    const seconds=Math.max(1,Math.ceil(OFFROAD_GRACE_SECONDS-car.offroadTime-1e-8));
    const warningText=`请返回赛道，${seconds} 秒后自动复位`;
    $('offroad-warning'+car.id).classList.toggle('hidden',!warning);
    if(warning&&$('offroad-countdown'+car.id).textContent!==warningText)$('offroad-countdown'+car.id).textContent=warningText;
    $('offroad'+car.id).textContent=car.finished?`第 ${place} 名 · 已完赛`:car.rescueCooldown>0?'返回赛道 · 罚停中':warning?warningText:car.missedCheckpoint?`漏过检查点 · 按 ${bindings.label(car.id,'rescue')} 回赛道`:car.impact>.15?'碰撞 · 减速':car.offroad?'草地减速':car.boosting?'NITRO ON':'';
    $('finisher'+car.id).classList.toggle('hidden', raceMode==='tutorial' || !car.finished || engine.state !== 'racing');
    if (car.finished) {
      $('finisher-place'+car.id).textContent=`第 ${place} 名 · 已完赛`;
      $('finisher-time'+car.id).textContent=fmt(car.finishTime);
    }
  }
  if(engine.state!==lastState){
    document.body.dataset.raceState=engine.state;
    for(const {button}of trackCards.values())button.disabled=engine.state!=='menu';
    document.querySelectorAll('[data-city]').forEach(button=>button.disabled=engine.state!=='menu');
    $('menu').classList.toggle('hidden',engine.state!=='menu');$('pause-panel').classList.toggle('hidden',engine.state!=='paused'||drivingTutorial.completed);$('result').classList.toggle('hidden',engine.state!=='finished'||raceMode==='tutorial');
    // Reuse the same forms: finished races save here; abandoned laps remain accessible below.
    $(engine.state==='finished'?'result-save-host':'records-pending-host').appendChild($('records-results'));
    $('pause').disabled=!['racing','countdown','paused'].includes(engine.state);refreshPauseUI();
    document.body.classList.toggle('racing',engine.state==='racing');
    $('arena-tag-text').textContent=engine.state==='racing'?'LIVE / CHASE CAM':'CHASE CAM / P1';
    if(engine.state==='racing' && lastState==='countdown')tone(880,.2,.08);
    if(['paused','finished'].includes(engine.state))void exitRaceFullscreen();
    if(engine.state==='finished'&&raceMode!=='tutorial'){
      ghostClient.endRace();
      leaderboard.setRaceActive(false);
      leaderboard.showResults(raceRecords(finishers));
      $('result-driver2-row').hidden=raceMode==='ai';
      $('challenge-results').hidden=raceMode!=='ai'||!activeGhosts.length;
      const winner=engine.winner;
      $('winner-name').textContent=names[winner.id-1]+'获胜！';
      $('winner-name').style.color=colors[winner.id-1];
      $('result-subtitle').textContent=`两位车手均已完成 ${engine.laps} 圈`;
      finishers.forEach((car, index) => {
        const suffix = index === 0 ? '' : '2';
        $('result-driver'+(index+1)).textContent=names[car.id-1];
        $('result-driver'+(index+1)).style.color=colors[car.id-1];
        $('finish-time'+suffix).textContent=fmt(car.finishTime);
        $('best-lap'+suffix).textContent=car.bestLap===null?'—':fmt(car.bestLap);
      });
      if(raceMode==='ai')renderChallengeResults(engine.cars[0]);
      leaderboard.cards.find(card=>!card.done)?.input.focus({preventScroll:true});
      keys.clear();tone(523,.2,.06);setTimeout(()=>tone(659,.2,.06),140);setTimeout(()=>tone(784,.35,.06),280);

    }
    lastState=engine.state;
  }
  const counting=engine.state==='countdown'&&!raceEntry.active;
  $('countdown').classList.toggle('hidden',!counting);
  if(counting){const count=Math.max(1,Math.ceil(engine.countdown));if($('countdown').firstElementChild.textContent!==String(count))$('countdown').firstElementChild.textContent=count;$('countdown').lastElementChild.textContent='READY TO RACE';if(count!==lastCount){lastCount=count;tone(440,.09,.05);}}
}

function initAudio(){if(audio)return;const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;audio=new Audio();for(let i=0;i<2;i++){const oscillator=audio.createOscillator(),filter=audio.createBiquadFilter(),gain=audio.createGain();oscillator.type='sawtooth';filter.type='lowpass';filter.frequency.value=360;gain.gain.value=0;oscillator.connect(filter);filter.connect(gain);gain.connect(audio.destination);oscillator.start();audioNodes.push({oscillator,gain,filter});}}
function tone(frequency,length,volume){if(!soundEnabled||!audio)return;const oscillator=audio.createOscillator(),gain=audio.createGain();oscillator.type='sine';oscillator.frequency.value=frequency;gain.gain.setValueAtTime(volume,audio.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+length);oscillator.connect(gain);gain.connect(audio.destination);oscillator.start();oscillator.stop(audio.currentTime+length);}
function updateAudio(){if(!audio)return;audioNodes.forEach((node,i)=>{const car=engine.cars[i];if(!car){node.gain.gain.setTargetAtTime(0,audio.currentTime,.08);return;}node.oscillator.frequency.setTargetAtTime(36+Math.abs(car.speed)*.24+(car.boosting?15:0),audio.currentTime,.12);node.filter.frequency.setTargetAtTime(160+Math.abs(car.speed)*1.3,audio.currentTime,.15);node.gain.gain.setTargetAtTime(soundEnabled&&engine.state==='racing'?.012+Math.abs(car.speed)*.00005:0,audio.currentTime,.08);});}
function begin(skipGhosts = false) {
  if ($('language-dialog').open || $('help-dialog').open || $('bindings-dialog').open || leaderboard.busyDialog || !renderer.available) return;
  const automatic=selectedMode==='ai'&&!manualGhosts;
  if(!skipGhosts && automatic && challengeSetup?.loading)return;
  cancelRaceEntry();drivingTutorial.cancel();
  fullscreenEscapeGuard=false;
  // Cover the scene before fullscreen or race-state changes can paint a frame.
  raceEntry.start(TRACK.id);entryWindowFocused=true;
  void requestRaceFullscreen();
  const opponents=automatic&&!skipGhosts ? challengeSetup?.ghosts||[] : null;
  cancelChallengeLoad(); if($('race-setup-dialog').open)$('race-setup-dialog').close();
  if (skipGhosts&&selectedMode!=='tutorial') ghostClient.node('ghost-enabled').checked = false;
  if(selectedMode!=='tutorial')leaderboard.newRace();
  leaderboard.setRaceActive(selectedMode!=='tutorial');
  const manualSelections = selectedMode==='tutorial'?[]:ghostClient.startRace();
  activeGhosts = selectedMode==='tutorial'||skipGhosts ? [] : opponents || manualSelections;
  ghostTimelines=activeGhosts.map(ghost=>ghostProgressTimeline(ghost.replay));
  ghostRecorder.reset(); splitTiming.reset(activeGhosts);
  $('ghost-race-label').textContent = selectedMode==='ai' ? i18n.t(activeGhosts.length?'幽灵挑战':'不带幽灵')
    : activeGhosts.map(ghost=>`${ghost.colorLabel}幽灵 · 「${ghost.entry.name}」 · ${fmt(ghost.entry.timeMs/1000)}`).join('  /  ');
  lastRaceSettings={city:TRACK.id,mode:selectedMode,manualGhosts:manualGhosts||skipGhosts};
  if(selectedMode!=='tutorial')rememberedGhostMode[selectedMode]=lastRaceSettings.manualGhosts;
  raceMode=selectedMode; if(engine.cars.length!==(raceMode!=='local'?1:2))engine.setPlayerCount(raceMode!=='local'?1:2); renderer.setSinglePlayer(raceMode!=='local'); engine.start(1); applyPlayerColors(); lastRescueCounts=[0,0];
  buildChallengeRacePanel();
  keys.clear(); lastLaps=[0,0]; lastLaunchResetCounts=[0,0]; notices=['','']; lastCount=0; renderer.resetCameras(engine);
  if(raceMode==='tutorial')drivingTutorial.start(engine.cars[0]);
  renderer.setEntryProgress?.(raceEntry.active?0:null);
  canvas.focus({preventScroll:true}); if(soundEnabled){initAudio();audio?.resume();}
}
function openRaceSetup() {
  if ($('language-dialog').open || $('settings-dialog').open || $('help-dialog').open || $('bindings-dialog').open || !renderer.available) return;
  closeRecords(null,false);
  cancelRaceEntry();
  if(selectedMode==='tutorial'){begin(true);return;}
  if (['racing','countdown'].includes(engine.state)) pauseRace();
  keys.clear(); ghostClient.menu(); manualGhosts=rememberedGhostMode[selectedMode]??(selectedMode!=='ai');
  $('race-setup-summary').textContent = `${i18n.t(selectedMode==='ai'?'幽灵挑战':'本地双人')} · ${trackName()} · ${i18n.t(`${selectedLaps} 圈`)}`;
  if (!$('race-setup-dialog').open) $('race-setup-dialog').showModal();
  updateSetupMode();
  if(selectedMode==='ai'&&!manualGhosts)void matchChallenge();else void ghostClient.openPicker(selectedLaps);
}
$('setup-launch').addEventListener('click',()=>begin());
$('setup-skip').addEventListener('click',()=>begin(true));
$('setup-close').addEventListener('click',()=>$('race-setup-dialog').close());
$('setup-manual').addEventListener('click',chooseManualGhosts);
$('setup-auto').addEventListener('click',()=>{manualGhosts=false;updateSetupMode();void matchChallenge();});
$('challenge-retry').addEventListener('click',()=>void matchChallenge());
$('race-setup-dialog').addEventListener('close',()=>{cancelChallengeLoad();keys.clear();if(raceMode!=='tutorial'&&['racing','countdown','paused'].includes(engine.state))ghostClient.startRace();});
function pauseRace(){
  engine.pause();
  keys.clear();
  if(engine.state==='paused')void exitRaceFullscreen();
}
function resumeRace(fullscreen=false){
  if(drivingTutorial.completed||engine.state!=='paused')return;
  if(fullscreen)void requestRaceFullscreen();
  fullscreenEscapeGuard=false;keys.clear();lastCount=0;engine.resume({countdownSeconds:3});canvas.focus({preventScroll:true});
}
function togglePause(fullscreen=false){
  if(drivingTutorial.completed)return;
  if(raceEntry.active){skipRaceEntry();return;}
  if (engine.state === 'paused') {
    resumeRace(fullscreen);
  } else pauseRace();
  keys.clear();
}
function rescue(id){if(engine.cars[id-1].finished)return;const before=engine.cars[id-1].rescueCount;if(raceMode!=='tutorial')ghostRecorder.invalidate(id);engine.rescue(id);if(raceMode==='tutorial')drivingTutorial.manualRescue(before,engine.cars[id-1]);lastRescueCounts[id-1]=engine.cars[id-1].rescueCount;renderer.resetCameras(engine,id);notices[id-1]='返回赛道 · 罚停 2 秒';noticeUntil[id-1]=toastTime+2.2;}
$('start').addEventListener('click',openRaceSetup);$('again').addEventListener('click',showRaceStart);$('restart').addEventListener('click',openRaceSetup);
$('resume').addEventListener('click',()=>resumeRace(true));$('pause').addEventListener('click',()=>togglePause(true));
function raceRecords(cars = engine.cars) {
  if(raceMode==='tutorial')return [];
  return cars.filter(car => !(raceMode === 'ai' && car.id === 2)).map(car => ({
    playerId:car.id, driverLabel:names[car.id-1], mode:raceMode, laps:engine.laps, city:TRACK.id,
    finished:Boolean(car.finished), timeMs:car.finished ? Math.round(car.finishTime * 1000) : undefined,
    replay:ghostRecorder.bestReplay(car.id), raceReplay:ghostRecorder.fullRaceReplay(car.id),
  }));
}
function returnToMenu() {
  const restore=engine.state!=='menu'?lastRaceSettings:null;
  void exitRaceFullscreen();
  cancelRaceEntry();drivingTutorial.cancel();
  cancelChallengeLoad();challengeSetup=null;ghostClient.menu(); leaderboard.setRaceActive(false);
  if (raceMode!=='tutorial'&&!['finished','menu'].includes(engine.state)) leaderboard.showResults(raceRecords());
  ghostRecorder.reset(); splitTiming.reset(); activeGhosts=[]; buildChallengeRacePanel(); renderer.setGhostPoses?.([]);
  engine.reset();
  if(restore){
    selectedMode=restore.mode;manualGhosts=restore.manualGhosts;
    if(TRACK.id!==restore.city)selectCircuit(restore.city);
  }
  updateMode();refreshTrackUI();lastRescueCounts=[0,0];keys.clear();renderer.resetCameras(engine);
  const selected = ghostClient.node('ghost-enabled').checked ? ghostClient.selections() : [];
  $('ghost-race-label').textContent = (selectedMode!=='local'?[]:selected).map(ghost => `${ghost.colorLabel}幽灵 · 「${ghost.entry.name}」`).join('  /  ');
  updateUI(performance.now()/1000);
  $('start').focus({preventScroll:true});
}
let recordsReturnFocus=null;
function openRecords(event) {
  event?.preventDefault(); keys.clear();
  if(['racing','countdown'].includes(engine.state))pauseRace();
  recordsReturnFocus=event?.currentTarget||event?.target||document.activeElement;
  $('records-center').hidden=false;
  $('records-center').focus({preventScroll:true});
}
function closeRecords(event,restoreFocus=true) {
  event?.preventDefault(); keys.clear();
  const wasOpen=!$('records-center').hidden;
  $('records-center').hidden=true;
  if(wasOpen&&restoreFocus)recordsReturnFocus?.focus?.({preventScroll:true});
}
function showRaceStart(event) {
  event?.preventDefault();
  closeRecords(null,false);
  if (engine.state === 'finished') returnToMenu();
  $('race-stage').scrollIntoView?.({behavior:'smooth',block:'start'});
  (engine.state === 'menu' ? $('start') : engine.state === 'paused' ? $('resume') : canvas).focus({preventScroll:true});
}
$('menu-records').addEventListener('click',openRecords);
$('records-close').addEventListener('click',closeRecords);
$('records-start').addEventListener('click',showRaceStart);

$('setup-menu').addEventListener('click',()=>{
  returnToMenu();
  $('race-setup-dialog').close();
  $('start').focus({preventScroll:true});
});
$('back-menu').addEventListener('click',returnToMenu);
$('pause-menu').addEventListener('click',returnToMenu);
function selectLaps() {
  ghostClient.setLaps(selectedLaps);
  document.querySelectorAll('.total-laps').forEach(el=>el.textContent=selectedLaps);
}

function applyPlayerColors() {
  // Driver identity is fixed: the solo driver/P1 is cyan; local P2 is orange.
  const indices = [0,1];
  const palette = ['#51dfe5','#ff9870'], labels = ['青色闪电','橙色风暴'];
  engine.cars.forEach((car,i)=>{car.colorIndex=indices[i];colors[i]=palette[indices[i]];names[i]=labels[indices[i]];});
  document.querySelectorAll('.player-card').forEach((node,i)=>{node.classList.toggle('cyan',indices[i]===0);node.classList.toggle('orange',indices[i]===1);});
  document.querySelectorAll('.control-player').forEach((node,i)=>{node.classList.toggle('cyan',indices[i]===0);node.classList.toggle('orange',indices[i]===1);});
  for (const id of [1,2]) {
    $('player'+id+'-name').textContent=names[id-1]; $('control-player'+id+'-name').textContent=names[id-1];
    $('help-player'+id+'-name').textContent=`0${id} ${names[id-1]}`;
    $('finisher'+id).style.setProperty('--accent',colors[id-1]);
    $('race-position'+id).style.setProperty('--accent',colors[id-1]);
  }
  document.querySelectorAll('[data-help-player]').forEach(node=>node.style.setProperty('--accent',colors[Number(node.dataset.helpPlayer)-1]));
  document.querySelectorAll('.speed-readout').forEach((node,i)=>node.style.setProperty('--accent',colors[i]));
  document.querySelectorAll('.live-dot').forEach((node,i)=>node.style.background=colors[i%2]);
}
function refreshBindings() {
  document.querySelectorAll('[data-bind-player]').forEach(button=>{
    const player=Number(button.dataset.bindPlayer),action=button.dataset.bindAction;
    const capturing=bindingCapture?.player===player&&bindingCapture?.action===action;
    button.textContent=capturing?'请按一个键…':bindings.label(player,action);
    button.classList.toggle('capturing',capturing);button.setAttribute('aria-pressed',String(capturing));
    button.setAttribute('aria-label',`P${player} ${ACTION_LABELS[action]}：${button.textContent}`);
  });
  document.querySelectorAll('[data-control-player]').forEach(node=>node.textContent=bindings.label(Number(node.dataset.controlPlayer),node.dataset.controlAction));
  canvas.setAttribute('aria-label',selectedMode!=='local'?'单人完整视野斜后方赛车。自定义按键见下方操作说明。':'左右分屏斜后方赛车。自定义按键见下方操作说明。');
  $('ai-control-note').textContent='幽灵均不碰撞；你完赛后立即结算。';
  drivingTutorial.refresh();
  refreshPauseUI();
}
function updateMode() {
  const solo=selectedMode!=='local'; if(engine.cars.length!==(solo?1:2))engine.setPlayerCount(solo?1:2); applyPlayerColors();
  renderer.setSinglePlayer(solo); document.body.classList.toggle('solo-mode',solo);
  document.body.classList.toggle('tutorial-mode',selectedMode==='tutorial');
  $('race-arena').setAttribute('aria-label',solo?'单人赛道，镜头跟随你的赛车':'左右分屏赛道，左侧玩家一，右侧玩家二');
  $('player2-label').textContent=solo?'GHOST CHALLENGE':'PLAYER 02'; $('control-player2-chip').textContent=solo?'GHOST':'P2';
  $('mode-label').textContent=selectedMode==='tutorial'?'新手教程':solo?'幽灵挑战':'双人分屏'; $('mode-english').textContent=solo?'SINGLE PLAYER':'LOCAL MULTIPLAYER';
  $('player1-alternate-controls').classList.toggle('hidden',!solo);
  $('player2-controls').classList.toggle('hidden',solo); $('ai-control-note').classList.toggle('hidden',!solo);
  $('help-mode-description').textContent=selectedMode==='tutorial'?'跟着提示练习加速、转向、刹车、氮气与复位。练习不记录成绩。':solo?'人类幽灵优先，配速幽灵补位。':'两位玩家共用键盘，各占半个屏幕。先完成全部圈数的玩家获胜；另一位可继续跑完，双方完赛后一起结算。';
  document.querySelectorAll('[data-mode]').forEach(button=>{const active=button.dataset.mode===selectedMode;button.classList.toggle('selected',active);button.setAttribute('aria-pressed',String(active));});
  refreshBindings();
}
document.querySelectorAll('[data-mode]').forEach(button=>button.addEventListener('click',()=>{if(engine.state!=='menu')return;selectedMode=['ai','tutorial'].includes(button.dataset.mode)?button.dataset.mode:'local';updateMode();}));
function openBindings() {
  pauseRace(); keys.clear(); bindingCapture=null; refreshBindings();
  $('bindings-message').textContent='点击要修改的动作，再按一个新键。重复键会提示；Esc 取消选键。';
  $('bindings-dialog').showModal();
}
$('open-bindings').addEventListener('click',openBindings); $('pause-bindings').addEventListener('click',openBindings);
document.querySelectorAll('[data-bind-player]').forEach(button=>button.addEventListener('click',()=>{
  bindingCapture={player:Number(button.dataset.bindPlayer),action:button.dataset.bindAction};
  $('bindings-message').textContent=`为 P${bindingCapture.player} 的${ACTION_LABELS[bindingCapture.action]}按一个新键；Esc 取消。`;refreshBindings();
}));
for(const id of ['bindings-done','bindings-close']) $(id).addEventListener('click',()=>$('bindings-dialog').close());
$('bindings-dialog').addEventListener('close',()=>{bindingCapture=null;keys.clear();refreshBindings();});
$('bindings-dialog').addEventListener('cancel',event=>{if(bindingCapture){event.preventDefault();bindingCapture=null;refreshBindings();$('bindings-message').textContent='已取消选键。';}});
$('bindings-reset').addEventListener('click',()=>{bindingCapture=null;const saved=bindings.reset();keys.clear();refreshBindings();$('bindings-message').textContent=saved?'已恢复默认键位并保存。':'已恢复默认键位，本次游玩有效。';});
updateMode();selectLaps(selectedLaps);
let settingsReturnFocus=null;
function openSettings(event) {
  keys.clear();
  if(['racing','countdown'].includes(engine.state))pauseRace();
  settingsReturnFocus=event?.currentTarget||event?.target||document.activeElement;
  if(!$('settings-dialog').open)$('settings-dialog').showModal();
}
for(const id of ['menu-settings','pause-settings'])$(id).addEventListener('click',openSettings);
$('close-settings').addEventListener('click',()=>$('settings-dialog').close());
$('settings-dialog').addEventListener('close',()=>{keys.clear();settingsReturnFocus?.focus?.({preventScroll:true});});
$('sound').addEventListener('click',()=>{soundEnabled=!soundEnabled;$('sound').setAttribute('aria-pressed',String(soundEnabled));$('sound').title=soundEnabled?'关闭声音':'开启声音';$('sound').querySelector('span').textContent=soundEnabled?'声音开':'声音关';$('sound').querySelector('path').setAttribute('d',soundEnabled?'M11 5 6 9H3v6h3l5 4V5Zm5 3c2 2 2 6 0 8m3-11c4 4 4 10 0 14':'M11 5 6 9H3v6h3l5 4V5Zm5 4 5 6m0-6-5 6');if(soundEnabled){initAudio();audio?.resume();tone(600,.08,.04);}if(['racing','countdown'].includes(engine.state))canvas.focus({preventScroll:true});});
$('help').addEventListener('click',()=>{pauseRace();keys.clear();$('help-dialog').showModal();});
$('close-help').addEventListener('click',()=>$('help-dialog').close());$('help-done').addEventListener('click',()=>$('help-dialog').close());
$('help-dialog').addEventListener('click',event=>{if(event.target===$('help-dialog')){const r=$('help-dialog').getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)$('help-dialog').close();}});
function refreshPauseUI() {
  const customP=bindings.recognizes('KeyP'),shortcut=customP?'Esc':'P';
  $('pause').innerHTML=`${i18n.t(engine.state==='paused'?'继续':'暂停')} <kbd>${shortcut}</kbd>`;
  $('pause').setAttribute('aria-label',i18n.t(engine.state==='paused'?'继续比赛':'暂停比赛'));
  $('pause-shortcut').textContent=shortcut;
  const help=i18n.t(customP?'暂停时退出全屏 · 继续前倒数 3、2、1。P 已用于自定义驾驶。':'暂停时退出全屏 · 继续前倒数 3、2、1。Esc 也可暂停。');
  $('pause-help-text').replaceChildren(...help.split(/\b(Esc|P)\b/).filter(Boolean).map(text=>{
    const part=document.createElement(text==='Esc'||text==='P'?'kbd':'span');part.textContent=text;return part;
  }));
}
function refreshFullscreenUI() {
  const label=i18n.t(document.fullscreenElement?'退出全屏':'全屏');
  $('fullscreen-label').textContent=label;
  $('fullscreen').setAttribute('aria-label',label);
  $('fullscreen').setAttribute('title',label);
}
let fullscreenActive=Boolean(document.fullscreenElement),fullscreenEscapeGuard=false;
// Native exit promises and fullscreenchange can arrive in either order.
// Keep our own exit intent until the exit event, so a quick resume cannot be
// mistaken for a fresh Escape and the browser has finished resizing first.
let fullscreenExitTransition=null,fullscreenRequestSerial=0;
function finishFullscreenExit(transition){
  if(!transition.observed)return;
  if(fullscreenExitTransition===transition)fullscreenExitTransition=null;
  transition.resolve();
}
function exitRaceFullscreen(){
  fullscreenRequestSerial++;
  if(fullscreenExitTransition)return fullscreenExitTransition.promise;
  if(!document.fullscreenElement||typeof document.exitFullscreen!=='function')return Promise.resolve();
  const transition={settled:false,observed:false};
  transition.promise=new Promise(resolve=>{transition.resolve=resolve;});
  fullscreenExitTransition=transition;
  try{
    Promise.resolve(document.exitFullscreen()).then(()=>{
      transition.settled=true;finishFullscreenExit(transition);
    },()=>{transition.settled=true;transition.observed=true;finishFullscreenExit(transition);});
  }catch{transition.settled=true;transition.observed=true;finishFullscreenExit(transition);}
  return transition.promise;
}
async function requestRaceFullscreen() {
  const request=++fullscreenRequestSerial;
  if(fullscreenExitTransition){
    await fullscreenExitTransition.promise;
    if(request!==fullscreenRequestSerial||['paused','finished'].includes(engine.state))return;
  }
  const stage=$('race-stage');
  if(document.fullscreenElement || document.fullscreenEnabled===false || typeof stage.requestFullscreen!=='function')return;
  try {
    // Gesture callers reach the native request before the first await unless
    // they need to wait for a just-requested fullscreen exit to complete.
    await stage.requestFullscreen();
  } catch {}
}
async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await $('race-stage').requestFullscreen();
    refreshFullscreenUI();
    (engine.state==='finished' ? leaderboard.cards.find(card=>!card.done)?.input || canvas : canvas).focus({preventScroll: true});
  } catch { $('fullscreen').setAttribute('title',i18n.t('请使用浏览器的全屏功能')); }
}
$('fullscreen').addEventListener('click', toggleFullscreen);
$('fullscreen-exit').addEventListener('click', toggleFullscreen);
document.addEventListener('fullscreenchange',()=>{
  const active=Boolean(document.fullscreenElement),exited=fullscreenActive&&!active;fullscreenActive=active;
  if(active){
    fullscreenEscapeGuard=false;
    const languageDialog=$('language-dialog');
    if(languageDialog.open){
      const focused=languageDialog.contains(document.activeElement)?document.activeElement:null;
      // Fullscreen is added above an already-modal dialog in the top layer.
      languageDialog.close();languageDialog.showModal();
      focused?.focus({preventScroll:true});
    }
  }else if(exited&&fullscreenExitTransition){
    fullscreenExitTransition.observed=true;finishFullscreenExit(fullscreenExitTransition);
  }else if(exited){
    // Some browsers consume Escape; others dispatch it before or after this
    // event. Exiting always pauses, and the same key press must never resume.
    fullscreenEscapeGuard=true;keys.clear();
    if(raceEntry.active)skipRaceEntry();
    engine.pause();
  }
  refreshFullscreenUI();resize();
});
const controlKeys={has:code=>bindings.recognizes(code)||['Space','Escape','KeyP','KeyU'].includes(code)};

function typingTarget(event) {
  return event.isComposing || event.keyCode === 229
    || event.target?.closest?.('input, textarea, select, [contenteditable]');
}
function nativeActivation(event) {
  return ['Enter', 'Space'].includes(event.code)
    && event.target?.closest?.('button, a, input, select, textarea, [contenteditable]');
}
function isBoostKey(code){return [1,2].some(player=>bindings.code(player,'boost')===code);}
window.addEventListener('keydown',event=>{
  if ($('language-dialog').open || $('settings-dialog').open) return;
  if ($('bindings-dialog').open) {
    if (!bindingCapture || event.repeat) return;
    event.preventDefault();
    if (event.code==='Escape') {bindingCapture=null;refreshBindings();$('bindings-message').textContent='已取消选键。';return;}
    if (event.metaKey||event.ctrlKey||event.altKey) {$('bindings-message').textContent='请只按一个键，不使用系统组合键。';return;}
    const result=bindings.set(bindingCapture.player,bindingCapture.action,event.code);
    if(result.ok){bindingCapture=null;keys.clear();}
    $('bindings-message').textContent=result.ok?(result.persisted?'键位已保存。':'键位已修改，本次游玩有效。'):result.message;
    refreshBindings();return;
  }
  if(event.metaKey||event.ctrlKey||event.altKey)return;
  if($('help-dialog').open || leaderboard.busyDialog || typingTarget(event))return;
  if(!$('records-center').hidden){
    if(event.code==='Escape'&&!event.repeat){event.preventDefault();closeRecords();}
    return;
  }
  if(nativeActivation(event))return;
  if(isBoostKey(event.code)){
    // Holding Enter to activate a menu button can start repeating only after
    // that button launches the race and focuses the canvas. Such repeats must
    // not turn a UI activation (or a text-field key) into a driving hold.
    if(!event.repeat)heldBoostKeys.add(event.code);
    else if(!heldBoostKeys.has(event.code))return;
  }
  if($('race-setup-dialog').open)return;
  if(controlKeys.has(event.code)&&!(event.code==='Escape'&&document.fullscreenElement))event.preventDefault();
  if(raceEntry.active){if(!event.repeat&&['Escape','Space'].includes(event.code))skipRaceEntry();keys.clear();return;}
  if(drivingTutorial.completed){if(event.code==='Escape'&&!event.repeat)returnToMenu();return;}
  if(event.code==='KeyU'){
    if(!event.repeat&&['racing','countdown','paused'].includes(engine.state))openRaceSetup();
    return;
  }
  if(event.code==='Escape'&&!event.repeat){
    if(document.fullscreenElement||fullscreenEscapeGuard){keys.clear();pauseRace();}else togglePause();
    return;
  }
  if(event.code==='KeyP'&&!bindings.recognizes('KeyP')){if(!event.repeat)togglePause();return;}
  if(event.code==='Space'&&!event.repeat){if(engine.state==='menu'||engine.state==='finished')openRaceSetup();else togglePause();return;}
  if(!event.repeat&&engine.state==='racing') for(const id of [1,2]) if(event.code===bindings.code(id,'rescue')){rescue(raceMode!=='local'?1:id);return;}
  if (['racing', 'countdown'].includes(engine.state) && bindings.recognizes(event.code)) keys.add(event.code);
});
window.addEventListener('keyup',event=>{keys.delete(event.code);heldBoostKeys.delete(event.code);if(event.code==='Escape')fullscreenEscapeGuard=false;if(controlKeys.has(event.code)&&!$('settings-dialog').open&&!$('help-dialog').open&&!$('bindings-dialog').open&&!$('race-setup-dialog').open&&$('records-center').hidden&&!leaderboard.busyDialog&&!typingTarget(event)&&!nativeActivation(event))event.preventDefault();});
window.addEventListener('blur',()=>{entryWindowFocused=false;keys.clear();heldBoostKeys.clear();if(!raceEntry.active)pauseRace();});
window.addEventListener('focus',()=>{entryWindowFocused=true;});
document.addEventListener('visibilitychange',()=>{if(document.hidden){keys.clear();heldBoostKeys.clear();if(!raceEntry.active)pauseRace();}});
function loop(timestamp) {
  const dt = Math.min((timestamp - lastTime) / 1000, .05);
  lastTime = timestamp;
  const now = timestamp / 1000;
  toastTime += engine.state === 'racing' ? dt : 0;
  if (!renderer.available) { keys.clear(); heldBoostKeys.clear(); if(!raceEntry.active)pauseRace(); }
  const entering=raceEntry.active;
  const entryState=raceEntry.update(entering&&!document.hidden&&entryWindowFocused&&renderer.available?dt:0);
  renderer.setEntryProgress?.(entryState.active?(entryState.previewProgress??0):null);
  const pressed=new Set(keys);
  for(const code of heldBoostKeys){if(isBoostKey(code))pressed.add(code);else heldBoostKeys.delete(code);}
  const frameKeys = bindings.frameKeys(pressed, raceMode !== 'local');
  if(entering){
    keys.clear();
    if(!entryState.active)renderer.resetCameras(engine);
  }else{
    if(raceMode!=='tutorial'){ghostRecorder.sample(engine,raceMode==='ai'?[1]:[1,2]);splitTiming.sample(engine);}
    // Present the clear track at time zero before applying any racing input.
    // A frame crossing the final beat must not drive beneath the old overlay.
    if(!(engine.state==='countdown'&&fullscreenExitTransition))
      engine.step(engine.state==='countdown'?Math.min(dt,engine.countdown):dt, frameKeys);
    if(raceMode==='tutorial'){
      if(engine.state==='racing')drivingTutorial.update(engine.cars[0],frameKeys);
      if(engine.state==='finished')drivingTutorial.finish('lap');
    }
  }
  for(const [i,car] of engine.cars.entries()){
    if(car.rescueCount>lastRescueCounts[i]){
      if(raceMode!=='tutorial')ghostRecorder.invalidate(car.id);renderer.resetCameras(engine,car.id);
      notices[i]=car.rescueReason==='offroad'?'离开赛道满 7 秒 · 已自动复位':'返回赛道 · 罚停 2 秒';
      noticeUntil[i]=toastTime+2.2;
    }
    lastRescueCounts[i]=car.rescueCount;
  }
  if(!entering&&raceMode!=='tutorial'){splitTiming.sample(engine);ghostRecorder.sample(engine,raceMode==='ai'?[1]:[1,2]);}
  renderer.setGhostPoses?.(engine.cars.map(car => !car.finished && ['countdown','racing','paused'].includes(engine.state) ? activeGhosts.filter(ghost=>(ghost.replay.kind==='race'||car._started) && (raceMode!=='ai'||challengeElapsed(car)<=ghost.replay.durationMs)).map(ghost => ({...sampleReplay(ghost.replay,(ghost.replay.kind==='race'?engine.time:car.lapTime)*1000),slotId:ghost.slotId})).filter(pose=>Number.isFinite(pose.x)) : []));
  updateRaceNotices();
  renderer.render(engine, dt, now);
  drawHUD(now);
  updateUI(now);
  updateAudio();
  requestAnimationFrame(loop);
}
$('language-toggle').addEventListener('click',()=>{keys.clear();pauseRace();});
i18n.init();
resize();requestAnimationFrame(loop);
