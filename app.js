
"use strict";

// QUIZ SCOREBORD V4
// Vaste donkere modus, dynamische teams en MP3-geluiden

const STORAGE_KEY = "quizScorebordV3";
const DEFAULT_TEAMS = ["Team A", "Team B", "Team C", "Team D"];
const MAX_HISTORY = 30;

// GELUIDEN

const sounds = {
    score: new Audio("sounds/score.mp3"),
    fail: new Audio("sounds/fail.mp3"),
    leader: new Audio("sounds/leader.mp3"),
    winner: new Audio("sounds/winner.mp3"),
    tetris: new Audio("sounds/tetris.mp3")
};

Object.values(sounds).forEach(sound => {
    sound.preload = "auto";
});

function stopAllSounds() {
    Object.values(sounds).forEach(sound => {
        sound.pause();

        try {
            sound.currentTime = 0;
        } catch (error) {
            console.log("Geluid kon niet worden gereset:", error);
        }
    });
}

function play(sound) {
    stopAllSounds();

    sound.play().catch(error => {
        console.log("Geluid kon niet starten:", error);
    });
}

// HTML-ELEMENTEN

const E = {
    quizTitle: document.getElementById("quizTitle"),
    presentationTitle: document.getElementById("presentationTitle"),
    roundName: document.getElementById("roundName"),
    addRoundButton: document.getElementById("addRoundButton"),
    addTeamButton: document.getElementById("addTeamButton"),
    undoButton: document.getElementById("undoButton"),
    presentationButton: document.getElementById("presentationButton"),
    exitPresentationButton: document.getElementById("exitPresentationButton"),
    backupButton: document.getElementById("backupButton"),
    restoreButton: document.getElementById("restoreButton"),
    restoreInput: document.getElementById("restoreInput"),
    winnerButton: document.getElementById("winnerButton"),
    tetrisButton: document.getElementById("tetrisButton"),
    stopSoundButton: document.getElementById("stopSoundButton"),
    resetButton: document.getElementById("resetButton"),
    scoreboard: document.getElementById("scoreboard"),
    ranking: document.getElementById("ranking")
};

// QUIZGEGEVENS

function id(prefix) {
    return prefix + "-" +
        Date.now().toString(36) + "-" +
        Math.random().toString(36).slice(2, 8);
}

function fresh() {
    return {
        version: 4,
        title: "Quiz Scorebord",
        teams: DEFAULT_TEAMS.map(name => ({
            id: id("team"),
            name
        })),
        rounds: []
    };
}

function normalize(data) {
    if (
        !data ||
        !Array.isArray(data.teams) ||
        !Array.isArray(data.rounds)
    ) {
        throw new Error("Ongeldige quizgegevens");
    }

    const teams = data.teams.map(team => ({
        id: String(team.id || id("team")),
        name: String(team.name ?? "Team")
    }));

    if (!teams.length) {
        throw new Error("Er moet minstens één team zijn.");
    }

    const rounds = data.rounds.map(round => {
        const scores = {};

        teams.forEach(team => {
            scores[team.id] =
                Number(round.scores?.[team.id]) || 0;
        });

        return {
            id: String(round.id || id("round")),
            name: String(round.name || "Ronde"),
            locked: Boolean(round.locked),
            scores
        };
    });

    return {
        version: 4,
        title: typeof data.title === "string"
            ? data.title
            : "Quiz Scorebord",
        teams,
        rounds
    };
}

function load() {
    try {
        const saved = JSON.parse(
            localStorage.getItem(STORAGE_KEY)
        );

        return saved ? normalize(saved) : fresh();
    } catch (error) {
        console.log("Quizgegevens konden niet laden:", error);
        return fresh();
    }
}

let state = load();
let history = [];
let previousLeaderId = "";

// OPSLAAN EN ONGEDAAN MAKEN

function save() {
    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(state)
    );
}

function snapshot() {
    history.push(JSON.stringify(state));

    if (history.length > MAX_HISTORY) {
        history.shift();
    }

    if (E.undoButton) {
        E.undoButton.disabled = history.length === 0;
    }
}

function undo() {
    if (!history.length) return;

    state = normalize(JSON.parse(history.pop()));
    previousLeaderId = leaderId(true);

    save();
    render();
}

// VEILIGE HTML

function esc(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

// SCORE EN KLASSEMENT

function score(round, teamId) {
    return Number(round.scores[teamId]) || 0;
}

function total(teamId) {
    return state.rounds.reduce(
        (sum, round) => sum + score(round, teamId),
        0
    );
}

function ranked() {
    return state.teams
        .map((team, index) => ({
            ...team,
            score: total(team.id),
            index
        }))
        .sort((a, b) =>
            b.score - a.score || a.index - b.index
        );
}

function placed() {
    let lastScore = null;
    let place = 0;

    return ranked().map((team, index) => {
        if (lastScore !== team.score) {
            place = index + 1;
        }

        lastScore = team.score;

        return { ...team, place };
    });
}

function leaderId(requirePoints = true) {
    const ranking = ranked();

    if (!ranking.length) return "";

    if (
        requirePoints &&
        ranking.every(team => team.score === 0)
    ) {
        return "";
    }

    // Bij een gedeelde eerste plaats geen unieke leider.
    if (
        requirePoints &&
        ranking.length > 1 &&
        ranking[0].score === ranking[1].score
    ) {
        return "";
    }

    return ranking[0].id;
}

function leaderSound() {
    const currentLeader = leaderId(true);

    if (
        currentLeader &&
        previousLeaderId &&
        currentLeader !== previousLeaderId
    ) {
        play(sounds.leader);
    }

    previousLeaderId = currentLeader;
}

// TEAMS

function addTeam() {
    snapshot();

    const team = {
        id: id("team"),
        name: "Team " + (state.teams.length + 1)
    };

    state.teams.push(team);

    state.rounds.forEach(round => {
        round.scores[team.id] = 0;
    });

    save();
    render();
}

function removeTeam(teamId) {
    if (state.teams.length <= 1) {
        alert("Er moet minstens één team overblijven.");
        return;
    }

    const team = state.teams.find(t => t.id === teamId);

    if (!team) return;

    if (!confirm('Team "' + team.name + '" verwijderen?')) {
        return;
    }

    snapshot();

    state.teams = state.teams.filter(t => t.id !== teamId);

    state.rounds.forEach(round => {
        delete round.scores[teamId];
    });

    previousLeaderId = leaderId(true);

    save();
    render();
}

function renameTeam(teamId, value) {
    const team = state.teams.find(t => t.id === teamId);

    if (!team) return;

    team.name = value;

    save();
    renderRanking();
}

// RONDES

function addRound() {
    const name = E.roundName.value.trim();

    if (!name) {
        E.roundName.focus();
        return;
    }

    snapshot();

    const scores = {};

    state.teams.forEach(team => {
        scores[team.id] = 0;
    });

    state.rounds.push({
        id: id("round"),
        name,
        locked: false,
        scores
    });

    E.roundName.value = "";

    save();
    render();
}

function removeRound(roundId) {
    const round = state.rounds.find(r => r.id === roundId);

    if (!round) return;

    if (!confirm('Ronde "' + round.name + '" verwijderen?')) {
        return;
    }

    snapshot();

    state.rounds = state.rounds.filter(
        r => r.id !== roundId
    );

    previousLeaderId = leaderId(true);

    save();
    render();
}

function lockRound(roundId) {
    const round = state.rounds.find(r => r.id === roundId);

    if (!round) return;

    snapshot();

    round.locked = !round.locked;

    save();
    renderBoard();
}

// PUNTEN

function setScore(roundId, teamId, value) {
    const round = state.rounds.find(r => r.id === roundId);

    if (!round || round.locked) return;

    const oldScore = score(round, teamId);
    const newScore = parseInt(value, 10) || 0;

    if (newScore === oldScore) return;

    snapshot();

    round.scores[teamId] = newScore;

    play(newScore > oldScore ? sounds.score : sounds.fail);

    save();
    renderBoard();
    renderRanking();
    leaderSound();
}

function adjust(roundId, teamId, amount) {
    const round = state.rounds.find(r => r.id === roundId);

    if (!round || round.locked) return;

    snapshot();

    round.scores[teamId] = score(round, teamId) + amount;

    play(amount > 0 ? sounds.score : sounds.fail);

    save();
    renderBoard();
    renderRanking();
    leaderSound();
}

// SCOREBORD WEERGEVEN

function renderBoard() {
    if (!state.rounds.length) {
        E.scoreboard.innerHTML = `
            <div class="empty-state">
                <strong>Nog geen rondes toegevoegd.</strong>
                <span>Voeg hierboven je eerste ronde toe.</span>
            </div>
        `;
        return;
    }

    let html = `
        <table>
            <thead>
                <tr>
                    <th class="sticky-team">Team</th>
    `;

    state.rounds.forEach(round => {
        html += `
            <th class="${round.locked ? "locked-column" : ""}">
                <div class="round-title">
                    <span>${esc(round.name)}</span>

                    <div class="round-actions">
                        <button
                            type="button"
                            class="icon-button"
                            data-lock="${round.id}"
                            title="${round.locked
                                ? "Ontgrendelen"
                                : "Vergrendelen"}"
                        >
                            ${round.locked ? "🔒" : "🔓"}
                        </button>

                        <button
                            type="button"
                            class="icon-button"
                            data-delround="${round.id}"
                            title="Ronde verwijderen"
                        >×</button>
                    </div>
                </div>
            </th>
        `;
    });

    html += `
                    <th>Totaal</th>
                </tr>
            </thead>
            <tbody>
    `;

    state.teams.forEach(team => {
        html += `
            <tr>
                <td class="sticky-team team-cell">
                    <div class="team-controls">
                        <input
                            class="team-name-input"
                            value="${esc(team.name)}"
                            data-name="${team.id}"
                            aria-label="Teamnaam"
                        >

                        <button
                            type="button"
                            class="icon-button delete-team"
                            data-delteam="${team.id}"
                            title="Team verwijderen"
                        >🗑</button>
                    </div>
                </td>
        `;

        state.rounds.forEach(round => {
            const disabled = round.locked ? "disabled" : "";

            html += `
                <td class="score-cell ${
                    round.locked ? "locked-column" : ""
                }">
                    <input
                        class="score-input"
                        type="number"
                        inputmode="numeric"
                        value="${score(round, team.id)}"
                        data-score="${round.id}"
                        data-team="${team.id}"
                        ${disabled}
                    >

                    <div class="score-buttons">
                        <button
                            type="button"
                            data-adj="${round.id}"
                            data-team="${team.id}"
                            data-n="1"
                            ${disabled}
                        >+1</button>

                        <button
                            type="button"
                            data-adj="${round.id}"
                            data-team="${team.id}"
                            data-n="5"
                            ${disabled}
                        >+5</button>

                        <button
                            type="button"
                            class="minus"
                            data-adj="${round.id}"
                            data-team="${team.id}"
                            data-n="-1"
                            ${disabled}
                        >−1</button>
                    </div>
                </td>
            `;
        });

        html += `
                <td class="total-cell">
                    ${total(team.id)}
                </td>
            </tr>
        `;
    });

    html += "</tbody></table>";

    E.scoreboard.innerHTML = html;

    // Teamnamen
    E.scoreboard.querySelectorAll("[data-name]")
        .forEach(input => {
            input.addEventListener("input", event => {
                renameTeam(
                    event.target.dataset.name,
                    event.target.value
                );
            });
        });

    // Team verwijderen
    E.scoreboard.querySelectorAll("[data-delteam]")
        .forEach(button => {
            button.addEventListener("click", event => {
                removeTeam(
                    event.currentTarget.dataset.delteam
                );
            });
        });

    // Ronde verwijderen
    E.scoreboard.querySelectorAll("[data-delround]")
        .forEach(button => {
            button.addEventListener("click", event => {
                removeRound(
                    event.currentTarget.dataset.delround
                );
            });
        });

    // Ronde vergrendelen
    E.scoreboard.querySelectorAll("[data-lock]")
        .forEach(button => {
            button.addEventListener("click", event => {
                lockRound(
                    event.currentTarget.dataset.lock
                );
            });
        });

    // Score rechtstreeks invullen
    E.scoreboard.querySelectorAll("[data-score]")
        .forEach(input => {
            input.addEventListener("change", event => {
                setScore(
                    event.target.dataset.score,
                    event.target.dataset.team,
                    event.target.value
                );
            });
        });

    // Scoreknoppen
    E.scoreboard.querySelectorAll("[data-adj]")
        .forEach(button => {
            button.addEventListener("click", event => {
                adjust(
                    event.currentTarget.dataset.adj,
                    event.currentTarget.dataset.team,
                    Number(event.currentTarget.dataset.n)
                );
            });
        });
}

// KLASSEMENT

function renderRanking() {
    const medals = {
        1: "🥇",
        2: "🥈",
        3: "🥉"
    };

    E.ranking.innerHTML = placed().map(team => {
        const medal = medals[team.place] || team.place + ".";

        return `
            <li class="place-${team.place}">
                <span class="medal">${medal}</span>

                <span class="rank-name">
                    ${esc(team.name || "Naamloos team")}
                </span>

                <strong>${team.score} punten</strong>
            </li>
        `;
    }).join("");
}

function render() {
    E.quizTitle.value = state.title;

    E.presentationTitle.textContent =
        state.title || "Quiz Scorebord";

    renderBoard();
    renderRanking();

    E.undoButton.disabled = history.length === 0;
}

// PRESENTATIEMODUS

function presentation(forceOff = false) {
    const turnOn = forceOff
        ? false
        : !document.body.classList.contains(
            "presentation-mode"
        );

    document.body.classList.toggle(
        "presentation-mode",
        turnOn
    );

    if (
        turnOn &&
        document.documentElement.requestFullscreen
    ) {
        const result =
            document.documentElement.requestFullscreen();

        if (result?.catch) {
            result.catch(() => {});
        }
    }

    if (
        !turnOn &&
        document.fullscreenElement &&
        document.exitFullscreen
    ) {
        const result = document.exitFullscreen();

        if (result?.catch) {
            result.catch(() => {});
        }
    }
}

// BACK-UP

function backup() {
    const payload = {
        app: "Quiz Scorebord",
        exportedAt: new Date().toISOString(),
        data: state
    };

    const blob = new Blob(
        [JSON.stringify(payload, null, 2)],
        { type: "application/json" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download =
        "quiz-backup-" +
        new Date().toISOString().slice(0, 10) +
        ".json";

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function restore(file) {
    try {
        const payload = JSON.parse(await file.text());
        const restored = normalize(payload.data || payload);

        if (!confirm(
            "Deze back-up herstellen? De huidige quiz wordt vervangen."
        )) {
            return;
        }

        snapshot();

        state = restored;
        previousLeaderId = leaderId(true);

        save();
        render();

        alert("Back-up succesvol hersteld.");
    } catch (error) {
        alert("Ongeldig back-upbestand.");
    } finally {
        E.restoreInput.value = "";
    }
}

// KNOPPEN KOPPELEN

E.addTeamButton.addEventListener("click", addTeam);
E.addRoundButton.addEventListener("click", addRound);

E.roundName.addEventListener("keydown", event => {
    if (event.key === "Enter") {
        addRound();
    }
});

E.quizTitle.addEventListener("input", event => {
    state.title = event.target.value;

    E.presentationTitle.textContent =
        state.title || "Quiz Scorebord";

    save();
});

E.undoButton.addEventListener("click", undo);

E.presentationButton.addEventListener(
    "click",
    () => presentation(false)
);

E.exitPresentationButton.addEventListener(
    "click",
    () => presentation(true)
);

E.backupButton.addEventListener("click", backup);

E.restoreButton.addEventListener("click", () => {
    E.restoreInput.click();
});

E.restoreInput.addEventListener("change", event => {
    if (event.target.files?.[0]) {
        restore(event.target.files[0]);
    }
});

// Winnaarsgeluid
if (E.winnerButton) {
    E.winnerButton.addEventListener("click", () => {
        play(sounds.winner);
    });
}

// Tetris starten
if (E.tetrisButton) {
    E.tetrisButton.addEventListener("click", () => {
        play(sounds.tetris);
    });
}

// Alle geluiden stoppen
if (E.stopSoundButton) {
    E.stopSoundButton.addEventListener(
        "click",
        stopAllSounds
    );
}

// Quiz resetten
E.resetButton.addEventListener("click", () => {
    if (!confirm("De volledige quiz resetten?")) {
        return;
    }

    snapshot();

    state = fresh();
    previousLeaderId = "";

    stopAllSounds();

    save();
    render();
});

// Escape sluit presentatiemodus
document.addEventListener("keydown", event => {
    if (
        event.key === "Escape" &&
        document.body.classList.contains(
            "presentation-mode"
        )
    ) {
        presentation(true);
    }
});

// APP STARTEN

previousLeaderId = leaderId(true);

render();


