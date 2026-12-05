"use strict";

const STORAGE_KEY = "quizScorebordV2";
const DEFAULT_TEAMS = ["Team A", "Team B", "Team C", "Team D"];
const MAX_HISTORY = 30;

const sounds = {
  score: new Audio("sounds/score.mp3"),
  fail: new Audio("sounds/fail.mp3"),
  leader: new Audio("sounds/leader.mp3"),
  winner: new Audio("sounds/winner.mp3")
};
Object.values(sounds).forEach(sound => { sound.preload = "auto"; });

let state = loadState();
let history = [];
let previousLeaderId = getLeaderId(true);

const elements = {
  quizTitle: document.getElementById("quizTitle"),
  presentationTitle: document.getElementById("presentationTitle"),
  roundName: document.getElementById("roundName"),
  addRoundButton: document.getElementById("addRoundButton"),
  addTeamButton: document.getElementById("addTeamButton"),
  undoButton: document.getElementById("undoButton"),
  themeButton: document.getElementById("themeButton"),
  presentationButton: document.getElementById("presentationButton"),
  exitPresentationButton: document.getElementById("exitPresentationButton"),
  backupButton: document.getElementById("backupButton"),
  restoreButton: document.getElementById("restoreButton"),
  restoreInput: document.getElementById("restoreInput"),
  winnerButton: document.getElementById("winnerButton"),
  resetButton: document.getElementById("resetButton"),
  scoreboard: document.getElementById("scoreboard"),
  ranking: document.getElementById("ranking")
};

function makeId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function freshState() {
  return {
    version: 2,
    title: "Quiz Scorebord",
    dark: false,
    teams: DEFAULT_TEAMS.map(name => ({ id: makeId("team"), name })),
    rounds: []
  };
}

function normalizeState(candidate) {
  if (!candidate || !Array.isArray(candidate.teams) || !Array.isArray(candidate.rounds)) {
    throw new Error("Ongeldig back-upbestand");
  }
  const teams = candidate.teams.map(team => ({
    id: String(team.id || makeId("team")),
    name: String(team.name || "Team")
  }));
  if (!teams.length) throw new Error("Een quiz moet minstens één team bevatten");
  const rounds = candidate.rounds.map(round => {
    const scores = {};
    teams.forEach(team => { scores[team.id] = Number(round.scores?.[team.id]) || 0; });
    return {
      id: String(round.id || makeId("round")),
      name: String(round.name || "Ronde"),
      locked: Boolean(round.locked),
      scores
    };
  });
  return {
    version: 2,
    title: typeof candidate.title === "string" ? candidate.title : "Quiz Scorebord",
    dark: Boolean(candidate.dark),
    teams,
    rounds
  };
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return saved ? normalizeState(saved) : freshState();
  } catch {
    return freshState();
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function pushHistory() {
  history.push(JSON.stringify(state));
  if (history.length > MAX_HISTORY) history.shift();
  updateUndoButton();
}

function undo() {
  if (!history.length) return;
  state = normalizeState(JSON.parse(history.pop()));
  previousLeaderId = getLeaderId(true);
  saveState();
  render();
  updateUndoButton();
}

function updateUndoButton() {
  elements.undoButton.disabled = history.length === 0;
}

function playSound(sound) {
  sound.pause();
  sound.currentTime = 0;
  sound.play().catch(() => {});
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#039;"
  })[character]);
}

function scoreFor(round, teamId) {
  return Number(round.scores[teamId]) || 0;
}

function totalFor(teamId) {
  return state.rounds.reduce((sum, round) => sum + scoreFor(round, teamId), 0);
}

function rankedTeams() {
  return state.teams
    .map((team, index) => ({ ...team, score: totalFor(team.id), index }))
    .sort((a, b) => b.score - a.score || a.index - b.index);
}

function rankedTeamsWithPlaces() {
  const ranking = rankedTeams();
  let previousScore = null;
  let previousPlace = 0;
  return ranking.map((team, index) => {
    const place = previousScore === team.score ? previousPlace : index + 1;
    previousScore = team.score;
    previousPlace = place;
    return { ...team, place };
  });
}

function getLeaderId(requirePoints = true) {
  const ranking = rankedTeams();
  if (!ranking.length) return "";
  if (requirePoints && ranking.every(team => team.score === 0)) return "";
  return ranking[0].id;
}

function checkLeaderChange() {
  const currentLeaderId = getLeaderId(true);
  if (currentLeaderId && previousLeaderId && currentLeaderId !== previousLeaderId) {
    playSound(sounds.leader);
  }
  if (currentLeaderId) previousLeaderId = currentLeaderId;
}

function addTeam() {
  pushHistory();
  const team = { id: makeId("team"), name: `Team ${state.teams.length + 1}` };
  state.teams.push(team);
  state.rounds.forEach(round => { round.scores[team.id] = 0; });
  saveState();
  render();
}

function removeTeam(teamId) {
  if (state.teams.length <= 1) {
    alert("Er moet minstens één team overblijven.");
    return;
  }
  const team = state.teams.find(item => item.id === teamId);
  if (!team || !confirm(`Team “${team.name}” verwijderen?`)) return;
  pushHistory();
  state.teams = state.teams.filter(item => item.id !== teamId);
  state.rounds.forEach(round => { delete round.scores[teamId]; });
  previousLeaderId = getLeaderId(true);
  saveState();
  render();
}

function updateTeamName(teamId, value) {
  const team = state.teams.find(item => item.id === teamId);
  if (!team) return;
  team.name = value;
  saveState();
  renderRanking();
}

function addRound() {
  const name = elements.roundName.value.trim();
  if (!name) {
    elements.roundName.focus();
    return;
  }
  pushHistory();
  const scores = {};
  state.teams.forEach(team => { scores[team.id] = 0; });
  state.rounds.push({ id: makeId("round"), name, locked: false, scores });
  elements.roundName.value = "";
  saveState();
  render();
}

function removeRound(roundId) {
  const round = state.rounds.find(item => item.id === roundId);
  if (!round || !confirm(`Ronde “${round.name}” verwijderen?`)) return;
  pushHistory();
  state.rounds = state.rounds.filter(item => item.id !== roundId);
  previousLeaderId = getLeaderId(true);
  saveState();
  render();
}

function toggleRoundLock(roundId) {
  const round = state.rounds.find(item => item.id === roundId);
  if (!round) return;
  pushHistory();
  round.locked = !round.locked;
  saveState();
  renderScoreboard();
}

function setScore(roundId, teamId, value) {
  const round = state.rounds.find(item => item.id === roundId);
  if (!round || round.locked) return;
  const oldScore = scoreFor(round, teamId);
  const newScore = Number.parseInt(value, 10) || 0;
  if (newScore === oldScore) return;
  pushHistory();
  round.scores[teamId] = newScore;
  playSound(newScore > oldScore ? sounds.score : sounds.fail);
  saveState();
  renderScoreboard();
  renderRanking();
  checkLeaderChange();
}

function adjustScore(roundId, teamId, amount) {
  const round = state.rounds.find(item => item.id === roundId);
  if (!round || round.locked) return;
  pushHistory();
  round.scores[teamId] = scoreFor(round, teamId) + amount;
  playSound(amount > 0 ? sounds.score : sounds.fail);
  saveState();
  renderScoreboard();
  renderRanking();
  checkLeaderChange();
}

function renderScoreboard() {
  if (!state.rounds.length) {
    elements.scoreboard.innerHTML = `
      <div class="empty-state">
        <strong>Nog geen rondes toegevoegd.</strong>
        <span>Voeg hierboven je eerste ronde toe.</span>
      </div>`;
    return;
  }

  let html = "<table><thead><tr><th class=\"sticky-team\">Team</th>";
  state.rounds.forEach(round => {
    const lockLabel = round.locked ? "Ronde ontgrendelen" : "Ronde vergrendelen";
    const lockIcon = round.locked ? "🔒" : "🔓";
    html += `<th class="${round.locked ? "locked-column" : ""}"><div class="round-title"><span>${escapeHtml(round.name)}</span><div class="round-actions"><button type="button" class="icon-button" data-lock-round="${round.id}" aria-label="${lockLabel}" title="${lockLabel}">${lockIcon}</button><button type="button" class="icon-button" data-remove-round="${round.id}" aria-label="Ronde verwijderen" title="Ronde verwijderen">×</button></div></div></th>`;
  });
  html += "<th>Totaal</th></tr></thead><tbody>";

  state.teams.forEach(team => {
    html += `<tr><td class="sticky-team team-cell"><div class="team-controls"><input class="team-name-input" value="${escapeHtml(team.name)}" data-team-name="${team.id}" aria-label="Teamnaam"><button type="button" class="icon-button delete-team" data-remove-team="${team.id}" aria-label="Team verwijderen">🗑</button></div></td>`;
    state.rounds.forEach(round => {
      const disabled = round.locked ? "disabled" : "";
      html += `<td class="score-cell ${round.locked ? "locked-column" : ""}"><input class="score-input" type="number" inputmode="numeric" value="${scoreFor(round, team.id)}" data-score-round="${round.id}" data-score-team="${team.id}" ${disabled} aria-label="Score ${escapeHtml(team.name)}"><div class="score-buttons"><button type="button" data-adjust-round="${round.id}" data-adjust-team="${team.id}" data-adjust-amount="1" ${disabled}>+1</button><button type="button" data-adjust-round="${round.id}" data-adjust-team="${team.id}" data-adjust-amount="5" ${disabled}>+5</button><button type="button" class="minus" data-adjust-round="${round.id}" data-adjust-team="${team.id}" data-adjust-amount="-1" ${disabled}>−1</button></div></td>`;
    });
    html += `<td class="total-cell">${totalFor(team.id)}</td></tr>`;
  });

  elements.scoreboard.innerHTML = html + "</tbody></table>";
  elements.scoreboard.querySelectorAll("[data-team-name]").forEach(input => input.addEventListener("input", event => updateTeamName(event.target.dataset.teamName, event.target.value)));
  elements.scoreboard.querySelectorAll("[data-remove-team]").forEach(button => button.addEventListener("click", event => removeTeam(event.currentTarget.dataset.removeTeam)));
  elements.scoreboard.querySelectorAll("[data-remove-round]").forEach(button => button.addEventListener("click", event => removeRound(event.currentTarget.dataset.removeRound)));
  elements.scoreboard.querySelectorAll("[data-lock-round]").forEach(button => button.addEventListener("click", event => toggleRoundLock(event.currentTarget.dataset.lockRound)));
  elements.scoreboard.querySelectorAll("[data-score-round]").forEach(input => input.addEventListener("change", event => setScore(event.target.dataset.scoreRound, event.target.dataset.scoreTeam, event.target.value)));
  elements.scoreboard.querySelectorAll("[data-adjust-round]").forEach(button => button.addEventListener("click", event => adjustScore(event.currentTarget.dataset.adjustRound, event.currentTarget.dataset.adjustTeam, Number(event.currentTarget.dataset.adjustAmount))));
}

function renderRanking() {
  const medals = { 1: "🥇", 2: "🥈", 3: "🥉" };
  elements.ranking.innerHTML = rankedTeamsWithPlaces().map(team => `
    <li class="place-${team.place}">
      <span class="medal">${medals[team.place] || `${team.place}.`}</span>
      <span class="rank-name">${escapeHtml(team.name || "Naamloos team")}</span>
      <strong>${team.score} punten</strong>
    </li>`).join("");
}

function renderTheme() {
  document.body.classList.toggle("dark", state.dark);
  elements.themeButton.textContent = state.dark ? "☀️ Licht" : "🌙 Donker";
}

function render() {
  elements.quizTitle.value = state.title;
  elements.presentationTitle.textContent = state.title || "Quiz Scorebord";
  renderTheme();
  renderScoreboard();
  renderRanking();
  updateUndoButton();
}

function togglePresentation(forceOff = false) {
  const turnOn = forceOff ? false : !document.body.classList.contains("presentation-mode");
  document.body.classList.toggle("presentation-mode", turnOn);
  if (turnOn && document.documentElement.requestFullscreen) {
    document.documentElement.requestFullscreen().catch(() => {});
  }
  if (!turnOn && document.fullscreenElement && document.exitFullscreen) {
    document.exitFullscreen().catch(() => {});
  }
}

function downloadBackup() {
  const payload = {
    app: "Quiz Scorebord",
    exportedAt: new Date().toISOString(),
    data: state
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `quiz-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

async function restoreBackup(file) {
  try {
    const payload = JSON.parse(await file.text());
    const restored = normalizeState(payload.data || payload);
    if (!confirm("Deze back-up herstellen? De huidige quiz wordt vervangen.")) return;
    pushHistory();
    state = restored;
    previousLeaderId = getLeaderId(true);
    saveState();
    render();
    alert("De back-up is hersteld.");
  } catch {
    alert("Dit bestand is geen geldige Quiz Scorebord-back-up.");
  } finally {
    elements.restoreInput.value = "";
  }
}

elements.addTeamButton.addEventListener("click", addTeam);
elements.addRoundButton.addEventListener("click", addRound);
elements.roundName.addEventListener("keydown", event => { if (event.key === "Enter") addRound(); });
elements.quizTitle.addEventListener("input", event => {
  state.title = event.target.value;
  elements.presentationTitle.textContent = state.title || "Quiz Scorebord";
  saveState();
});
elements.undoButton.addEventListener("click", undo);
elements.themeButton.addEventListener("click", () => { state.dark = !state.dark; saveState(); renderTheme(); });
elements.presentationButton.addEventListener("click", () => togglePresentation(false));
elements.exitPresentationButton.addEventListener("click", () => togglePresentation(true));
elements.backupButton.addEventListener("click", downloadBackup);
elements.restoreButton.addEventListener("click", () => elements.restoreInput.click());
elements.restoreInput.addEventListener("change", event => { if (event.target.files?.[0]) restoreBackup(event.target.files[0]); });
elements.winnerButton.addEventListener("click", () => playSound(sounds.winner));
elements.resetButton.addEventListener("click", () => {
  if (!confirm("De volledige quiz resetten? Alle teams, rondes en scores worden gewist.")) return;
  pushHistory();
  state = freshState();
  previousLeaderId = "";
  saveState();
  render();
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape" && document.body.classList.contains("presentation-mode")) togglePresentation(true);
});

render();
