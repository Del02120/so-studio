
/* =====================================
   SO’STUDIO — GESTION DES DONNÉES
   ===================================== */

const STORAGE_KEY = "sostudio_data_v1";

/* STRUCTURE DES DONNÉES */

function emptyData() {
    return {
        youtube: {},
        reseaux: {},
        idees: [],
        reglages: {
            couleurs: {}
        }
    };
}

/* LECTURE */

export function readData() {

    const saved = localStorage.getItem(STORAGE_KEY);

    if (!saved) {
        return emptyData();
    }

    return JSON.parse(saved);
}

/* ENREGISTREMENT */

export function writeData(data) {

    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(data)
    );

    return data;
}

/* MODIFICATION */

export function updateData(callback) {

    const data = readData();

    callback(data);

    return writeData(data);
}

/* FORMAT DES DATES */

export function dateKey(date) {

    const year = date.getFullYear();

    const month = String(
        date.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
        date.getDate()
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

/* DATES DE PUBLICATION */

export function datesForMonth(year, month, days) {

    const dates = [];

    const lastDay = new Date(
        year, month + 1, 0
    ).getDate();

    for (let day = 1; day <= lastDay; day++) {

        const date = new Date(year, month, day);

        if (days.includes(date.getDay())) {
            dates.push(date);
        }
    }

    return dates;
}

/* DATES YOUTUBE */

export function youtubeDates(year, month) {

    return datesForMonth(year, month, [3, 6]);
}

/* DATES RÉSEAUX */

export function reseauxDates(year, month) {

    return datesForMonth(year, month, [2, 4, 6]);
}

/* NOMS DES MOIS */

export const MONTHS = [
    "Janvier",
    "Février",
    "Mars",
    "Avril",
    "Mai",
    "Juin",
    "Juillet",
    "Août",
    "Septembre",
    "Octobre",
    "Novembre",
    "Décembre"
];
