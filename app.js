"use strict";
const STORAGE_KEY="quizScorebordV3",DEFAULT_TEAMS=["Team A","Team B","Team C","Team D"],MAX_HISTORY=30;
const sounds={score:new Audio("sounds/score.mp3"),fail:new Audio("sounds/fail.mp3"),leader:new Audio("sounds/leader.mp3"),winner:new Audio("sounds/winner.mp3")},tetris: new Audio("sounds/tetris.mp3")
,function stopAllSounds() {

    Object.values(sounds).forEach(sound => {

        sound.pause();

        sound.currentTime = 0;

    });

}

Object.values(sounds).forEach(s=>s.preload="auto");
const E={quizTitle:document.getElementById("quizTitle"),presentationTitle:document.getElementById("presentationTitle"),roundName:document.getElementById("roundName"),addRoundButton:document.getElementById("addRoundButton"),addTeamButton:document.getElementById("addTeamButton"),undoButton:document.getElementById("undoButton"),presentationButton:document.getElementById("presentationButton"),exitPresentationButton:document.getElementById("exitPresentationButton"),backupButton:document.getElementById("backupButton"),restoreButton:document.getElementById("restoreButton"),restoreInput:document.getElementById("restoreInput"),winnerButton:document.getElementById("winnerButton"),resetButton:document.getElementById("resetButton"),scoreboard:document.getElementById("scoreboard"),ranking:document.getElementById("ranking")};
function id(p){return `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,8)}`}
function fresh(){return{version:3,title:"Quiz Scorebord",teams:DEFAULT_TEAMS.map(name=>({id:id("team"),name})),rounds:[]}}
function normalize(x){if(!x||!Array.isArray(x.teams)||!Array.isArray(x.rounds))throw Error();const teams=x.teams.map(t=>({id:String(t.id||id("team")),name:String(t.name||"Team")}));if(!teams.length)throw Error();const rounds=x.rounds.map(r=>{const scores={};teams.forEach(t=>scores[t.id]=Number(r.scores?.[t.id])||0);return{id:String(r.id||id("round")),name:String(r.name||"Ronde"),locked:Boolean(r.locked),scores}});return{version:3,title:typeof x.title==="string"?x.title:"Quiz Scorebord",teams,rounds}}
function load(){try{const x=JSON.parse(localStorage.getItem(STORAGE_KEY));return x?normalize(x):fresh()}catch{return fresh()}}
let state=load(),history=[],previousLeaderId="";
function save(){localStorage.setItem(STORAGE_KEY,JSON.stringify(state))}
function snapshot(){history.push(JSON.stringify(state));if(history.length>MAX_HISTORY)history.shift();E.undoButton.disabled=!history.length}
function undo(){if(!history.length)return;state=normalize(JSON.parse(history.pop()));previousLeaderId=leaderId(true);save();render()}
function stopAllSounds() {

    Object.values(sounds).forEach(sound => {
        sound.pause();
        sound.currentTime = 0;
    });

}

function play(sound) {

    stopAllSounds();

    sound.play().catch(error => {
        console.log("Geluid kon niet starten:", error);
    });

}

function esc(v){return String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"})[c])}
function score(r,t){return Number(r.scores[t])||0}
function total(t){return state.rounds.reduce((n,r)=>n+score(r,t),0)}
function ranked(){return state.teams.map((t,i)=>({...t,score:total(t.id),i})).sort((a,b)=>b.score-a.score||a.i-b.i)}
function placed(){let last=null,place=0;return ranked().map((t,i)=>{place=last===t.score?place:i+1;last=t.score;return{...t,place}})}
function leaderId(points=true){const x=ranked();if(!x.length||points&&x.every(t=>t.score===0))return"";return x[0].id}
function leaderSound(){const now=leaderId(true);if(now&&previousLeaderId&&now!==previousLeaderId)play(sounds.leader);if(now)previousLeaderId=now}
function addTeam(){snapshot();const t={id:id("team"),name:`Team ${state.teams.length+1}`};state.teams.push(t);state.rounds.forEach(r=>r.scores[t.id]=0);save();render()}
function removeTeam(tid){if(state.teams.length<=1)return alert("Er moet minstens één team overblijven.");const t=state.teams.find(x=>x.id===tid);if(!t||!confirm(`Team “${t.name}” verwijderen?`))return;snapshot();state.teams=state.teams.filter(x=>x.id!==tid);state.rounds.forEach(r=>delete r.scores[tid]);previousLeaderId=leaderId(true);save();render()}
function renameTeam(tid,v){const t=state.teams.find(x=>x.id===tid);if(!t)return;t.name=v;save();renderRanking()}
function addRound(){const name=E.roundName.value.trim();if(!name)return E.roundName.focus();snapshot();const scores={};state.teams.forEach(t=>scores[t.id]=0);state.rounds.push({id:id("round"),name,locked:false,scores});E.roundName.value="";save();render()}
function removeRound(rid){const r=state.rounds.find(x=>x.id===rid);if(!r||!confirm(`Ronde “${r.name}” verwijderen?`))return;snapshot();state.rounds=state.rounds.filter(x=>x.id!==rid);previousLeaderId=leaderId(true);save();render()}
function lockRound(rid){const r=state.rounds.find(x=>x.id===rid);if(!r)return;snapshot();r.locked=!r.locked;save();renderBoard()}
function setScore(rid,tid,v){const r=state.rounds.find(x=>x.id===rid);if(!r||r.locked)return;const old=score(r,tid),val=parseInt(v,10)||0;if(val===old)return;snapshot();r.scores[tid]=val;play(val>old?sounds.score:sounds.fail);save();renderBoard();renderRanking();leaderSound()}
function adjust(rid,tid,n){const r=state.rounds.find(x=>x.id===rid);if(!r||r.locked)return;snapshot();r.scores[tid]=score(r,tid)+n;play(n>0?sounds.score:sounds.fail);save();renderBoard();renderRanking();leaderSound()}
function renderBoard(){if(!state.rounds.length){E.scoreboard.innerHTML='<div class="empty-state"><strong>Nog geen rondes toegevoegd.</strong><span>Voeg hierboven je eerste ronde toe.</span></div>';return}let h='<table><thead><tr><th class="sticky-team">Team</th>';state.rounds.forEach(r=>h+=`<th class="${r.locked?'locked-column':''}"><div class="round-title"><span>${esc(r.name)}</span><div class="round-actions"><button class="icon-button" data-lock="${r.id}" title="${r.locked?'Ontgrendelen':'Vergrendelen'}">${r.locked?'🔒':'🔓'}</button><button class="icon-button" data-delround="${r.id}" title="Ronde verwijderen">×</button></div></div></th>`);h+='<th>Totaal</th></tr></thead><tbody>';state.teams.forEach(t=>{h+=`<tr><td class="sticky-team team-cell"><div class="team-controls"><input class="team-name-input" value="${esc(t.name)}" data-name="${t.id}"><button class="icon-button delete-team" data-delteam="${t.id}">🗑</button></div></td>`;state.rounds.forEach(r=>{const d=r.locked?'disabled':'';h+=`<td class="score-cell ${r.locked?'locked-column':''}"><input class="score-input" type="number" inputmode="numeric" value="${score(r,t.id)}" data-score="${r.id}" data-team="${t.id}" ${d}><div class="score-buttons"><button data-adj="${r.id}" data-team="${t.id}" data-n="1" ${d}>+1</button><button data-adj="${r.id}" data-team="${t.id}" data-n="5" ${d}>+5</button><button class="minus" data-adj="${r.id}" data-team="${t.id}" data-n="-1" ${d}>−1</button></div></td>`});h+=`<td class="total-cell">${total(t.id)}</td></tr>`});E.scoreboard.innerHTML=h+'</tbody></table>';
E.scoreboard.querySelectorAll('[data-name]').forEach(x=>x.oninput=e=>renameTeam(e.target.dataset.name,e.target.value));E.scoreboard.querySelectorAll('[data-delteam]').forEach(x=>x.onclick=e=>removeTeam(e.currentTarget.dataset.delteam));E.scoreboard.querySelectorAll('[data-delround]').forEach(x=>x.onclick=e=>removeRound(e.currentTarget.dataset.delround));E.scoreboard.querySelectorAll('[data-lock]').forEach(x=>x.onclick=e=>lockRound(e.currentTarget.dataset.lock));E.scoreboard.querySelectorAll('[data-score]').forEach(x=>x.onchange=e=>setScore(e.target.dataset.score,e.target.dataset.team,e.target.value));E.scoreboard.querySelectorAll('[data-adj]').forEach(x=>x.onclick=e=>adjust(e.currentTarget.dataset.adj,e.currentTarget.dataset.team,Number(e.currentTarget.dataset.n)))}
function renderRanking(){const m={1:"🥇",2:"🥈",3:"🥉"};E.ranking.innerHTML=placed().map(t=>`<li class="place-${t.place}"><span class="medal">${m[t.place]||`${t.place}.`}</span><span class="rank-name">${esc(t.name||"Naamloos team")}</span><strong>${t.score} punten</strong></li>`).join("")}
function render(){E.quizTitle.value=state.title;E.presentationTitle.textContent=state.title||"Quiz Scorebord";renderBoard();renderRanking();E.undoButton.disabled=!history.length}
function presentation(off=false){const on=off?false:!document.body.classList.contains("presentation-mode");document.body.classList.toggle("presentation-mode",on);if(on&&document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>{});if(!on&&document.fullscreenElement&&document.exitFullscreen)document.exitFullscreen().catch(()=>{})}
function backup(){const payload={app:"Quiz Scorebord",exportedAt:new Date().toISOString(),data:state};const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download=`quiz-backup-${new Date().toISOString().slice(0,10)}.json`;a.click();URL.revokeObjectURL(url)}
async function restore(file){try{const p=JSON.parse(await file.text()),x=normalize(p.data||p);if(!confirm("Deze back-up herstellen? De huidige quiz wordt vervangen."))return;snapshot();state=x;previousLeaderId=leaderId(true);save();render();alert("Back-up hersteld.")}catch{alert("Ongeldig back-upbestand.")}finally{E.restoreInput.value=""}}
E.addTeamButton.onclick=addTeam;E.addRoundButton.onclick=addRound;E.roundName.onkeydown=e=>{if(e.key==="Enter")addRound()};E.quizTitle.oninput=e=>{state.title=e.target.value;E.presentationTitle.textContent=state.title||"Quiz Scorebord";save()};E.undoButton.onclick=undo;E.presentationButton.onclick=()=>presentation(false);E.exitPresentationButton.onclick=()=>presentation(true);E.backupButton.onclick=backup;E.restoreButton.onclick=()=>E.restoreInput.click();E.restoreInput.onchange=e=>{if(e.target.files?.[0])restore(e.target.files[0])};E.winnerButton.onclick=()=>play(sounds.winner);E.resetButton.onclick=()=>{if(!confirm("De volledige quiz resetten?"))return;snapshot();state=fresh();previousLeaderId="";save();render()};document.onkeydown=e=>{if(e.key==="Escape"&&document.body.classList.contains("presentation-mode"))presentation(true)};
document.getElementById("tetrisButton")
    .addEventListener("click", () => {
        play(sounds.tetris);
    });

document.getElementById("stopSoundButton")
    .addEventListener("click", stopAllSounds);
document.getElementById("tetrisButton")
    .addEventListener("click", () => {
        play(sounds.tetris);
    });

document.getElementById("stopSoundButton")
    .addEventListener("click", stopAllSounds);

render();
