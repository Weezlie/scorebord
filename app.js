function render(){

    let html = "<table>";

    html += "<tr><th>Team</th>";

    rounds.forEach(r => {
        html += `<th>${r.name}</th>`;
    });

    html += "<th>Totaal</th></tr>";

    for(let t=0; t<TEAMS; t++){

        const teamName =
        document.getElementById("team"+t)?.value
        || ("Team " + (t+1));

        html += `<tr><td>${teamName}</td>`;

        rounds.forEach((r,i)=>{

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

            </td>`;
        });

        html += `
        <td class="total">
        ${total(t)}
        </td>
        </tr>`;
    }

    html += "</table>";

    document.getElementById(
        "scoreboard"
    ).innerHTML = html;

    renderRanking();
}


function adjust(
    roundIndex,
    teamIndex,
    change
) {

    rounds[roundIndex]
    .scores[teamIndex]
    += change;

    if(change > 0){
        scoreSound.currentTime = 0;
        scoreSound.play();
    }

    if(change < 0){
        failSound.currentTime = 0;
        failSound.play();
    }

    save();
    render();
}

function total(team){

    let totaal = 0;

    rounds.forEach(r => {
        totaal += Number(
            r.scores[team]
        );
    });

    return totaal;
}

function render(){

    let html =
    "";

    html +=
    "Team";

    rounds.forEach(r => {
        html +=
        `<th>${r.name}</th>`;
    });

    html +=
    "Totaal";

    for(
        let t=0;
        t<TEAMS;
        t++
    ){

        const teamName =
        document.getElementById(
            "team"+t
        )?.value ||
        ("Team " + (t+1));

        html += `
        
            
                ${teamName}
            
        `;

        rounds.forEach(
        (r,i) => {

        html += `
        

        

        <ms-copilot-line-break><ms-copilot-line-break>

        
        +1
        

        
        +5
        

        
        -1
        

        
        `;
        });

        html += `
        
        ${total(t)}
        
        `;
    }

    html += "";

    document.getElementById(
        "scoreboard"
    ).innerHTML =
    html;

    renderRanking();
}

function renderRanking(){

    let ranking = [];

    for(
        let t=0;
        t<TEAMS;
        t++
    ){

        ranking.push({

        name:
        document.getElementById(
            "team"+t
        )?.value,

        score:
        total(t)

        });
    }

    ranking.sort(
        (a,b)=>
        b.score-a.score
    );

    if(
        ranking.length > 0 &&
        ranking[0].name !==
        previousLeader
    ){

        previousLeader =
        ranking[0].name;

        fanfareSound.currentTime = 0;
        fanfareSound.play();
    }

    let html = "";

    ranking.forEach(
    (r,i)=>{

        let medal = "";

        if(i===0)
            medal="🥇";

        if(i===1)
            medal="🥈";

        if(i===2)
            medal="🥉";

        html += `
        
        ${medal}
        ${r.name}
        -
        ${r.score}
        punten
        
        `;
    });

    document
    .getElementById(
        "ranking"
    ).innerHTML
