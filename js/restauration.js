/* =====================================
   SO’STUDIO — RESTAURATION
   ===================================== */

const { readData, writeData } = await import(
    "./data.js?v=" + window.APP_VERSION
);

const { syncNow } = await import(
    "./sync.js?v=" + window.APP_VERSION
);

const { listCoverKeys, saveRemoteCover } = await import(
    "./covers.js?v=" + window.APP_VERSION
);

/* VÉRIFICATION DU FICHIER */

function isObject(value) {
    return value !== null &&
        typeof value === "object" &&
        !Array.isArray(value);
}

function validDate(key) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return false;

    const date = new Date(key + "T00:00:00Z");

    return !isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === key;
}

export async function readBackup(file) {
    if (file.size > 100 * 1024 * 1024) {
        throw new Error("Fichier de sauvegarde trop volumineux.");
    }

    const backup = JSON.parse(await file.text());

    if (
        backup.format !== "sostudio-backup-v1" ||
        !isObject(backup.data) ||
        !isObject(backup.data.youtube) ||
        !isObject(backup.data.reseaux) ||
        !Array.isArray(backup.data.idees) ||
        !isObject(backup.data.reglages) ||
        !isObject(backup.data.reglages.couleurs) ||
        !isObject(backup.covers)
    ) {
        throw new Error("Ce fichier n'est pas une sauvegarde So’Studio valide.");
    }

    for (const kind of ["youtube", "reseaux"]) {
        for (const [key, value] of Object.entries(backup.data[kind])) {
            if (!validDate(key) || !isObject(value)) {
                throw new Error("Contenu de sauvegarde invalide.");
            }
        }
    }

    for (const idea of backup.data.idees) {
        if (
            !isObject(idea) ||
            typeof idea.id !== "string" ||
            typeof idea.text !== "string"
        ) {
            throw new Error("Idée de sauvegarde invalide.");
        }
    }

    for (const [month, value] of Object.entries(backup.data.reglages.couleurs)) {
        if (
            !/^(?:[1-9]|1[0-2])$/.test(month) ||
            !isObject(value)
        ) {
            throw new Error("Réglage de couleur invalide.");
        }
    }
const exceptions = backup.data.reglages.exceptionsCouleurs;

if (exceptions !== undefined) {

    if (!isObject(exceptions)) {
        throw new Error("Exceptions de couleurs invalides.");
    }

    for (const [key, month] of Object.entries(exceptions)) {

        if (
            !validDate(key) ||
            !Number.isInteger(month) ||
            month < 1 ||
            month > 12
        ) {
            throw new Error("Exception de couleur invalide.");
        }
    }
}
    for (const [key, image] of Object.entries(backup.covers)) {
        if (
            !validDate(key) ||
            typeof image !== "string" ||
            !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(image) ||
            atob(image.split(",")[1]).length > 125000
        ) {
            throw new Error("Couverture de sauvegarde invalide.");
        }
    }

    return backup;
}

/* RESTAURATION DES ÉLÉMENTS MANQUANTS */

export async function restoreBackup(backup) {
    if (!await syncNow()) {
        throw new Error("Synchronisation nécessaire.");
    }

    let restoredCovers = 0;
    let restoredData = 0;

    const existing = new Set(await listCoverKeys());

    for (const [key, image] of Object.entries(backup.covers)) {
        if (!existing.has(key)) {
            await saveRemoteCover(key, image, false);
            restoredCovers++;
        }
    }

    if (!await syncNow()) {
        throw new Error("Synchronisation nécessaire.");
    }

    const data = readData();

    for (const kind of ["youtube", "reseaux"]) {
        for (const [key, value] of Object.entries(backup.data[kind])) {
            if (!Object.hasOwn(data[kind], key)) {
                data[kind][key] = value;
                restoredData++;
            }
        }
    }

    for (const idea of backup.data.idees) {
        if (!data.idees.some(item => item.id === idea.id)) {
            data.idees.push(idea);
            restoredData++;
        }
    }

    for (const [month, value] of Object.entries(backup.data.reglages.couleurs)) {
        if (!Object.hasOwn(data.reglages.couleurs, month)) {
            data.reglages.couleurs[month] = value;
            restoredData++;
        }
    }
data.reglages.exceptionsCouleurs ||= {};

for (const [key, month] of Object.entries(
    backup.data.reglages.exceptionsCouleurs || {}
)) {

    if (!Object.hasOwn(data.reglages.exceptionsCouleurs, key)) {

        data.reglages.exceptionsCouleurs[key] = month;

        restoredData++;
    }
}
    writeData(data);

    if (!await syncNow()) {
        throw new Error(
            "Restauration à terminer. Les modifications restent conservées localement."
        );
    }

    return {
        data: restoredData,
        covers: restoredCovers
    };
}
