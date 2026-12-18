"use strict";

// ==========================================
// QUIZ SCOREBORD V4
// ==========================================

const STORAGE_KEY = "quizScorebordV3";

const DEFAULT_TEAMS = [
    "Team A",
    "Team B",
    "Team C",
    "Team D"
];

const MAX_HISTORY = 30;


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

Object.values(sounds).forEach(sound => {
    sound.preload = "auto";
});


// ==========================================
// ALLE GELUIDEN STOPPEN
// ==========================================

function stopAllSounds() {

    Object.values(sounds).forEach(sound => {

        sound.pause();

        try {
            sound.currentTime = 0;
        } catch (error) {
            console.log(error);
        }

    });

}


// ==========================================
// GELUID AFSPELEN
// ==========================================

function play(sound) {

    stopAllSounds();

    sound.play().catch(error => {

        console.log(
            "Geluid kon niet starten:",
            error
        );

    });

}


// ==========================================
// HTML-ELEMENTEN
// ==========================================

const E = {

    quizTitle:
        document.getElementById("quizTitle"),

    presentationTitle:
        document.getElementById("presentationTitle"),

    roundName:
        document.getElementById("roundName"),

    addRoundButton:
        document.getElementById("addRoundButton"),

    addTeamButton:
        document.getElementById("addTeamButton"),

    undoButton:
        document.getElementById("undoButton"),

    presentationButton:
        document.getElementById("presentationButton"),

    exitPresentationButton:
        document.getElementById("exitPresentationButton"),

    backupButton:
        document.getElementById("backupButton"),

    restoreButton:
        document.getElementById("restoreButton"),

    restoreInput:
        document.getElementById("restoreInput"),

    winnerButton:
        document.getElementById("winnerButton"),

    tetrisButton:
        document.getElementById("tetrisButton"),

    stopSoundButton:
        document.getElementById("stopSoundButton"),

    resetButton:
        document.getElementById("resetButton"),

    scoreboard:
        document.getElementById("scoreboard"),

    ranking:
        document.getElementById("ranking")

};


// ==========================================
// UNIEKE ID
// ==========================================

function id(prefix) {

    return (
        prefix +
        "-" +
        Date.now().toString(36) +
        "-" +
        Math.random().toString(36).slice(2, 8)

