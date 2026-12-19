/* =====================================
   SO’STUDIO — MON COMPTE
   ===================================== */

const {
    syncNow,
    getSyncStatus,
    getSyncConflicts,
    resolveSyncConflict,
    renderSyncIndicator
} = await import(
    "./sync.js?v=" + window.APP_VERSION
);

const { logoutStudio } = await import(
    "./auth.js?v=" + window.APP_VERSION
);

let updateAccount = null;

window.addEventListener("sostudio-sync-status", () => {
    if (updateAccount) updateAccount();
});

/* DESCRIPTION DES VERSIONS */

function describe(payload, kind) {
    if (payload.deleted) return "Contenu supprimé";

    const value = payload.value;

    if (!value) return "Aucun contenu";

    if (kind === "idees") {
        return value.map(idea => idea.text).join("\n") ||
            "Aucune idée";
    }

    if (kind === "reglages") {

    const palettes = Object.entries(value.couleurs || {})
        .map(([month, palette]) =>
            "Mois " + month + " : " +
            (palette.name || "") + " " +
            (palette.colors || []).join(", ")
        ).join("\n");

    const exceptions = Object.entries(
        value.exceptionsCouleurs || {}
    ).map(([key, month]) =>
        key + " → Palette du mois " + month
    ).join("\n");

    return (palettes || "Aucune couleur personnalisée") +
        "\n\nExceptions :\n" +
        (exceptions || "Aucune exception");
}

    const statuses = kind === "youtube"
        ? ["Envisagée", "Préparée", "Filmée", "Montée", "Publiée"]
        : ["Envisagé", "Créé", "Prêt à publier"];

    let text = (value.title || "Sans titre") + "\n" +
        (statuses[value.status] || "État non renseigné");

    if (value.montage) {
        text += "\n" +
            (value.montage.film ? "✓" : "○") + " Film · " +
            (value.montage.miniature ? "✓" : "○") + " Miniature · " +
            (value.montage.story ? "✓" : "○") + " Story";
    }

    if (value.caption) text += "\n" + value.caption;

    return text;
}

/* INTERFACE */

export function renderAccountSettings(container) {
    container.innerHTML = `
        <div class="card" style="margin-top:16px;">
            <h2>Mon compte</h2>

            <p id="account-status"></p>

            <button id="account-sync" class="btn-secondary">
                Synchroniser maintenant
            </button>

            <div id="account-conflicts"></div>

            <p id="account-message" aria-live="polite"></p>

            <button id="account-logout" class="btn-secondary">
                Me déconnecter
            </button>
        </div>
    `;

    const status = container.querySelector("#account-status");
    const retry = container.querySelector("#account-sync");
    const logout = container.querySelector("#account-logout");
    const message = container.querySelector("#account-message");
    const conflicts = container.querySelector("#account-conflicts");

    let busy = false;

    function draw() {
        renderSyncIndicator(status);

        const current = getSyncStatus();

        retry.disabled = busy || current.running;
        logout.disabled = busy || current.running;

        conflicts.replaceChildren();

        for (const conflict of getSyncConflicts()) {
            const box = document.createElement("div");

            box.style.cssText =
                "margin-top:15px;padding:12px;" +
                "border:1px solid #D9C1C3;border-radius:12px;";

            const title = document.createElement("h3");

            title.textContent =
                conflict.kind + " — " + conflict.key;

            box.append(title);

            for (const [label, payload, choice] of [
                ["Cet appareil", conflict.local, "local"],
                ["Version Supabase", conflict.remote, "remote"]
            ]) {
                const description = document.createElement("p");

                description.textContent =
                    label + "\n" +
                    describe(payload, conflict.kind);

                description.style.whiteSpace = "pre-wrap";

                const button = document.createElement("button");

                button.className = "btn-secondary";
                button.textContent = "Conserver : " + label;
                button.disabled = busy || current.running;

                button.addEventListener("click", async () => {
                    if (!confirm("Conserver cette version ?")) return;

                    busy = true;
                    draw();

                    try {
                        await resolveSyncConflict(conflict, choice);
                        message.textContent = "Choix pris en compte.";
                    } catch (error) {
                        message.textContent = error.message;
                    } finally {
                        busy = false;
                        draw();
                    }
                });

                box.append(description, button);
            }

            conflicts.append(box);
        }
    }

    retry.addEventListener("click", async () => {
        busy = true;
        draw();

        const ok = await syncNow();

        message.textContent = ok
            ? "Toutes les données sont synchronisées."
            : "Certaines modifications restent en attente.";

        busy = false;
        draw();
    });

    logout.addEventListener("click", async () => {
        if (!confirm("Te déconnecter de So’Studio ?")) return;

        busy = true;
        draw();

        try {
            await syncNow();

            if (getSyncStatus().pending) {
                throw new Error(
                    "Termine la synchronisation avant de te déconnecter."
                );
            }

            await logoutStudio();

            window.location.reload();

        } catch (error) {
            message.textContent = error.message;
            busy = false;
            draw();
        }
    });

    updateAccount = () => {
        if (container.isConnected) draw();
    };

    draw();
}
