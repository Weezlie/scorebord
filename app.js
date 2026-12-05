"use strict";

const TEAMS = 5;

// ==========================================
// GELUIDEN
// ==========================================

const scoreSound = new Audio("sounds/score.mp3");
const failSound = new Audio("sounds/fail.mp3");
const leaderSound = new Audio("sounds/leader.mp3");
const winnerSound = new Audio("sounds/winner.mp3");

scoreSound.preload = "auto";
failSound.preload = "auto";
leaderSound.preload = "auto";
winnerSound.preload = "auto";

// ==========================================
// QUIZGEGEVENS
// ==========================================

let previousLeader = "";
let rounds = [];

try {

    const storedRounds =
        JSON.parse(
            localStorage.getItem("quizRounds") || "[]"
        );

    if (Array.isArray(storedRounds)) {
        rounds = storedRounds;
    }

} catch (error) {

    console.log(
        "Opgeslagen quizgegevens konden niet worden geladen.",
        error
    );

    rounds = [];
}

// ==========================================
// GELUID AFSPELEN
// ==========================================

function playSound(sound) {

    sound.pause();

    sound.currentTime = 0;

    sound.play().catch(error => {

        console.log(
            "Geluid kon niet worden afgespeeld:",
            error
        );

    });
}

// ==========================================
// QUIZ OPSLAAN
// ==========================================

function save() {

    localStorage.setItem(
        "quizRounds",
        JSON.stringify(rounds)
    );
}

// ==========================================
// TEAMNAAM OPHALEN
// ==========================================

function getTeamName(teamIndex) {

    const input =
        document.getElementById(
            "team" + teamIndex
        );

    if (
        input &&
        input.value.trim()
    ) {

        return input.value.trim();
    }

    return "Team " + (teamIndex + 1);
}

// ==========================================
// NIEUWE RONDE TOEVOEGEN
// ==========================================

function addRound() {

    const input =
        document.getElementById(
            "roundName"
        );

    if (!input) {

        console.error(
            "Het veld roundName werd niet gevonden."
        );

        return;
    }

    const name =
        input.value.trim();

    if (!name) {

        input.focus();

        return;
    }

    rounds.push({

        name: name,

        scores: [
            0,
            0,
            0,
            0,
            0
        ]

    });

    input.value = "";

    save();

    render();
}

// ==========================================
// SCORE HANDMATIG INVULLEN
// ==========================================

function setScore(
    roundIndex,
    teamIndex,
    value
) {

    if (!rounds[roundIndex]) {
        return;
    }

    const oldScore =
        Number(
            rounds[roundIndex]
                .scores[teamIndex]
        ) || 0;

    const newScore =
        Number.parseInt(
            value,
            10
        ) || 0;

    rounds[roundIndex]
        .scores[teamIndex] =
        newScore;

    if (newScore > oldScore) {

        playSound(
            scoreSound
        );

    } else if (newScore < oldScore) {

        playSound(
            failSound
        );
    }

    save();

    render();
}

// ==========================================
// +1 / +5 / -1
// ==========================================

function adjust(
    roundIndex,
    teamIndex,
    change
) {

    if (!rounds[roundIndex]) {
        return;
    }

    const currentScore =
        Number(
            rounds[roundIndex]
                .scores[teamIndex]
        ) || 0;

    rounds[roundIndex]
        .scores[teamIndex] =
        currentScore + change;

    if (change > 0) {

        playSound(
            scoreSound
        );

    } else if (change < 0) {

        playSound(
            failSound
        );
    }

    save();

    render();
}

// ==========================================
// TOTAAL BEREKENEN
// ==========================================

function total(teamIndex) {

    let totaal = 0;

    rounds.forEach(round => {

        totaal +=
            Number(
                round.scores[
                    teamIndex
                ]
            ) || 0;

    });

    return totaal;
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
// SCOREBORD TONEN
// ==========================================

function render() {

    const scoreboard =
        document.getElementById(
            "scoreboard"
        );

    if (!scoreboard) {

        console.error(
            "scoreboard werd niet gevonden."
        );

        return;
    }

    if (rounds.length === 0) {

        scoreboard.innerHTML =
            "<p>Nog geen rondes toegevoegd.</p>";

        renderRanking(false);

        return;
    }

    let html = "";

    html += "<table>";

    html += "<thead>";

    html += "<tr>";

    html += "<th>Team</th>";

    rounds.forEach(round => {

        html +=
            "<th>" +
            escapeHtml(round.name) +
            "</th>";

    });

    html += "<th>Totaal</th>";

    html += "</tr>";

    html += "</thead>";

    html += "<tbody>";

    for (
        let teamIndex = 0;
        teamIndex < TEAMS;
        teamIndex++
    ) {

        const teamName =
            getTeamName(
                teamIndex
            );

        html += "<tr>";

        html +=
            '<td class="team-name">' +
            escapeHtml(teamName) +
            "</td>";

        rounds.forEach(
            (
                round,
                roundIndex
            ) => {

                html +=
                    '<td class="score-cell">';

                html +=
                    '<input type="number" ' +
                    'value="' +
                    round.scores[
                        teamIndex
                    ] +
                    '" ' +
                    'onchange="setScore(' +
                    roundIndex +
                    "," +
                    teamIndex +
                    ',this.value)">';

                html +=
                    '<div class="score-buttons">';

                html +=
                    '<button type="button" ' +
                    'onclick="adjust(' +
                    roundIndex +
                    "," +
                    teamIndex +
                    ',1)">+1</button>';

                html +=
                    '<button type="button" ' +
                    'onclick="adjust(' +
                    roundIndex +
                    "," +
                    teamIndex +
                    ',5)">+5</button>';

                html +=
                    '<button type="button" ' +
                    'onclick="adjust(' +
                    roundIndex +
                    "," +
                    teamIndex +
                    ',-1)">-1</button>';

                html += "</div>";

                html += "</td>";

            }
        );

        html +=
            '<td class="total">' +
            total(teamIndex) +
            "</td>";

        html += "</tr>";
    }

    html += "</tbody>";

    html += "</table>";

    scoreboard.innerHTML =
        html;

    renderRanking(true);
}

// ==========================================
// KLASSEMENT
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

    const ranking = [];

    for (
        let teamIndex = 0;
        teamIndex < TEAMS;
        teamIndex++
    ) {

        ranking.push({

            name:
                getTeamName(
                    teamIndex
                ),

            score:
                total(
                    teamIndex
                ),

            originalIndex:
                teamIndex

        });
    }

    ranking.sort(
        (a, b) => {

            if (
                b.score !==
                a.score
            ) {

                return (
                    b.score -
                    a.score
                );
            }

            return (
                a.originalIndex -
                b.originalIndex
            );
        }
    );

    const currentLeader =
        ranking.length > 0
            ? ranking[0].name
            : "";

    const hasScores =
        ranking.some(
            team =>
                team.score !== 0
        );

    // Leader-geluid alleen nadat
    // er daadwerkelijk punten zijn.
    if (
        allowLeaderSound &&
        hasScores &&
        previousLeader !== "" &&
        currentLeader !==
            previousLeader
    ) {

        playSound(
            leaderSound
        );
    }

    if (hasScores) {

        previousLeader =
            currentLeader;
    }

    let html = "";

    ranking.forEach(
        (
            team,
            position
        ) => {

            let medal = "";

            if (position === 0) {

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

            html += "<li>";

            html +=
                medal +
                " " +
                escapeHtml(
                    team.name
                ) +
                " - " +
                team.score +
                " punten";

            html += "</li>";
        }
    );

    rankingElement.innerHTML =
        html;
}

// ==========================================
// WINNAAR-GELUID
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

    const header = [
        "Team"
    ];

    rounds.forEach(round => {

        header.push(
            round.name
        );
    });

    header.push(
        "Totaal"
    );

    rows.push(
        header
    );

    for (
        let teamIndex = 0;
        teamIndex < TEAMS;
        teamIndex++
    ) {

        const row = [];

        row.push(
            getTeamName(
                teamIndex
            )
        );

        rounds.forEach(
            round => {

                row.push(
                    round.scores[
                        teamIndex
                    ]
                );

            }
        );

        row.push(
            total(
                teamIndex
            )
        );

        rows.push(
            row
        );
    }

    const csv =
        rows
            .map(
                row =>
                    row
                        .map(
                            value =>
                                '"' +
                                String(
                                    value
                                )
                                    .replace(
                                        /"/g,
                                        '""'
                                    ) +
                                '"'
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
// QUIZ RESETTEN
// ==========================================

function resetQuiz() {

    const confirmed =
        confirm(
            "Wil je alle rondes en scores wissen?"
        );

    if (!confirmed) {
        return;
    }

    rounds = [];

    previousLeader = "";

    localStorage.removeItem(
        "quizRounds"
    );

    render();
}

// ==========================================
// KNOPPEN EN INVOERVELDEN KOPPELEN
// ==========================================

const addRoundButton =
    document.getElementById(
        "addRoundButton"
    );

if (addRoundButton) {

    addRoundButton
        .addEventListener(
            "click",
            addRound
        );
}

const roundNameInput =
    document.getElementById(
        "roundName"
    );

if (roundNameInput) {

    roundNameInput
        .addEventListener(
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

// Teamnamen live bijwerken.

for (
    let teamIndex = 0;
    teamIndex < TEAMS;
    teamIndex++
) {

    const teamInput =
        document.getElementById(
            "team" +
            teamIndex
        );

    if (teamInput) {

        teamInput
            .addEventListener(
                "input",
                () => {

                    render();

                }
            );
    }
}

// ==========================================
// APP STARTEN
// ==========================================

render();
