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
...Object.keys(data.reglages.exceptionsCouleurs || {}),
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
exceptions: Object.keys(
    data.reglages.exceptionsCouleurs || {}
).filter(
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
for (const key of Object.keys(
    data.reglages.exceptionsCouleurs || {}
)) {

    if (key.startsWith(prefix)) {

        delete data.reglages.exceptionsCouleurs[key];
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
/* INTERFACE DE CLÔTURE */

export function renderClosureSettings(container) {
    container.innerHTML = `
        <div style="
            margin-top:24px;
            padding-top:20px;
            border-top:1px solid #E0E0E0;
        ">
            <h3>Clôturer une année</h3>

            <p>
                Imprime ou sauvegarde tes contenus avant
                de clôturer une année terminée.
            </p>

            <select id="closure-year"></select>

            <button id="closure-button"
                class="btn-secondary"
                style="color:#B45D65;margin-top:10px;"
                disabled>
                Clôturer l'année
            </button>

            <p id="closure-message" aria-live="polite"></p>
        </div>
    `;

    const select = container.querySelector("#closure-year");
    const button = container.querySelector("#closure-button");
    const message = container.querySelector("#closure-message");

    async function loadYears() {
        const years = await closedYearOptions();

        select.replaceChildren();

        select.add(new Option(
            years.length
                ? "Sélectionner une année"
                : "Aucune année terminée",
            ""
        ));

        for (const year of years) {
            select.add(new Option(String(year), String(year)));
        }

        select.disabled = !years.length;
        button.disabled = true;
    }

    select.addEventListener("change", () => {
        button.disabled = !select.value;
    });

    button.addEventListener("click", async () => {
        const year = Number(select.value);

        button.disabled = true;
        select.disabled = true;

        try {
            const count = await inspectYear(year);

            const answer = prompt(
                "Clôture de " + year + "\n\n" +
                count.youtube + " séances YouTube\n" +
                count.reseaux + " contenus Réseaux\n" +
                count.covers + " couvertures\n" +
count.exceptions + " exceptions de couleurs\n\n" +
                "As-tu imprimé ou sauvegardé ce que tu souhaites conserver ?\n\n" +
                "Pour confirmer la suppression, écris " + year
            );

            if (answer !== String(year)) {
                message.textContent = "Clôture annulée.";
                return;
            }

            message.textContent = "Clôture en cours…";

            const remaining = await closeYear(year);

            if (
                remaining.youtube ||
                remaining.reseaux ||
remaining.exceptions ||
remaining.covers
            ) {
                throw new Error("Clôture incomplète.");
            }

            await loadYears();

            message.textContent =
                "L'année " + year + " a été clôturée.";

        } catch (error) {
            console.error(error);
            message.textContent =
                "Clôture interrompue : " + error.message;
        } finally {
            select.disabled = select.options.length <= 1;
            button.disabled = !select.value;
        }
    });

    loadYears().catch(error => {
        message.textContent = error.message;
    });
}
