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
