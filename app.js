"use strict";

// ==========================================
// STANDAARDINSTELLINGEN
// ==========================================

const DEFAULT_TEAMS = [
    {
        id: createId(),
        name: "Team A"
    },
    {
        id: createId(),
        name: "Team B"
    },
    {
        id: createId(),
        name: "Team C"
    },
    {
        id: createId(),
        name: "Team D"
    }
];

// ==========================================
// GELUIDEN
// ==========================================

const scoreSound =
    new Audio("sounds/score.mp3");

const failSound =
    new Audio("sounds/fail.mp3");

const leaderSound =
    new Audio("sounds/leader.mp3");

const winnerSound =
    new Audio("sounds/winner.mp3");

const allSounds = [
    scoreSound,
    failSound,
    leaderSound,
    winnerSound
];

allSounds.forEach(sound => {

    sound.preload = "auto";

});

// ==========================================
// APPGEGEVENS
// ==========================================

let teams = [];
let rounds = [];
let previousLeaderId = "";
let quizTitle = "";

// ==========================================
// UNIEKE ID MAKEN
// ==========================================

function createId() {

    return (
        Date.now().toString(36) +
        Math.random()
            .toString(36)
            .slice(2, 9)
    );
}

// ==========================================
// OPGESLAGEN GEGEVENS LADEN
// ==========================================

function loadData() {

    try {

        const storedTeams =
            JSON.parse(
                localStorage.getItem(
                    "quizTeams"
                ) || "null"
            );

        if (
            Array.isArray(storedTeams) &&
            storedTeams.length > 0
        ) {

            teams =
                storedTeams.map(team => ({

                    id:
                        team.id ||
                        createId(),

                    name:
                        team.name ||
                        "Team"

                }));

        } else {

            teams =
                DEFAULT_TEAMS.map(team => ({

                    id: team.id,
                    name: team.name

                }));
        }

    } catch (error) {

        teams =
            DEFAULT_TEAMS.map(team => ({

                id: team.id,
                name: team.name

            }));
    }

    try {

        const storedRounds =
            JSON.parse(
                localStorage.getItem(
                    "quizRounds"
                ) || "[]"
            );

        if (Array.isArray(storedRounds)) {

            rounds =
                storedRounds.map(round => ({

                    id:
                        round.id ||
                        createId(),

                    name:
                        round.name ||
                        "Ronde",

                    scores:
                        normalizeScores(
                            round.scores
                        )

                }));

        }

    } catch (error) {

        rounds = [];
    }

    quizTitle =
        localStorage.getItem(
            "quizTitle"
        ) || "";
}

// ==========================================
// OUDE EN NIEUWE SCORES NORMALISEREN
// ==========================================

function normalizeScores(scores) {

    const normalized = {};

    /*
        Nieuwe opslag gebruikt team-ID's.
    */

    if (
        scores &&
        !Array.isArray(scores) &&
        typeof scores === "object"
    ) {

        teams.forEach(team => {

            normalized[team.id] =
                Number(
                    scores[team.id]
                ) || 0;

        });

        return normalized;
    }

    /*
        Ondersteuning voor oudere rondes,
        waarin scores als array opgeslagen waren.
    */

    if (Array.isArray(scores)) {

        teams.forEach(
            (team, index) => {

                normalized[team.id] =
                    Number(
                        scores[index]
                    ) || 0;

            }
        );

        return normalized;
    }

    teams.forEach(team => {

        normalized[team.id] = 0;

    });

    return normalized;
}

// ==========================================
// GEGEVENS OPSLAAN
// ==========================================

function saveData() {

    localStorage.setItem(
        "quizTeams",
        JSON.stringify(teams)
    );

    localStorage.setItem(
        "quizRounds",
        JSON.stringify(rounds)
    );

    localStorage.setItem(
        "quizTitle",
        quizTitle
    );
}

// ==========================================
// GELUID AFSPELEN
// ==========================================

function playSound(sound) {

    sound.pause();

    sound.currentTime = 0;

    sound
        .play()
        .catch(error => {

            console.log(
                "Geluid kon niet worden afgespeeld:",
                error
            );

        });
}

// ==========================================
// TEAM TOEVOEGEN
// ==========================================

function addTeam() {

    const nextNumber =
        teams.length + 1;

    const newTeam = {

        id: createId(),

        name:
            "Team " +
            nextNumber

    };

    teams.push(
        newTeam
    );

    rounds.forEach(round => {

        round.scores[
            newTeam.id
        ] = 0;

    });

    saveData();

    renderEverything();
}

// ==========================================
// TEAM VERWIJDEREN
// ==========================================

function removeTeam(teamId) {

    if (teams.length <= 1) {

        alert(
            "Er moet minstens één team overblijven."
        );

        return;
    }

    const team =
        teams.find(
            item =>
                item.id === teamId
        );

    if (!team) {
        return;
    }

    const confirmed =
        confirm(
            'Wil je "' +
            team.name +
            '" verwijderen?'
        );

    if (!confirmed) {
        return;
    }

    teams =
        teams.filter(
            item =>
                item.id !== teamId
        );

    rounds.forEach(round => {

        delete round.scores[
            teamId
        ];

    });

    if (
        previousLeaderId ===
        teamId
    ) {

        previousLeaderId = "";
    }

    saveData();

    renderEverything();
}

// ==========================================
// TEAMNAAM WIJZIGEN
// ==========================================

function updateTeamName(
    teamId,
    value
) {

    const team =
        teams.find(
            item =>
                item.id === teamId
        );

    if (!team) {
        return;
    }

    team.name =
        value.trim() ||
        "Team";

    saveData();

    renderScoreboard();

    renderRanking(false);
}

// ==========================================
// TEAMVELDEN TONEN
// ==========================================

function renderTeams() {

    const container =
        document.getElementById(
            "teamsContainer"
        );

    if (!container) {
        return;
    }

    let html = "";

    teams.forEach(
        (team, index) => {

            html += `
                <div class="team-editor">

                    <label
                        for="team-${team.id}"
                    >
                        Team ${index + 1}
                    </label>

                    <div class="team-editor-row">

                        <input
                            id="team-${team.id}"
                            type="text"
                            value="${escapeHtml(team.name)}"
                            data-team-name="${team.id}"
                            aria-label="Naam van team ${index + 1}"
                        >

                        <button
                            type="button"
                            class="remove-team-button"
                            data-remove-team="${team.id}"
                            aria-label="Verwijder ${escapeHtml(team.name)}"
                            title="Team verwijderen"
                        >
                            🗑
                        </button>

                    </div>

                </div>
            `;

        }
    );

    container.innerHTML =
        html;

    container
        .querySelectorAll(
            "[data-team-name]"
        )
        .forEach(input => {

            input.addEventListener(
                "change",
                event => {

                    updateTeamName(
                        event.target
                            .dataset
                            .teamName,

                        event.target
                            .value
                    );

                }
            );

        });

    container
        .querySelectorAll(
            "[data-remove-team]"
        )
        .forEach(button => {

            button.addEventListener(
                "click",
                event => {

                    removeTeam(
                        event.currentTarget
                            .dataset
                            .removeTeam
                    );

                }
            );

        });
}

// ==========================================
// RONDE TOEVOEGEN
// ==========================================

function addRound() {

    const input =
        document.getElementById(
            "roundName"
        );

    if (!input) {
        return;
    }

    const name =
        input.value.trim();

    if (!name) {

        input.focus();

        return;
    }

    const scores = {};

    teams.forEach(team => {

        scores[team.id] = 0;

    });

    rounds.push({

        id: createId(),

        name: name,

        scores: scores

    });

    input.value = "";

    saveData();

    renderScoreboard();

    renderRanking(false);
}

// ==========================================
// RONDE VERWIJDEREN
// ==========================================

function removeRound(roundId) {

    const round =
        rounds.find(
            item =>
                item.id === roundId
        );

    if (!round) {
        return;
    }

    const confirmed =
        confirm(
            'Wil je de ronde "' +
            round.name +
            '" verwijderen?'
        );

    if (!confirmed) {
        return;
    }

    rounds =
        rounds.filter(
            item =>
                item.id !== roundId
        );

    saveData();

    renderScoreboard();

    renderRanking(false);
}

// ==========================================
// SCORE INSTELLEN
// ==========================================

function setScore(
    roundId,
    teamId,
    value
) {

    const round =
        rounds.find(
            item =>
                item.id === roundId
        );

    if (!round) {
        return;
    }

    const oldScore =
        Number(
            round.scores[
                teamId
            ]
        ) || 0;

    const newScore =
        Number.parseInt(
            value,
            10
        ) || 0;

    round.scores[
        teamId
    ] = newScore;

    if (
        newScore >
        oldScore
    ) {

        playSound(
            scoreSound
        );

    } else if (
        newScore <
        oldScore
    ) {

        playSound(
            failSound
        );
    }

    saveData();

    renderScoreboard();

    renderRanking(true);
}

// ==========================================
// SCORE AANPASSEN
// ==========================================

function adjustScore(
    roundId,
    teamId,
    change
) {

    const round =
        rounds.find(
            item =>
                item.id === roundId
        );

    if (!round) {
        return;
    }

    const currentScore =
        Number(
            round.scores[
                teamId
            ]
        ) || 0;

    round.scores[
        teamId
    ] =
        currentScore +
        change;

    if (change > 0) {

        playSound(
            scoreSound
        );

    } else {

        playSound(
            failSound
        );
    }

    saveData();

    renderScoreboard();

    renderRanking(true);
}

// ==========================================
// TOTAAL BEREKENEN
// ==========================================

function totalForTeam(
    teamId
) {

    return rounds.reduce(
        (
            total,
            round
        ) => {

            return (
                total +
                (
                    Number(
                        round.scores[
                            teamId
                        ]
                    ) || 0
                )
            );

        },
        0
    );
}

// ==========================================
// SCOREBORD TONEN
// ==========================================

function renderScoreboard() {

    const scoreboard =
        document.getElementById(
            "scoreboard"
        );

    if (!scoreboard) {
        return;
    }

    if (
        rounds.length === 0
    ) {

        scoreboard.innerHTML =
            '<p class="empty-message">' +
            "Nog geen rondes toegevoegd." +
            "</p>";

        return;
    }

    let html = "";

    html += "<table>";

    html += "<thead>";

    html += "<tr>";

    html += "<th>Team</th>";

    rounds.forEach(round => {

        html += `
            <th>

                <div class="round-heading">

                    <span>
                        ${escapeHtml(round.name)}
                    </span>

                    <button
                        type="button"
                        class="remove-round-button"
                        data-remove-round="${round.id}"
                        title="Ronde verwijderen"
                    >
                        ×
                    </button>

                </div>

            </th>
        `;

    });

    html += "<th>Totaal</th>";

    html += "</tr>";

    html += "</thead>";

    html += "<tbody>";

    teams.forEach(team => {

        html += "<tr>";

        html +=
            '<td class="team-name">' +
            escapeHtml(
                team.name
            ) +
            "</td>";

        rounds.forEach(round => {

            const score =
                Number(
                    round.scores[
                        team.id
                    ]
                ) || 0;

            html += `
                <td class="score-cell">

                    <input
                        type="number"
                        value="${score}"
                        data-score-round="${round.id}"
                        data-score-team="${team.id}"
                        aria-label="Score ${escapeHtml(team.name)} in ${escapeHtml(round.name)}"
                    >

                    <div class="score-buttons">

                        <button
                            type="button"
                            data-adjust-round="${round.id}"
                            data-adjust-team="${team.id}"
                            data-adjust-value="1"
                        >
                            +1
                        </button>

                        <button
                            type="button"
                            data-adjust-round="${round.id}"
                            data-adjust-team="${team.id}"
                            data-adjust-value="5"
                        >
                            +5
                        </button>

                        <button
                            type="button"
                            class="minus-button"
                            data-adjust-round="${round.id}"
                            data-adjust-team="${team.id}"
                            data-adjust-value="-1"
                        >
                            -1
                        </button>

                    </div>

                </td>
            `;

        });

        html +=
            '<td class="total">' +
            totalForTeam(
                team.id
            ) +
            "</td>";

        html += "</tr>";

    });

    html += "</tbody>";

    html += "</table>";

    scoreboard.innerHTML =
        html;

    scoreboard
        .querySelectorAll(
            "[data-score-round]"
        )
        .forEach(input => {

            input.addEventListener(
                "change",
                event => {

                    setScore(

                        event.target
                            .dataset
                            .scoreRound,

                        event.target
                            .dataset
                            .scoreTeam,

                        event.target
                            .value

                    );

                }
            );

        });

    scoreboard
        .querySelectorAll(
            "[data-adjust-round]"
        )
        .forEach(button => {

            button.addEventListener(
                "click",
                event => {

                    adjustScore(

                        event.currentTarget
                            .dataset
                            .adjustRound,

                        event.currentTarget
                            .dataset
                            .adjustTeam,

                        Number(
                            event.currentTarget
                                .dataset
                                .adjustValue
                        )

                    );

                }
            );

        });

    scoreboard
        .querySelectorAll(
            "[data-remove-round]"
        )
        .forEach(button => {

            button.addEventListener(
                "click",
                event => {

                    removeRound(
                        event.currentTarget
                            .dataset
                            .removeRound
                    );

                }
            );

        });
}

// ==========================================
// KLASSEMENT TONEN
// ==========================================

function renderRanking(
    allowLeaderSound = true
) {

    const rankingElement =
        document.getElementById(
            "ranking"
        );

    if (!rankingElement) {
        return;
    }

    const ranking =
        teams.map(
            (
                team,
                index
            ) => ({

                id: team.id,

                name:
                    team.name,

                score:
                    totalForTeam(
                        team.id
                    ),

                originalIndex:
                    index

            })
        );

    ranking.sort(
        (
            first,
            second
        ) => {

            if (
                second.score !==
                first.score
            ) {

                return (
                    second.score -
                    first.score
                );
            }

            return (
                first.originalIndex -
                second.originalIndex
            );
        }
    );

    const hasScores =
        ranking.some(
            team =>
                team.score !== 0
        );

    const currentLeaderId =
        ranking.length > 0
            ? ranking[0].id
            : "";

    if (
        allowLeaderSound &&
        hasScores &&
        previousLeaderId !== "" &&
        currentLeaderId !==
            previousLeaderId
    ) {

        playSound(
            leaderSound
        );
    }

    if (hasScores) {

        previousLeaderId =
            currentLeaderId;
    }

    let html = "";

    ranking.forEach(
        (
            team,
            position
        ) => {

            let medal = "";

            if (
                position === 0
            ) {

                medal = "🥇";

            } else if (
                position === 1
            ) {

                medal = "🥈";

            } else if (
                position === 2
            ) {

                medal = "🥉";
            }

            html += `
                <li>

                    <span class="rank-medal">
                        ${medal}
                    </span>

                    <span class="rank-name">
                        ${escapeHtml(team.name)}
                    </span>

                    <strong class="rank-score">
                        ${team.score} punten
                    </strong>

                </li>
            `;

        }
    );

    rankingElement.innerHTML =
        html;
}

// ==========================================
// WINNAARSGELUID
// ==========================================

function playWinnerSound() {

    playSound(
        winnerSound
    );
}

// ==========================================
// DONKERE MODUS
// ==========================================

function toggleDarkMode() {

    document.body
        .classList
        .toggle(
            "dark"
        );
}

// ==========================================
// CSV EXPORT
// ==========================================

function exportCSV() {

    const rows = [];

    rows.push([

        "Team",

        ...rounds.map(
            round =>
                round.name
        ),

        "Totaal"

    ]);

    teams.forEach(team => {

        rows.push([

            team.name,

            ...rounds.map(
                round =>
                    Number(
                        round.scores[
                            team.id
                        ]
                    ) || 0
            ),

            totalForTeam(
                team.id
            )

        ]);

    });

    const csv =
        rows
            .map(
                row =>
                    row
                        .map(
                            csvValue
                        )
                        .join(";")
            )
            .join("\n");

    const blob =
        new Blob(
            [
                "\uFEFF" +
                csv
            ],
            {
                type:
                    "text/csv;charset=utf-8"
            }
        );

    const url =
        URL.createObjectURL(
            blob
        );

    const link =
        document.createElement(
            "a"
        );

    link.href =
        url;

    link.download =
        "quizresultaten.csv";

    document.body
        .appendChild(
            link
        );

    link.click();

    document.body
        .removeChild(
            link
        );

    URL.revokeObjectURL(
        url
    );
}

// ==========================================
// CSV VEILIG MAKEN
// ==========================================

function csvValue(value) {

    return (
        '"' +
        String(value ?? "")
            .replace(
                /"/g,
                '""'
            ) +
        '"'
    );
}

// ==========================================
// HTML VEILIG MAKEN
// ==========================================

function escapeHtml(value) {

    return String(value)
        .replace(
            /&/g,
            "&amp;"
        )
        .replace(
            /</g,
            "&lt;"
        )
        .replace(
            />/g,
            "&gt;"
        )
        .replace(
            /"/g,
            "&quot;"
        )
        .replace(
            /'/g,
            "&#039;"
        );
}

// ==========================================
// QUIZ RESETTEN
// ==========================================

function resetQuiz() {

    const confirmed =
        confirm(
            "Wil je de volledige quiz resetten? Alle teams, rondes en scores worden gewist."
        );

    if (!confirmed) {
        return;
    }

    teams =
        DEFAULT_TEAMS.map(
            team => ({

                id:
                    createId(),

                name:
                    team.name

            })
        );

    rounds = [];

    previousLeaderId = "";

    quizTitle = "";

    localStorage.removeItem(
        "quizTeams"
    );

    localStorage.removeItem(
        "quizRounds"
    );

    localStorage.removeItem(
        "quizTitle"
    );

    const titleInput =
        document.getElementById(
            "quizTitle"
        );

    if (titleInput) {

        titleInput.value = "";
    }

    saveData();

    renderEverything();
}

// ==========================================
// ALLES TONEN
// ==========================================

function renderEverything() {

    renderTeams();

    renderScoreboard();

    renderRanking(false);
}

// ==========================================
// BEDIENING KOPPELEN
// ==========================================

function attachEventListeners() {

    const addTeamButton =
        document.getElementById(
            "addTeamButton"
        );

    const addRoundButton =
        document.getElementById(
            "addRoundButton"
        );

    const roundNameInput =
        document.getElementById(
            "roundName"
        );

    const titleInput =
        document.getElementById(
            "quizTitle"
        );

    const darkModeButton =
        document.getElementById(
            "darkModeButton"
        );

    const exportButton =
        document.getElementById(
            "exportButton"
        );

    const winnerButton =
        document.getElementById(
            "winnerButton"
        );

    const resetButton =
        document.getElementById(
            "resetButton"
        );

    if (addTeamButton) {

        addTeamButton.addEventListener(
            "click",
            addTeam
        );
    }

    if (addRoundButton) {

        addRoundButton.addEventListener(
            "click",
            addRound
        );
    }

    if (roundNameInput) {

        roundNameInput.addEventListener(
            "keydown",
            event => {

                if (
                    event.key ===
                    "Enter"
                ) {

                    addRound();
                }
            }
        );
    }

    if (titleInput) {

        titleInput.value =
            quizTitle;

        titleInput.addEventListener(
            "input",
            event => {

                quizTitle =
                    event.target.value;

                saveData();

            }
        );
    }

    if (darkModeButton) {

        darkModeButton.addEventListener(
            "click",
            toggleDarkMode
        );
    }

    if (exportButton) {

        exportButton.addEventListener(
            "click",
            exportCSV
        );
    }

    if (winnerButton) {

        winnerButton.addEventListener(
            "click",
            playWinnerSound
        );
    }

    if (resetButton) {

        resetButton.addEventListener(
            "click",
            resetQuiz
        );
    }
}

// ==========================================
// APP STARTEN
// ==========================================

loadData();

attachEventListeners();

renderEverything();
