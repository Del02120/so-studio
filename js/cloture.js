/* =====================================
   SO’STUDIO — CLÔTURE ANNUELLE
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

/* ANNÉES TERMINÉES */

export async function closedYearOptions() {
    if (!await syncNow()) {
        throw new Error("Synchronisation nécessaire.");
    }

    const data = readData();
    const covers = await listCoverKeys();

    const dates = [
        ...Object.keys(data.youtube),
        ...Object.keys(data.reseaux),
        ...covers
    ];

    const currentYear = new Date().getFullYear();

    return [...new Set(
        dates.map(key => Number(key.slice(0, 4)))
    )].filter(year =>
        Number.isInteger(year) && year < currentYear
    ).sort((a, b) => b - a);
}

/* INVENTAIRE AVANT CLÔTURE */

export async function inspectYear(year) {
    const prefix = String(year) + "-";

    const data = readData();
    const covers = await listCoverKeys();

    return {
        youtube: Object.keys(data.youtube).filter(
            key => key.startsWith(prefix)
        ).length,

        reseaux: Object.keys(data.reseaux).filter(
            key => key.startsWith(prefix)
        ).length,

        covers: covers.filter(
            key => key.startsWith(prefix)
        ).length
    };
}

/* CLÔTURE */

export async function closeYear(year) {
    if (!Number.isInteger(year) ||
        year >= new Date().getFullYear()) {
        throw new Error("Cette année ne peut pas encore être clôturée.");
    }

    if (!await syncNow()) {
        throw new Error("Synchronisation nécessaire.");
    }

    const prefix = String(year) + "-";
    const data = readData();

    for (const kind of ["youtube", "reseaux"]) {
        for (const key of Object.keys(data[kind])) {
            if (key.startsWith(prefix)) {
                delete data[kind][key];
            }
        }
    }

    writeData(data);

    if (!await syncNow()) {
        throw new Error("Clôture interrompue : synchronisation nécessaire.");
    }

    const covers = await listCoverKeys();

    for (const key of covers) {
        if (key.startsWith(prefix)) {
            await saveRemoteCover(key, "");
        }
    }

    return inspectYear(year);
}
