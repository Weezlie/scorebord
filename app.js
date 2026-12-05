const TEAMS = 5;

const audioContext = new (
    window.AudioContext ||
    window.webkitAudioContext
)();

function playBeep(frequency, duration) {

    const oscillator =
        audioContext.createOscillator();

    const gainNode =
        audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(
        audioContext.destination
    );

    oscillator.frequency.value =
        frequency;

    oscillator.type = "sine";

    gainNode.gain.setValueAtTime(
        0.15,
        audioContext.currentTime
    );

    oscillator.start();

    oscillator.stop(
        audioContext.currentTime +
        duration
    );
}
function playWinnerSound() {

    playBeep(523, 0.15);

    setTimeout(() => {
        playBeep(659, 0.15);
    }, 180);

    setTimeout(() => {
        playBeep(784, 0.15);
    }, 360);

    setTimeout(() => {
        playBeep(1047, 0.50);
    }, 540);
}

let previousLeader = "";

let rounds =
JSON.parse(
    localStorage.getItem(
        "quizRounds"
    )
) || [];

function save() {

    localStorage.setItem(
        "quizRounds",
        JSON.stringify(rounds)
    );
}

function addRound() {

    const input =
        document.getElementById(
            "roundName"
        );

    const name =
        input.value.trim();

    if (!name) return;

    rounds.push({
        name: name,
        scores: [0, 0, 0, 0, 0]
    });

    input.value = "";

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
        playBeep(900, 0.10);
    }

    if (change < 0) {
        playBeep(250, 0.20);
    }

    save();
    render();
}

function total(teamIndex) {

    let totaal = 0;

    rounds.forEach(r => {

        totaal += Number(
            r.scores[teamIndex]
        );

    });

    return totaal;
}

function render() {

    const scoreboard =
        document.getElementById(
            "scoreboard"
        );

    let html = "";

    if (rounds.length === 0) {

        html =
        "<p>Nog geen rondes toegevoegd.</p>";

        scoreboard.innerHTML =
            html;

        renderRanking();
        return;
    }

    html += "<table>";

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

        rounds.forEach(
            (round, roundIndex) => {

            html += `
            <td>

            <input
            type="number"
            value="${round.scores[t]}"
            onchange="
            setScore(
            ${roundIndex},
            ${t},
            this.value
            )"
            style="width:60px">

            <br><br>

            <button onclick="
            adjust(
            ${roundIndex},
            ${t},
            1
            )">+1</button>

            <button onclick="
            adjust(
            ${roundIndex},
            ${t},
            5
            )">+5</button>

            <button onclick="
            adjust(
            ${roundIndex},
            ${t},
            -1
            )">-1</button>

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

    scoreboard.innerHTML =
        html;

    renderRanking();
}

function renderRanking() {

    const ranking = [];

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

        ranking.push({
            name: teamName,
            score: total(t)
        });
    }

    ranking.sort(
        (a, b) =>
        b.score - a.score
    );

    if (
        ranking.length > 0 &&
        ranking[0].name !==
        previousLeader
    ) {

        previousLeader =
            ranking[0].name;

        playBeep(600, 0.10);

        setTimeout(() => {
            playBeep(800, 0.10);
        }, 120);

        setTimeout(() => {
            playBeep(1200, 0.20);
        }, 250);
    }

    let html = "";

    ranking.forEach(
        (team, index) => {

        let medal = "";

        if (index === 0)
            medal = "🥇";

        if (index === 1)
            medal = "🥈";

        if (index === 2)
            medal = "🥉";

        html += `
        <li>
        ${medal}
        ${team.name}
        - ${team.score}
        punten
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

        csv +=
            r.name + ",";

    });

    csv += "Totaal\n";

    for (
        let t = 0;
        t < TEAMS;
        t++
    ) {

        const teamName =
            document.getElementById(
                "team" + t
            )?.value;

        csv +=
            teamName + ",";

        rounds.forEach(r => {

            csv +=
                r.scores[t] + ",";

        });

        csv +=
            total(t) + "\n";
    }

    const blob =
        new Blob(
            [csv],
            { type: "text/csv" }
        );

    const link =
        document.createElement(
            "a"
        );

    link.href =
        URL.createObjectURL(
            blob
        );

    link.download =
        "quizresultaten.csv";

    link.click();
}

function resetQuiz() {

    if (
        !confirm(
            "Quiz resetten?"
        )
    ) {
        return;
    }

    rounds = [];

    localStorage.removeItem(
        "quizRounds"
    );

    render();
}

document.addEventListener(
    "input",
    renderRanking
);

render();
