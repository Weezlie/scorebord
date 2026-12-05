const TEAMS = 5;

const audioContext =
new (
    window.AudioContext ||
    window.webkitAudioContext
)();

function playBeep(
    frequency,
    duration
){

    const oscillator =
    audioContext.createOscillator();

    const gainNode =
    audioContext.createGain();

    oscillator.connect(
        gainNode
    );

    gainNode.connect(
        audioContext.destination
    );

    oscillator.frequency.value =
    frequency;

    oscillator.type =
    "sine";

    oscillator.start();

    gainNode.gain.setValueAtTime(
        0.15,
        audioContext.currentTime
    );

    oscillator.stop(
        audioContext.currentTime +
        duration
    );
}


let previousLeader = "";

let rounds =
JSON.parse(
localStorage.getItem("quizRounds")
) || [];

function save() {
    localStorage.setItem(
        "quizRounds",
        JSON.stringify(rounds)
    );
}

function addRound() {

    const name =
    document.getElementById("roundName")
    .value.trim();

    if (!name) return;

    rounds.push({
        name: name,
        scores: [0, 0, 0, 0, 0]
    });

    document.getElementById(
        "roundName"
    ).value = "";

    save();
    render();
}

function setScore(
    roundIndex,
    teamIndex,
    value
) {

    rounds[roundIndex]
    .scores[teamIndex] =
    parseInt(value) || 0;

    save();
    render();
}

function adjust(
    roundIndex,
    teamIndex,
    change
) {

    rounds[roundIndex]
    .scores[teamIndex] += change;

    if (change > 0) {
        scoreSound.currentTime = 0;
        scoreSound.play().catch(() => {});
    }

    if (change < 0) {
        failSound.currentTime = 0;
        failSound.play().catch(() => {});
    }

    save();
    render();
}

function total(team) {

    let totaal = 0;

    rounds.forEach(r => {
        totaal += Number(
            r.scores[team]
        );
    });

    return totaal;
}

function render() {

    let html =
    "<table>";

    html +=
    "<tr><th>Team</th>";

    rounds.forEach(r => {
        html +=
        `<th>${r.name}</th>`;
    });

    html +=
    "<th>Totaal</th></tr>";

    for (
        let t = 0;
        t < TEAMS;
        t++
    ) {

        const teamName =
        document.getElementById(
            "team" + t
        )?.value ||
        ("Team " + (t + 1));

        html += `
        <tr>
            <td>${teamName}</td>
        `;

        rounds.forEach((r, i) => {

            html += `
            <td>

            <input
            type="number"
            value="${r.scores[t]}"
            onchange="setScore(${i},${t},this.value)"
            style="width:60px;">

            <br><br>

            <button onclick="adjust(${i},${t},1)">+1</button>

            <button onclick="adjust(${i},${t},5)">+5</button>

            <button onclick="adjust(${i},${t},-1)">-1</button>

            </td>
            `;
        });

        html += `
        <td class="total">
        ${total(t)}
        </td>
        </tr>
        `;
    }

    html += "</table>";

    document.getElementById(
        "scoreboard"
    ).innerHTML = html;

    renderRanking();
}

function renderRanking() {

    let ranking = [];

    for (
        let t = 0;
        t < TEAMS;
        t++
    ) {

        ranking.push({
            name:
            document.getElementById(
                "team" + t
            )?.value ||
            ("Team " + (t + 1)),

            score:
            total(t)
        });
    }

    ranking.sort(
        (a, b) =>
        b.score - a.score
    );

    if (
        ranking.length > 0 &&
        ranking[0].name !== previousLeader
    ) {

        previousLeader =
        ranking[0].name;

        fanfareSound.currentTime = 0;
        fanfareSound.play().catch(() => {});
    }

    let html = "";

    ranking.forEach((r, i) => {

        let medal = "";

        if (i === 0) medal = "🥇";
        if (i === 1) medal = "🥈";
        if (i === 2) medal = "🥉";

        html += `
        <li>
        ${medal}
        ${r.name}
        - ${r.score} punten
        </li>
        `;
    });

    document.getElementById(
        "ranking"
    ).innerHTML = html;
}

function toggleDarkMode() {

    document.body.classList
    .toggle("dark");
}

function exportCSV() {

    let csv = "Team,";

    rounds.forEach(r => {
        csv += r.name + ",";
    });

    csv += "Totaal\n";

    for (
        let t = 0;
        t < TEAMS;
        t++
    ) {

        csv +=
        document.getElementById(
            "team" + t
        ).value + ",";

        rounds.forEach(r => {
            csv +=
            r.scores[t] + ",";
        });

        csv += total(t);
        csv += "\n";
    }

    const blob =
    new Blob([csv], {
        type: "text/csv"
    });

    const link =
    document.createElement("a");

    link.href =
    URL.createObjectURL(blob);

    link.download =
    "quizresultaten.csv";

    link.click();
}

function resetQuiz() {

    if (
        confirm(
        "Quiz resetten?"
        )
    ) {

        rounds = [];

        localStorage.removeItem(
            "quizRounds"
        );

        render();
    }
}

document.addEventListener(
    "input",
    renderRanking
);

render();
