"use strict";

const STORAGE_KEY = "quizScorebordV1";
const DEFAULT_TEAMS = ["Team A", "Team B", "Team C", "Team D"];

const sounds = {
  score: new Audio("sounds/score.mp3"),
  fail: new Audio("sounds/fail.mp3"),
  leader: new Audio("sounds/leader.mp3"),
  winner: new Audio("sounds/winner.mp3")
};
Object.values(sounds).forEach(sound => { sound.preload = "auto"; });

let state = loadState();
let previousLeaderId = getLeaderId(false);

const elements = {
  quizTitle: document.getElementById("quizTitle"),
  roundName: document.getElementById("roundName"),
  addRoundButton: document.getElementById("addRoundButton"),
  addTeamButton: document.getElementById("addTeamButton"),
  themeButton: document.getElementById("themeButton"),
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
    title: "Quiz Scorebord",
    dark: false,
    teams: DEFAULT_TEAMS.map(name => ({ id: makeId("team"), name })),
    rounds: []
  };
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved || !Array.isArray(saved.teams) || !Array.isArray(saved.rounds)) return freshState();
    return {
      title: typeof saved.title === "string" ? saved.title : "Quiz Scorebord",
      dark: Boolean(saved.dark),
      teams: saved.teams.length ? saved.teams : freshState().teams,
      rounds: saved.rounds
    };
  } catch {
    return freshState();
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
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
  const scores = {};
  state.teams.forEach(team => { scores[team.id] = 0; });
  state.rounds.push({ id: makeId("round"), name, scores });
  elements.roundName.value = "";
  saveState();
  render();
}

function removeRound(roundId) {
  const round = state.rounds.find(item => item.id === roundId);
  if (!round || !confirm(`Ronde “${round.name}” verwijderen?`)) return;
  state.rounds = state.rounds.filter(item => item.id !== roundId);
  previousLeaderId = getLeaderId(true);
  saveState();
  render();
}

function setScore(roundId, teamId, value) {
  const round = state.rounds.find(item => item.id === roundId);
  if (!round) return;
  const oldScore = scoreFor(round, teamId);
  const newScore = Number.parseInt(value, 10) || 0;
  round.scores[teamId] = newScore;
  if (newScore > oldScore) playSound(sounds.score);
  if (newScore < oldScore) playSound(sounds.fail);
  saveState();
  renderScoreboard();
  renderRanking();
  checkLeaderChange();
}

function adjustScore(roundId, teamId, amount) {
  const round = state.rounds.find(item => item.id === roundId);
  if (!round) return;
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
    html += `<th><div class="round-title"><span>${escapeHtml(round.name)}</span><button type="button" class="icon-button" data-remove-round="${round.id}" aria-label="Ronde verwijderen">×</button></div></th>`;
  });
  html += "<th>Totaal</th></tr></thead><tbody>";

  state.teams.forEach(team => {
    html += `<tr><td class="sticky-team team-cell"><div class="team-controls"><input class="team-name-input" value="${escapeHtml(team.name)}" data-team-name="${team.id}" aria-label="Teamnaam"><button type="button" class="icon-button delete-team" data-remove-team="${team.id}" aria-label="Team verwijderen">🗑</button></div></td>`;
    state.rounds.forEach(round => {
      html += `<td class="score-cell"><input class="score-input" type="number" inputmode="numeric" value="${scoreFor(round, team.id)}" data-score-round="${round.id}" data-score-team="${team.id}" aria-label="Score ${escapeHtml(team.name)}"><div class="score-buttons"><button type="button" data-adjust-round="${round.id}" data-adjust-team="${team.id}" data-adjust-amount="1">+1</button><button type="button" data-adjust-round="${round.id}" data-adjust-team="${team.id}" data-adjust-amount="5">+5</button><button type="button" class="minus" data-adjust-round="${round.id}" data-adjust-team="${team.id}" data-adjust-amount="-1">−1</button></div></td>`;
    });
    html += `<td class="total-cell">${totalFor(team.id)}</td></tr>`;
  });

  elements.scoreboard.innerHTML = html + "</tbody></table>";

  elements.scoreboard.querySelectorAll("[data-team-name]").forEach(input => {
    input.addEventListener("input", event => updateTeamName(event.target.dataset.teamName, event.target.value));
  });
  elements.scoreboard.querySelectorAll("[data-remove-team]").forEach(button => {
    button.addEventListener("click", event => removeTeam(event.currentTarget.dataset.removeTeam));
  });
  elements.scoreboard.querySelectorAll("[data-remove-round]").forEach(button => {
    button.addEventListener("click", event => removeRound(event.currentTarget.dataset.removeRound));
  });
  elements.scoreboard.querySelectorAll("[data-score-round]").forEach(input => {
    input.addEventListener("change", event => setScore(event.target.dataset.scoreRound, event.target.dataset.scoreTeam, event.target.value));
  });
  elements.scoreboard.querySelectorAll("[data-adjust-round]").forEach(button => {
    button.addEventListener("click", event => adjustScore(event.currentTarget.dataset.adjustRound, event.currentTarget.dataset.adjustTeam, Number(event.currentTarget.dataset.adjustAmount)));
  });
}

function renderRanking() {
  const medals = ["🥇", "🥈", "🥉"];
  elements.ranking.innerHTML = rankedTeams().map((team, index) => `
    <li>
      <span class="medal">${medals[index] || `${index + 1}.`}</span>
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
  renderTheme();
  renderScoreboard();
  renderRanking();
}

elements.addTeamButton.addEventListener("click", addTeam);
elements.addRoundButton.addEventListener("click", addRound);
elements.roundName.addEventListener("keydown", event => { if (event.key === "Enter") addRound(); });
elements.quizTitle.addEventListener("input", event => { state.title = event.target.value; saveState(); });
elements.themeButton.addEventListener("click", () => { state.dark = !state.dark; saveState(); renderTheme(); });
elements.winnerButton.addEventListener("click", () => playSound(sounds.winner));
elements.resetButton.addEventListener("click", () => {
  if (!confirm("De volledige quiz resetten? Alle teams, rondes en scores worden gewist.")) return;
  state = freshState();
  previousLeaderId = "";
  saveState();
  render();
});

render();
