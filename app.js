
"use strict";

// ==========================================
// QUIZ SCOREBORD V4 - HERSTELVERSIE
// ==========================================

const STORAGE_KEY = "quizScorebordV3";
const MAX_HISTORY = 40;
const DEFAULT_TEAMS = [
    "Team A",
    "Team B",
    "Team C",
    "Team D"
];

const $ = id => document.getElementById(id);

// ==========================================
// HULPFUNCTIES
// ==========================================

function createId(prefix) {
    return prefix + "-" +
        Date.now().toString(36) + "-" +
        Math.random().toString(36).slice(2, 9);
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

function fresh() {
    return {
        version: 4,
        title: "Quiz Scorebord",
        teams: DEFAULT_TEAMS.map(name => ({
            id: createId("team"),
            name
        })),
        rounds: []
    };
}

function normalize(data) {
    if (
        !data ||
        !Array.isArray(data.teams) ||
        !data.teams.length ||
        !Array.isArray(data.rounds)
    ) {
        throw new Error("Ongeldige quizgegevens.");
    }

    const teams = data.teams.map(team => ({
        id: String(team.id || createId("team")),
        name: String(team.name ?? "Team")
    }));

    const rounds = data.rounds.map(round => {
        const scores = {};

        teams.forEach(team => {
            const value = Number(round.scores?.[team.id]);
            scores[team.id] = Number.isFinite(value)
                ? value
                : 0;
        });

        return {
            id: String(round.id || createId("round")),
            name: String(round.name || "Ronde"),
            locked: Boolean(round.locked),
            scores
        };
    });

    return {
        version: 4,
        title: String(data.title ?? "Quiz Scorebord"),
        teams,
        rounds
    };
}

function load() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        return saved ? normalize(JSON.parse(saved)) : fresh();
    } catch (error) {
        console.error("Laden mislukt:", error);
        return fresh();
    }
}

let state = load();
let history = [];

// ==========================================
// GELUIDEN
// ==========================================

const sounds = {
    score: new Audio("sounds/score.mp3"),
    fail: new Audio("sounds/fail.mp3"),
    leader: new Audio("sounds/leader.mp3"),
    winner: new Audio("sounds/winner.mp3"),
    tetris: new Audio("sounds/tetris.mp3")
};

Object.values(sounds).forEach(audio => {
    audio.preload = "auto";
});

let leaderTimer = null;
let pendingAudio = null;
let pendingHandler = null;
let audioGeneration = 0;

function clearPendingLeader() {
    if (leaderTimer !== null) {
        clearTimeout(leaderTimer);
        leaderTimer = null;
    }

    if (pendingAudio && pendingHandler) {
        pendingAudio.removeEventListener(
            "ended",
            pendingHandler
        );
    }

    pendingAudio = null;
    pendingHandler = null;
}

function stopAllSounds() {
    audioGeneration++;
    clearPendingLeader();

    Object.values(sounds).forEach(audio => {
        audio.pause();

        try {
            audio.currentTime = 0;
        } catch (error) {
            console.warn("Geluid resetten mislukt:", error);
        }
    });
}

function playSound(name) {
    stopAllSounds();

    const audio = sounds[name];
    if (!audio) return audioGeneration;

    audio.play().catch(error => {
        console.warn("Geluid kon niet starten:", name, error);
    });

    return audioGeneration;
}

function playScoreAndLeader(name, leaderChanged) {
    const generation = playSound(name);

    if (!leaderChanged) return;

    const audio = sounds[name];
    let finished = false;

    function finish() {
        if (finished) return;
        finished = true;

        clearPendingLeader();

        if (generation === audioGeneration) {
            playSound("leader");
        }
    }

    pendingAudio = audio;
    pendingHandler = finish;

    audio.addEventListener("ended", finish, { once: true });

    // Fallback voor een scoregeluid dat niet eindigt.
    leaderTimer = setTimeout(finish, 3500);
}

// ==========================================
// OPSLAG EN ONGEDAAN MAKEN
// ==========================================

function save() {
    try {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(state)
        );
    } catch (error) {
        console.error("Opslaan mislukt:", error);
    }
}

function updateUndoButton() {
    $("undoButton").disabled = history.length === 0;
}

function snapshot() {
    history.push(JSON.stringify(state));

    if (history.length > MAX_HISTORY) {
        history.shift();
    }

    updateUndoButton();
}

function mutate(action) {
    snapshot();
    action();
    save();
    render();
}

function undo() {
    if (!history.length) return;

    stopAllSounds();

    state = normalize(JSON.parse(history.pop()));
    previousLeaderId = leaderId();

    save();
    render();
}

// ==========================================
// SCORE EN KLASSEMENT
// ==========================================

function total(teamId) {
    return state.rounds.reduce(
        (sum, round) =>
            sum + (Number(round.scores[teamId]) || 0),
        0
    );
}

function ranked() {
    return state.teams
        .map((team, index) => ({
            ...team,
            points: total(team.id),
            index
        }))
        .sort((a, b) =>
            b.points - a.points || a.index - b.index
        );
}

function leaderId() {
    const ranking = ranked();

    if (!ranking.length || ranking[0].points === 0) {
        return "";
    }

    if (
        ranking.length > 1 &&
        ranking[0].points === ranking[1].points
    ) {
        return "";
    }

    return ranking[0].id;
}

let previousLeaderId = leaderId();

function changeScore(roundId, teamId, value) {
    const round = state.rounds.find(
        item => item.id === roundId
    );

    if (
        !round ||
        round.locked ||
        !state.teams.some(team => team.id === teamId)
    ) {
        return;
    }

    if (String(value).trim() === "") {
        renderBoard();
        return;
    }

    const newScore = Number(value);

    if (
        !Number.isFinite(newScore) ||
        !Number.isInteger(newScore)
    ) {
        renderBoard();
        return;
    }

    const oldScore = Number(round.scores[teamId]) || 0;

    if (newScore === oldScore) return;

    snapshot();

    round.scores[teamId] = newScore;

    const currentLeaderId = leaderId();

    const leaderChanged = Boolean(
        currentLeaderId &&
        previousLeaderId &&
        currentLeaderId !== previousLeaderId
    );

    previousLeaderId = currentLeaderId;

    save();
    renderBoard();
    renderRanking();

    playScoreAndLeader(
        newScore > oldScore ? "score" : "fail",
        leaderChanged
    );
}

// ==========================================
// TEAMS
// ==========================================

function addTeam() {
    mutate(() => {
        const team = {
            id: createId("team"),
            name: "Team " + (state.teams.length + 1)
        };

        state.teams.push(team);

        state.rounds.forEach(round => {
            round.scores[team.id] = 0;
        });

        previousLeaderId = leaderId();
    });
}

function removeTeam(teamId) {
    if (state.teams.length <= 1) {
        alert("Er moet minstens één team overblijven.");
        return;
    }

    const team = state.teams.find(
        item => item.id === teamId
    );

    if (!team) return;

    if (!confirm(`Team "${team.name}" verwijderen?`)) {
        return;
    }

    mutate(() => {
        state.teams = state.teams.filter(
            item => item.id !== teamId
        );

        state.rounds.forEach(round => {
            delete round.scores[teamId];
        });

        previousLeaderId = leaderId();
    });
}

// ==========================================
// RONDES
// ==========================================

function addRound() {
    const name = $("roundName").value.trim();

    if (!name) {
        $("roundName").focus();
        return;
    }

    mutate(() => {
        const scores = {};

        state.teams.forEach(team => {
            scores[team.id] = 0;
        });

        state.rounds.push({
            id: createId("round"),
            name,
            locked: false,
            scores
        });
    });

    $("roundName").value = "";
}

function removeRound(roundId) {
    const round = state.rounds.find(
        item => item.id === roundId
    );

    if (!round) return;

    if (!confirm(`Ronde "${round.name}" verwijderen?`)) {
        return;
    }

    mutate(() => {
        state.rounds = state.rounds.filter(
            item => item.id !== roundId
        );

        previousLeaderId = leaderId();
    });
}

function toggleRoundLock(roundId) {
    const round = state.rounds.find(
        item => item.id === roundId
    );

    if (!round) return;

    mutate(() => {
        round.locked = !round.locked;
    });
}

// ==========================================
// SCOREBORD
// ==========================================

function renderBoard() {
    const host = $("scoreboard");

    if (!state.rounds.length) {
        host.innerHTML = `
            <div class="empty-state">
                <strong>Nog geen rondes toegevoegd.</strong>
                <p>Voeg hierboven je eerste ronde toe.</p>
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
            <th>
                <div class="round-title round-head">
                    <span>${escapeHTML(round.name)}</span>

                    <div class="round-actions">
                        <button
                            type="button"
                            class="icon-button small"
                            data-lock="${round.id}"
                            title="Ronde vergrendelen of ontgrendelen"
                        >${round.locked ? "🔒" : "🔓"}</button>

                        <button
                            type="button"
                            class="icon-button small"
                            data-remove-round="${round.id}"
                            title="Ronde verwijderen"
                        >×</button>
                    </div>
                </div>
            </th>
        `;
    });

    html += "<th>Totaal</th></tr></thead><tbody>";

    state.teams.forEach(team => {
        html += `
            <tr>
                <td class="sticky-team team-cell">
                    <div class="team-controls team-control">
                        <input
                            class="team-name-input"
                            data-name="${team.id}"
                            aria-label="Teamnaam"
                            value="${escapeHTML(team.name)}"
                        >

                        <button
                            type="button"
                            class="icon-button delete-team small"
                            data-remove-team="${team.id}"
                            title="Team verwijderen"
                        >🗑</button>
                    </div>
                </td>
        `;

        state.rounds.forEach(round => {
            const disabled = round.locked ? "disabled" : "";

            html += `
                <td class="score-cell ${
                    round.locked ? "locked-column locked" : ""
                }">
                    <input
                        class="score-input"
                        type="number"
                        step="1"
                        inputmode="numeric"
                        data-score="${round.id}"
                        data-team="${team.id}"
                        value="${round.scores[team.id]}"
                        ${disabled}
                    >

                    <div class="score-buttons score-actions">
                        <button
                            type="button"
                            data-adjust="${round.id}"
                            data-team="${team.id}"
                            data-amount="1"
                            ${disabled}
                        >+1</button>

                        <button
                            type="button"
                            data-adjust="${round.id}"
                            data-team="${team.id}"
                            data-amount="5"
                            ${disabled}
                        >+5</button>

                        <button
                            type="button"
                            class="minus"
                            data-adjust="${round.id}"
                            data-team="${team.id}"
                            data-amount="-1"
                            ${disabled}
                        >−1</button>
                    </div>
                </td>
            `;
        });

        html += `
                <td class="total-cell total">
                    ${total(team.id)}
                </td>
            </tr>
        `;
    });

    host.innerHTML = html + "</tbody></table>";

    // Teamnamen wijzigen

    host.querySelectorAll("[data-name]").forEach(input => {
        let originalName = input.value;

        input.addEventListener("focus", () => {
            originalName = input.value;
        });

        input.addEventListener("input", () => {
            const team = state.teams.find(
                item => item.id === input.dataset.name
            );

            if (!team) return;

            team.name = input.value;
            save();
            renderRanking();
        });

        input.addEventListener("change", () => {
            if (input.value === originalName) return;

            const oldState = JSON.parse(
                JSON.stringify(state)
            );

            const oldTeam = oldState.teams.find(
                item => item.id === input.dataset.name
            );

            if (oldTeam) {
                oldTeam.name = originalName;

                history.push(JSON.stringify(oldState));

                if (history.length > MAX_HISTORY) {
                    history.shift();
                }

                updateUndoButton();
            }

            originalName = input.value;
        });
    });

    // Scores rechtstreeks invullen

    host.querySelectorAll("[data-score]").forEach(input => {
        input.addEventListener("change", () => {
            changeScore(
                input.dataset.score,
                input.dataset.team,
                input.value
            );
        });
    });

    // Scoreknoppen

    host.querySelectorAll("[data-adjust]").forEach(button => {
        button.addEventListener("click", () => {
            const round = state.rounds.find(
                item => item.id === button.dataset.adjust
            );

            if (!round) return;

            const teamId = button.dataset.team;
            const current = Number(round.scores[teamId]) || 0;
            const amount = Number(button.dataset.amount);

            changeScore(
                round.id,
                teamId,
                current + amount
            );
        });
    });

    // Ronde vergrendelen

    host.querySelectorAll("[data-lock]").forEach(button => {
        button.addEventListener("click", () => {
            toggleRoundLock(button.dataset.lock);
        });
    });

    // Team verwijderen

    host.querySelectorAll("[data-remove-team]").forEach(button => {
        button.addEventListener("click", () => {
            removeTeam(button.dataset.removeTeam);
        });
    });

    // Ronde verwijderen

    host.querySelectorAll("[data-remove-round]").forEach(button => {
        button.addEventListener("click", () => {
            removeRound(button.dataset.removeRound);
        });
    });
}

// ==========================================
// KLASSEMENT
// ==========================================

function renderRanking() {
    let previousScore = null;
    let place = 0;

    $("ranking").innerHTML = ranked().map((team, index) => {
        if (team.points !== previousScore) {
            place = index + 1;
        }

        previousScore = team.points;

        const medals = {
            1: "🥇",
            2: "🥈",
            3: "🥉"
        };

        const medal = medals[place] || place + ".";

        return `
            <li class="place-${place}">
                <span class="medal">${medal}</span>
                <span class="rank-name name">
                    ${escapeHTML(team.name)}
                </span>
                <strong>${team.points} punten</strong>
            </li>
        `;
    }).join("");
}

// ==========================================
// ALGEMENE WEERGAVE
// ==========================================

function render() {
    $("quizTitle").value = state.title;

    $("presentationTitle").textContent =
        state.title || "Quiz Scorebord";

    updateUndoButton();
    renderBoard();
    renderRanking();
}

// ==========================================
// PRESENTATIEMODUS
// ==========================================

function presentation(turnOn) {
    document.body.classList.toggle(
        "presentation-mode",
        turnOn
    );

    if (turnOn) {
        if (document.documentElement.requestFullscreen) {
            const result =
                document.documentElement.requestFullscreen();

            result?.catch?.(() => {});
        }
    } else if (document.fullscreenElement) {
        if (document.exitFullscreen) {
            const result = document.exitFullscreen();

            result?.catch?.(() => {});
        }
    }
}

// ==========================================
// BACK-UP MAKEN
// ==========================================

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

// ==========================================
// BACK-UP HERSTELLEN
// ==========================================

async function restore(file) {
    try {
        const payload = JSON.parse(await file.text());
        const restored = normalize(
            payload.data || payload
        );

        if (!confirm(
            "De huidige quiz vervangen door deze back-up?"
        )) {
            return;
        }

        snapshot();
        stopAllSounds();

        state = restored;
        previousLeaderId = leaderId();

        save();
        render();

        alert("Back-up succesvol hersteld.");
    } catch (error) {
        console.error(error);
        alert("Ongeldig back-upbestand.");
    } finally {
        $("restoreInput").value = "";
    }
}

// ==========================================
// KNOPPEN KOPPELEN
// ==========================================

$("addTeamButton").addEventListener("click", addTeam);
$("addRoundButton").addEventListener("click", addRound);

$("roundName").addEventListener("keydown", event => {
    if (event.key === "Enter") {
        addRound();
    }
});

$("quizTitle").addEventListener("input", event => {
    state.title = event.target.value;

    $("presentationTitle").textContent =
        state.title || "Quiz Scorebord";

    save();
});

$("undoButton").addEventListener("click", undo);

$("presentationButton").addEventListener(
    "click",
    () => presentation(true)
);

$("exitPresentationButton").addEventListener(
    "click",
    () => presentation(false)
);

$("winnerButton").addEventListener(
    "click",
    () => playSound("winner")
);

$("tetrisButton").addEventListener(
    "click",
    () => playSound("tetris")
);

$("stopSoundButton").addEventListener(
    "click",
    stopAllSounds
);

$("backupButton").addEventListener("click", backup);

$("restoreButton").addEventListener("click", () => {
    $("restoreInput").click();
});

$("restoreInput").addEventListener("change", event => {
    const file = event.target.files?.[0];

    if (file) {
        restore(file);
    }
});

$("resetButton").addEventListener("click", () => {
    if (!confirm("De volledige quiz resetten?")) {
        return;
    }

    snapshot();
    stopAllSounds();

    state = fresh();
    previousLeaderId = "";

    save();
    render();
});

document.addEventListener("keydown", event => {
    if (
        event.key === "Escape" &&
        document.body.classList.contains("presentation-mode")
    ) {
        presentation(false);
    }
});

// ==========================================
// APP STARTEN
// ==========================================

render();
