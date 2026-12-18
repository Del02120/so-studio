/* =====================================
   SO’STUDIO — SAUVEGARDE
   ===================================== */

const { readData, dateKey } = await import(
    "./data.js?v=" + window.APP_VERSION
);

const { syncNow } = await import(
    "./sync.js?v=" + window.APP_VERSION
);

const { listCoverKeys, getRemoteCover } = await import(
    "./covers.js?v=" + window.APP_VERSION
);

/* CRÉATION DE LA SAUVEGARDE */

export async function createBackup() {
    const ready = await syncNow();

    if (!ready) {
        throw new Error(
            "La synchronisation doit être terminée avant la sauvegarde."
        );
    }

    const data = readData();
    const covers = {};

    const keys = await listCoverKeys();

    for (const key of keys) {
        const image = await getRemoteCover(key);

        if (!image) {
            throw new Error(
                "Impossible de récupérer une couverture."
            );
        }

        covers[key] = image;
    }

    return {
        format: "sostudio-backup-v1",
        createdAt: new Date().toISOString(),
        data: data,
        covers: covers
    };
}

/* TÉLÉCHARGEMENT */

export function downloadBackup(backup) {
    const blob = new Blob(
        [JSON.stringify(backup)],
        { type: "application/json" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download =
        "SoStudio-Sauvegarde-" + dateKey(new Date()) + ".json";

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => {
        URL.revokeObjectURL(url);
    }, 60000);
}

/* INTERFACE */

export function renderBackupSettings(container) {
    container.innerHTML = `
        <div class="card" style="margin-top:16px;">
            <h2>Sauvegarde et gestion des années</h2>

            <p>Conserve une copie de tes données et couvertures.</p>

            <button id="backup-download" class="btn-primary">
                Sauvegarder So’Studio
            </button>

            <p id="backup-message" aria-live="polite"></p>
        </div>
    `;

    const button = container.querySelector("#backup-download");
    const message = container.querySelector("#backup-message");

    button.addEventListener("click", async () => {
        button.disabled = true;
        button.textContent = "Sauvegarde en cours…";
        message.textContent = "";

        try {
            const backup = await createBackup();

            downloadBackup(backup);

            message.textContent =
                "Sauvegarde préparée. Vérifie tes téléchargements.";

        } catch (error) {
            console.error(error);
            message.textContent =
                "Sauvegarde impossible : " + error.message;
        } finally {
            button.disabled = false;
            button.textContent = "Sauvegarder So’Studio";
        }
    });
}
