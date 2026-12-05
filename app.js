const TEAMS = 5;

// ===============================
// GELUIDEN
// ===============================

const scoreSound = new Audio("sounds/score.mp3");
const failSound = new Audio("sounds/fail.mp3");
const leaderSound = new Audio("sounds/leader.mp3");
const winnerSound = new Audio("sounds/winner.mp3");

scoreSound.preload = "auto";
failSound.preload = "auto";
leaderSound.preload = "auto";
winnerSound.preload = "auto";

// Onthoudt welk team momenteel leider is.
let previousLeader = "";

// ===============================
// QUIZGEGEVENS LADEN
// ===============================

let rounds =
    JSON.parse(
        localStorage.getItem("quizRounds")
    ) || [];

// ===============================
// OPSLAAN
// ===============================

function save() {

    localStorage.setItem(
        "quizRounds",
        JSON.stringify(rounds)
    );
}

// ===============================
// GELUID AFSPELEN
// ===============================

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

// ===============================
// WINNAAR-GELUID
// ===============================

function playWinnerSound() {

    playSound(winnerSound);
}

// ===============================
// RONDE TOEVOEGEN
// ===============================

function addRound() {

    const input =
        document.getElementById("roundName");

    if (!input) {
        console.error(
            "Het element roundName bestaat niet."
        );
        return;
    }

    const name =
        input.value.trim();

    if (!name) {
        return;
    }

    rounds.push({
        name: name,
        scores: [0, 0, 0, 0, 0]
    });

    input.value = "";

    save();
    render();
}

// ===============================
// SCORE HANDMATIG WIJZIGEN
// ===============================

function setScore(
    roundIndex,
    teamIndex,
    value
) {

    if (!rounds[roundIndex]) {
        return;
    }

    const newScore =
        parseInt(value, 10) || 0;

    const oldScore =
        Number(
            rounds[roundIndex]
                .scores[teamIndex]
        ) || 0;

    rounds[roundIndex]
        .scores[teamIndex] =
        newScore;

    if (newScore > oldScore) {
        playSound(scoreSound);
    }

    if (newScore < oldScore) {
        playSound(failSound);
    }

    save();
    render();
}

// ===============================
// +1 / +5 / -1
// ===============================

function adjust(
    roundIndex,
    teamIndex,
    change
) {

    if (!rounds[roundIndex]) {
        return;
    }

    rounds[roundIndex]
        .scores[teamIndex] += change;

    if (change > 0) {
        playSound(scoreSound);
    }

    if (change < 0) {
        playSound(failSound);
    }

    save();
    render();
}

// ===============================
// TOTAALSCORE
// ===============================

function total(teamIndex) {

    let totaal = 0;

    rounds.forEach(round => {

        totaal +=
            Number(
                round.scores[teamIndex]
            ) || 0;
    });

    return totaal;
}

// ===============================
// TEAMNAAM OPHALEN
// ===============================

function getTeamName(teamIndex) {

    const input =
        document.getElementById(
            "team" + teamIndex
        );

    if (!input) {
        return "Team " + (teamIndex + 1);
    }

    const name =
        input.value.trim();

    return name ||
        "Team " + (teamIndex + 1);
}

// ===============================
// SCOREBORD TONEN
// ===============================

function render() {

    const scoreboard =
        document.getElementById(
            "scoreboard"
        );

    if (!scoreboard) {
        console.error(
            "Het element scoreboard bestaat niet."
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

    html +=
        "<thead><tr>";

    html +=
        "<th>Team</th>";

    rounds.forEach(round => {

        html +=
            `<th>${escapeHtml(round.name)}</th>`;
    });

    html +=
        "<th>Totaal</th>";

    html +=
        "</tr></thead>";

    html += "<tbody>";

    for (
        let teamIndex = 0;
        teamIndex < TEAMS;
        teamIndex++
    ) {

        const teamName =
            getTeamName(teamIndex);

        html += "<tr>";

        html +=
            `<td class="team-name">
                ${escapeHtml(teamName)}
            </td>`;

        rounds.forEach(
            (round, roundIndex) => {

                html += `
                <td class="score-cell">

                    <input
                        type="number"
                        value="${round.scores[teamIndex]}"
                        onchange="setScore(
                            ${roundIndex},
                            ${teamIndex},
                            this.value
                        )"
                    >

                    <div class="score-buttons">

                        <button
                            type="button"
                            onclick="adjust(
                                ${roundIndex},
                                ${teamIndex},
                                1
                            )"
                        >
                            +1
                        </button>

                        <button
                            type="button"
                            onclick="adjust(
                                ${roundIndex},
                                ${teamIndex},
                                5
                            )"
                        >
                            +5
                        </button>

                        <button
                            type="button"
                            onclick="adjust(
                                ${roundIndex},
                                ${teamIndex},
                                -1
                            )"
                        >
                            -1
                        </button>

                    </div>

                </td>
                `;
            }
        );

        html +=
            `<td class="total">
                ${total(teamIndex)}
            </td>`;

        html += "</tr>";
    }

    html += "</tbody>";

    html += "</table>";

    scoreboard.innerHTML = html;

    renderRanking(true);
}

// ===============================
// KLASSEMENT
// ===============================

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
                getTeamName(teamIndex),

            score:
                total(teamIndex)
        });
    }

    ranking.sort(
        (a, b) =>
            b.score - a.score
    );

    const currentLeader =
        ranking.length > 0
        ? ranking[0].name
        : "";

    /*
       Het leader-geluid speelt alleen:
       - als er al een vorige leider was;
       - als de leider veranderd is;
       - en wanneer renderRanking dit toestaat.
    */

    if (
        allowLeaderSound &&
        previousLeader !== "" &&
        currentLeader !== "" &&
        currentLeader !== previousLeader
    ) {

        playSound(leaderSound);
    }

    if (currentLeader !== "") {

        previousLeader =
            currentLeader;
    }

    let html = "";

    ranking.forEach(
        (team, index) => {

            let medal = "";

            if (index === 0) {
                medal = "🥇";
            }

            if (index === 1) {
                medal = "🥈";
            }

            if (index === 2) {
                medal = "🥉";
            }

            html += `
            <li>
                ${medal}
                ${escapeHtml(team.name)}
                - ${team.score} punten
            </li>
            `;
        }
    );

    rankingElement.innerHTML =
        html;
}

// ===============================
// DONKERE MODUS
// ===============================

function toggleDarkMode() {

    document.body
        .classList
        .toggle("dark");
}

// ===============================
// CSV EXPORT
// ===============================

function exportCSV() {

    const rows = [];

    const header = [
        "Team",
        ...rounds.map(
            round => round.name
        ),
        "Totaal"
    ];

    rows.push(header);

    for (
        let teamIndex = 0;
        teamIndex < TEAMS;
        teamIndex++
    ) {

        const row = [];

        row.push(
            getTeamName(teamIndex)
        );

        rounds.forEach(round => {

            row.push(
                round.scores[
                    teamIndex
                ]
            );
        });

        row.push(
            total(teamIndex)
        );

        rows.push(row);
    }

    const csv =
        rows
            .map(row =>
                row
                    .map(csvValue)
                    .join(";")
            )
            .join("\n");

    const blob =
        new Blob(
            ["\uFEFF" + csv],
            {
                type:
                    "text/csv;charset=utf-8;"
            }
        );

    const url =
        URL.createObjectURL(blob);

    const link =
        document.createElement("a");

    link.href = url;

    link.download =
        "quizresultaten.csv";

    document.body.appendChild(
        link
    );

    link.click();

    document.body.removeChild(
        link
    );

    URL.revokeObjectURL(url);
}

// ===============================
// CSV VEILIG MAKEN
// ===============================

function csvValue(value) {

    const text =
        String(value ?? "");

    return '"' +
        text.replace(
            /"/g,
            '""'
        ) +
        '"';
}

// ===============================
// HTML VEILIG TONEN
// ===============================

function escapeHtml(value) {

    return String(value)
        .replace(
            /&/g,
            "&"
        )
        .replace(
            /</g,
            "<"
        )
        .replace(
            />/g,
            ">"
        )
        .replace(
            /"/g,
            """
        )
        .replace(
            /'/g,
            "'"
        );
}

// ===============================
// QUIZ RESETTEN
// ===============================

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

// ===============================
// TEAMNAMEN LIVE BIJWERKEN
// ===============================

for (
    let teamIndex = 0;
    teamIndex < TEAMS;
    teamIndex++
) {

    const teamInput =
        document.getElementById(
            "team" + teamIndex
        );

    if (teamInput) {

        teamInput.addEventListener(
            "input",
            () => {

                /*
                   Geen leader-geluid wanneer alleen
                   een teamnaam aangepast wordt.
                */

                renderRanking(false);
            }
        );
    }
}

// ===============================
// APP STARTEN
// ===============================

render();
