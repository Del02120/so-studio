
/* =====================================
   SO’STUDIO — RÉSEAUX SOCIAUX
   ===================================== */
const { paletteMonthForDate } = await import(
    "./exceptions.js?v=" + window.APP_VERSION
);
const {
    compressCover,
    getRemoteCover,
    saveRemoteCover
} = await import(
    "./covers.js?v=" + window.APP_VERSION
);
const {
    readData,
    updateData,
    dateKey,
    reseauxDates,
    MONTHS
} = await import(
    `./data.js?v=${window.APP_VERSION}`
);
const { renderGallery } = await import(
    `./galerie.js?v=${window.APP_VERSION}`
);
/* ÉTATS D'AVANCEMENT */

const states = [
    { label: "Envisagé", color: "#A6A7AD", icon: "pencil" },
    { label: "Créé", color: "#38648D", icon: "clapper" },
    { label: "Prêt à publier", color: "#193D60", icon: "check" }
];

function icon(name, color = "currentColor") {

    const paths = {
        pencil: `<path d="m16 3 5 5-12 12-6 1 1-6zM14 5l5 5"/>`,

        clapper: `<rect x="3" y="9" width="18" height="12" rx="2"/>
                  <path d="M3 9 2 4l18-3 1 5zM7 3l4 4M14 2l4 4"/>`,

        check: `<circle cx="12" cy="12" r="9"/>
                <path d="m7 12 3 3 7-7"/>`
    };

    return `
        <svg width="24" height="24"
             viewBox="0 0 24 24"
             fill="none"
             stroke="${color}"
             stroke-width="1.7"
             stroke-linecap="round"
             stroke-linejoin="round"
             aria-hidden="true">
            ${paths[name] || ""}
        </svg>
    `;
}

function escapeText(value = "") {
    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
}

/* STOCKAGE LOCAL DES COUVERTURES */

function openCoverDB() {

    return new Promise((resolve, reject) => {

        const request = indexedDB.open(
            "sostudio_covers_v1", 1
        );

        request.onupgradeneeded = () => {
            const db = request.result;

            if (!db.objectStoreNames.contains("covers")) {
                db.createObjectStore("covers");
            }
        };

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

async function coverOperation(mode, action) {

    const db = await openCoverDB();

    return new Promise((resolve, reject) => {

        const transaction = db.transaction("covers", mode);
        const store = transaction.objectStore("covers");
        const request = action(store);

        let result;

        request.onsuccess = () => {
            result = request.result;
        };

        transaction.oncomplete = () => {
            db.close();
            resolve(result);
        };

        transaction.onabort = () => {
            db.close();
            reject(transaction.error);
        };

        transaction.onerror = () => {
            db.close();
            reject(transaction.error);
        };
    });
}

export async function getCover(key) {
    return getRemoteCover(key);
}

async function saveCover(key, image) {
    try {
        return await saveRemoteCover(key, image);
    } catch (error) {
        console.error(error);
        alert("Impossible d’enregistrer ou de supprimer la couverture. Vérifie ta connexion.");
        throw error;
    }
}

function readImage(file) {
    return compressCover(file);
}

/* FICHE VIDE */

function emptyPost() {
    return {
        title: "",
        caption: "",
        status: 0
    };
}

/* COULEURS DU MOIS */

function getMonthColors(data, month) {

    const saved =
        data.reglages.couleurs[month + 1];

    if (saved) return saved;

    if (month === 0) {
        return {
            name: "Bleu glacier & ivoire",
            colors: ["#BBD5E5", "#FFFCEF"]
        };
    }

    if (month === 11) {
        return {
            name: "Noir doux, or champagne & rouge",
            colors: ["#343434", "#DCC8A3", "#A74C4C"]
        };
    }

    return {
        name: "Couleurs du mois à définir",
        colors: []
    };
}

/* AFFICHAGE PRINCIPAL */

export function render(container) {

    const now = new Date();
    let year = now.getFullYear();
    let month = now.getMonth();

    container.innerHTML = `
        <style>

            .rs-toolbar {
                display: flex;
                align-items: center;
                justify-content: space-between;
                margin-bottom: 12px;
                gap: 12px;
            }

            .rs-toolbar h2 {
                margin: 0;
                text-align: center;
                font-size: 20px;
            }

            .rs-arrow {
                width: 40px;
                height: 40px;
                flex-shrink: 0;
                border: none;
                border-radius: 12px;
                background: var(--bleu-pale);
                color: var(--bleu-nuit);
                font-size: 25px;
            }

            .rs-colors {
                display: flex;
                align-items: center;
                justify-content: center;
                flex-wrap: wrap;
                gap: 8px;
                font-size: 13px;
                margin: 15px 0 24px;
                color: var(--texte-secondaire);
            }

            .rs-swatch {
                width: 22px;
                height: 22px;
                border-radius: 50%;
                border: 1px solid #D4D4D4;
            }

            .rs-week {
                margin-bottom: 22px;
            }

            .rs-week-label {
                font-size: 13px;
                font-weight: 600;
                margin-bottom: 8px;
                color: var(--texte-secondaire);
            }

            .rs-grid {
                display: grid;
                grid-template-columns: repeat(
                    3, minmax(0, 1fr)
                );
                gap: 12px;
            }

            .rs-card {
                display: flex;
                flex-direction: column;
                padding: 0;
                min-width: 0;
                background: white;
                border: 1px solid var(--bordure);
                border-radius: 14px;
                overflow: hidden;
                color: var(--texte);
                text-align: center;
                box-shadow: var(--ombre);
            }

            .rs-card-date {
    background: var(--rs-month-color, #5C88AE);
    color: var(--rs-month-text, #FFFFFF);
                width: 100%;
                text-align: center;
                font-size: 16px;
                font-weight: 700;
                padding: 9px 5px;
            }

            .rs-card-body {
                display: flex;
                flex-direction: column;
                justify-content: space-between;
                gap: 12px;
                flex: 1;
                min-height: 125px;
                padding: 14px 10px;
            }

            .rs-title {
                font-size: 14px;
                font-weight: 600;
                overflow-wrap: anywhere;
            }

            .rs-empty {
                color: var(--texte-secondaire);
                font-weight: normal;
            }

            .rs-status {
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 5px;
                font-size: 11px;
            }

            .rs-dialog {
                width: min(620px, calc(100% - 24px));
                max-height: 90dvh;
                padding: 22px;
                border: none;
                border-radius: 20px;
                background: white;
                color: var(--texte);
                overflow: auto;
            }

            .rs-dialog::backdrop {
                background: rgba(25, 61, 96, 0.4);
            }

            .rs-editor {
                display: grid;
                grid-template-columns: 140px minmax(0, 1fr);
                gap: 16px;
                margin-top: 20px;
            }

            .rs-cover-preview {
                display: flex;
                align-items: center;
                justify-content: center;
                aspect-ratio: 9 / 16;
                background: var(--fond);
                border: 1px solid var(--bordure);
                border-radius: 10px;
                overflow: hidden;
                text-align: center;
                color: var(--texte-secondaire);
                font-size: 12px;
            }

            .rs-cover-preview img {
                width: 100%;
                height: 100%;
                object-fit: contain;
            }

            .rs-cover-button {
                display: block;
                text-align: center;
                background: var(--bleu-pale);
                color: var(--bleu-nuit);
                padding: 10px 6px;
                border-radius: 9px;
                cursor: pointer;
                font-size: 11px;
                margin-top: 8px;
            }

            .rs-caption {
                min-height: 230px;
            }

            .rs-option {
                display: flex;
                align-items: center;
                gap: 10px;
                padding: 8px 0;
            }

            .rs-option input {
                width: 18px;
                height: 18px;
                accent-color: var(--bleu-soutenu);
            }

            .rs-copy {
                width: 100%;
                margin-top: 8px;
            }

            .rs-actions {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                justify-content: flex-end;
                gap: 8px;
                margin-top: 20px;
            }

            .rs-delete {
                background: transparent;
                border: none;
                color: #A74C4C;
                padding: 10px;
                font-size: 12px;
            }

            .rs-feedback {
                font-size: 12px;
                color: var(--texte-secondaire);
                margin: 5px 0;
            }

            @media (max-width: 700px) {

                .rs-grid {
                    gap: 6px;
                }

                .rs-card-date {
                    font-size: 12px;
                }

                .rs-title {
                    font-size: 12px;
                }

                .rs-card-body {
                    padding: 10px 6px;
                    min-height: 110px;
                }

                .rs-dialog {
                    padding: 16px;
                }

                .rs-editor {
                    grid-template-columns: 95px minmax(0, 1fr);
                    gap: 10px;
                }

                .rs-caption {
                    min-height: 190px;
                }
            }

        </style>

        <section class="rs-page">

            <div class="rs-toolbar">

                <button class="rs-arrow"
                        data-direction="-1"
                        aria-label="Mois précédent">‹</button>

                <h2 class="rs-period"></h2>

                <button class="rs-arrow"
                        data-direction="1"
                        aria-label="Mois suivant">›</button>

            </div>

            <div class="rs-colors"></div>

            <div class="rs-content"></div>

        </section>

        <dialog class="rs-dialog"></dialog>
    `;

    const content = container.querySelector(".rs-content");
    const period = container.querySelector(".rs-period");
    const colors = container.querySelector(".rs-colors");
    const dialog = container.querySelector(".rs-dialog");
   
/* CHOIX DE LA VUE */

let view = "production";

const viewSwitch = document.createElement("div");

viewSwitch.style.cssText = `
    display: flex;
    justify-content: center;
    gap: 8px;
    margin-bottom: 24px;
`;

viewSwitch.innerHTML = `
    <button type="button"
            class="btn-primary"
            data-view="production"
            aria-pressed="true">
        Production
    </button>

    <button type="button"
            class="btn-secondary"
            data-view="galerie"
            aria-pressed="false">
        Galerie du mois
    </button>
`;

content.before(viewSwitch);

const viewButtons =
    viewSwitch.querySelectorAll("button");

viewButtons.forEach(button => {

    button.addEventListener("click", () => {

        view = button.dataset.view;

        viewButtons.forEach(item => {

            const active = item.dataset.view === view;

            item.className = active
                ? "btn-primary"
                : "btn-secondary";

            item.setAttribute("aria-pressed", active);
        });

        draw();
    });
});


    /* AFFICHAGE DU MOIS */

    function draw() {

        const data = readData();

        period.textContent = `${MONTHS[month]} ${year}`;

        const palette = getMonthColors(data, month);

const firstColor = palette.colors?.[0];

const primary = /^#[0-9a-f]{6}$/i.test(firstColor || "")
    ? firstColor
    : "#5C88AE";

const rgb = [1, 3, 5].map(i => {
    const value = parseInt(primary.slice(i, i + 2), 16) / 255;

    return value <= 0.04045
        ? value / 12.92
        : ((value + 0.055) / 1.055) ** 2.4;
});

const luminance =
    0.2126 * rgb[0] +
    0.7152 * rgb[1] +
    0.0722 * rgb[2];

container.style.setProperty(
    "--rs-month-color", primary
);

container.style.setProperty(
    "--rs-month-text",
    luminance > 0.179 ? "#111111" : "#FFFFFF"
);

        colors.innerHTML = "";

        for (const color of palette.colors || []) {

            if (!/^#[0-9a-f]{6}$/i.test(color)) continue;

            const swatch = document.createElement("span");
            swatch.className = "rs-swatch";
            swatch.style.backgroundColor = color;

            colors.appendChild(swatch);
        }

        const colorLabel = document.createElement("span");
        colorLabel.textContent = palette.name;
        colors.appendChild(colorLabel);

/* AFFICHAGE DE LA GALERIE */

if (view === "galerie") {

    const galleryHost = document.createElement("div");

    content.replaceChildren(galleryHost);

    renderGallery(galleryHost, {
        year,
        month,
        data,
        getCover,
        onOpen: openPost
    }).catch(error => {

        console.warn("Erreur galerie :", error);

        galleryHost.textContent =
            "Impossible d’afficher la galerie.";
    });

    return;
}

        content.innerHTML = "";

        const dates = reseauxDates(year, month);

        const weeks = new Map();

        for (const date of dates) {

            const monday = new Date(date);

            monday.setDate(
                date.getDate() -
                ((date.getDay() + 6) % 7)
            );

            const weekKey = dateKey(monday);

            if (!weeks.has(weekKey)) {
                weeks.set(weekKey, []);
            }

            weeks.get(weekKey).push(date);
        }

        for (const [weekKey, weekDates] of weeks) {

            const monday = new Date(weekKey + "T12:00:00");
            const sunday = new Date(monday);

            sunday.setDate(monday.getDate() + 6);

            const format = d => d.toLocaleDateString(
                "fr-FR",
                { day: "numeric", month: "short" }
            );

            const section = document.createElement("section");
            section.className = "rs-week";

            section.innerHTML = `
                <div class="rs-week-label">
                    Du ${format(monday)} au ${format(sunday)}
                </div>

                <div class="rs-grid">

                    ${[2, 4, 6].map(day => {

                        const date = weekDates.find(
                            d => d.getDay() === day
                        );

                        return date
                            ? postHTML(date, data)
                            : "<div></div>";

                    }).join("")}

                </div>
            `;

            content.appendChild(section);
        }
    }

    /* CASE D'UNE PUBLICATION */

    function postHTML(date, data) {

        const key = dateKey(date);
const datePalette = getMonthColors(
    data,
    paletteMonthForDate(data, date)
);

const firstColor = datePalette.colors?.[0];

const primary = /^#[0-9a-f]{6}$/i.test(firstColor || "")
    ? firstColor
    : "#5C88AE";

const rgb = [1, 3, 5].map(i => {
    const value = parseInt(primary.slice(i, i + 2), 16) / 255;

    return value <= 0.04045
        ? value / 12.92
        : ((value + 0.055) / 1.055) ** 2.4;
});

const luminance =
    0.2126 * rgb[0] +
    0.7152 * rgb[1] +
    0.0722 * rgb[2];

const textColor =
    luminance > 0.179 ? "#111111" : "#FFFFFF";
        const post = data.reseaux[key] || emptyPost();

        const state = states[post.status] || states[0];

        const day = date.toLocaleDateString("fr-FR", {
            weekday: "long",
            day: "numeric"
        });

        return `
            <button class="rs-card"
        data-date="${key}"
        style="--rs-month-color:${primary};
               --rs-month-text:${textColor};">

                <span class="rs-card-date">
                    ${day.charAt(0).toUpperCase() + day.slice(1)}
                </span>

                <span class="rs-card-body">

                    <span class="rs-title ${post.title ? "" : "rs-empty"}">
                        ${escapeText(post.title || "+ Ajouter")}
                    </span>

                    ${post.title ? `
                        <span class="rs-status">
                            ${icon(state.icon, state.color)}
                            ${state.label}
                        </span>
                    ` : ""}

                </span>

            </button>
        `;
    }

    /* OUVERTURE D'UNE FICHE */

    async function openPost(key) {

        const post =
            readData().reseaux[key] || emptyPost();

        let cover = "";

        try {
            cover = await getCover(key);
        } catch (error) {
            alert("Impossible de lire la couverture.");
            return;
        }

        if (!container.isConnected || dialog.open) return;

        let coverChanged = false;
        let readingImage = false;

        const date = new Date(key + "T12:00:00");

        dialog.innerHTML = `
            <form>

                <p style="color:var(--texte-secondaire)">
                    ${date.toLocaleDateString("fr-FR", {
                        weekday: "long",
                        day: "numeric",
                        month: "long",
                        year: "numeric"
                    })}
                </p>

                <h2>Ma publication</h2>

                <label for="rs-title">Sujet</label>

                <input id="rs-title"
                       placeholder="Sujet de ma publication…"
                       value="${escapeText(post.title)}"
                       required>

                <div class="rs-editor">

                    <div>

                        <div class="rs-cover-preview"></div>

                        <label class="rs-cover-button">
                            Ajouter / modifier
                            <input type="file"
                                   id="rs-file"
                                   accept="image/jpeg,image/png,image/webp"
                                   hidden>
                        </label>

                        <button type="button"
                                class="rs-delete"
                                id="rs-remove-cover">
                            Retirer la couverture
                        </button>

                    </div>

                    <div>

                        <label for="rs-caption">
                            Légende et hashtags
                        </label>

                        <textarea id="rs-caption"
                                  class="rs-caption"
                                  placeholder="Ma légende et mes hashtags…">${escapeText(post.caption)}</textarea>

                        <button type="button"
                                class="btn-secondary rs-copy"
                                id="rs-copy">
                            Copier la légende et les hashtags
                        </button>

                        <p class="rs-feedback"
                           aria-live="polite"></p>

                    </div>

                </div>

                <h3 style="margin:22px 0 8px">
                    Avancement
                </h3>

                ${states.map((state, index) => `
                    <label class="rs-option">

                        <input type="radio"
                               name="status"
                               value="${index}"
                               ${post.status === index
                                   ? "checked" : ""}>

                        ${icon(state.icon, state.color)}

                        ${state.label}

                    </label>
                `).join("")}

                <div class="rs-actions">

                    ${post.title ? `
                        <button type="button"
                                id="rs-delete"
                                class="rs-delete">
                            Supprimer
                        </button>
                    ` : ""}

                    <button type="button"
                            class="btn-secondary"
                            id="rs-cancel">
                        Annuler
                    </button>

                    <button type="submit"
                            class="btn-primary">
                        Enregistrer
                    </button>

                </div>

            </form>
        `;

        const form = dialog.querySelector("form");
        const preview = dialog.querySelector(".rs-cover-preview");
        const feedback = dialog.querySelector(".rs-feedback");
        const fileInput = dialog.querySelector("#rs-file");
        const saveButton = form.querySelector('[type="submit"]');
        const removeButton = dialog.querySelector("#rs-remove-cover");

        /* APERÇU DE LA COUVERTURE */

        function showCover() {

            preview.innerHTML = "";

            if (cover) {

                const img = document.createElement("img");
                img.src = cover;
                img.alt = "Couverture de la publication";

                preview.appendChild(img);

            } else {

                preview.textContent = "Ma couverture";
            }

            removeButton.hidden = !cover;
        }

        showCover();

        fileInput.addEventListener("change", async () => {

            const file = fileInput.files[0];

            if (!file) return;

            if (!["image/jpeg", "image/png", "image/webp"]
                .includes(file.type)) {

                alert("Choisis une image JPG, PNG ou WebP.");
                return;
            }

            if (file.size > 10 * 1024 * 1024) {
                alert("Choisis une image de moins de 10 Mo.");
                return;
            }

            readingImage = true;
            saveButton.disabled = true;
            fileInput.disabled = true;
            removeButton.disabled = true;

            try {

                cover = await readImage(file);
                coverChanged = true;

                showCover();

            } catch (error) {

                alert("Impossible de charger cette image.");

            } finally {

                readingImage = false;
                saveButton.disabled = false;
                fileInput.disabled = false;
                removeButton.disabled = false;
                fileInput.value = "";
            }
        });

        removeButton.addEventListener("click", () => {

            cover = "";
            coverChanged = true;
            fileInput.value = "";

            showCover();
        });

        /* COPIE DE LA LÉGENDE */

        dialog.querySelector("#rs-copy")
            .addEventListener("click", async () => {

                const field = dialog.querySelector("#rs-caption");

                try {

                    await navigator.clipboard.writeText(field.value);

                    feedback.textContent =
                        "Légende et hashtags copiés !";

                } catch (error) {

                    field.focus();
                    field.select();

                    feedback.textContent =
                        "Le texte est sélectionné. Copie-le manuellement.";
                }
            });

        /* ENREGISTREMENT */

        form.addEventListener("submit", async event => {

            event.preventDefault();

            if (readingImage) return;

            const title = dialog.querySelector("#rs-title")
                .value.trim();

            const caption = dialog.querySelector("#rs-caption")
                .value;

            const status = Number(form.elements.status.value);

            if (!title) return;

            saveButton.disabled = true;

            try {

                if (coverChanged) {
                    await saveCover(key, cover);
                }

                updateData(data => {

                    data.reseaux[key] = {
                        title,
                        caption,
                        status
                    };
                });

                dialog.close();
                draw();

            } catch (error) {

                alert("Impossible d’enregistrer cette publication.");

            } finally {

                saveButton.disabled = false;
            }
        });

        /* SUPPRESSION */

        const deleteButton =
            dialog.querySelector("#rs-delete");

        if (deleteButton) {

            deleteButton.addEventListener("click", async () => {

                if (readingImage) return;

                if (!confirm("Supprimer cette publication et sa couverture ?")) {
                    return;
                }

                try {

                    await saveCover(key, "");

                    updateData(data => {
                        delete data.reseaux[key];
                    });

                    dialog.close();
                    draw();

                } catch (error) {

                    alert("Impossible de supprimer cette publication.");
                }
            });
        }

        dialog.querySelector("#rs-cancel")
            .addEventListener("click", () => dialog.close());

        dialog.showModal();
    }

    /* CLICS SUR LES PUBLICATIONS */

    content.addEventListener("click", event => {

        const button = event.target.closest("[data-date]");

        if (button) {
            openPost(button.dataset.date);
        }
    });

    /* NAVIGATION MENSUELLE */

    container.querySelectorAll("[data-direction]")
        .forEach(button => {

            button.addEventListener("click", () => {

                const direction = Number(
                    button.dataset.direction
                );

                const next = new Date(
                    year,
                    month + direction,
                    1
                );

                year = next.getFullYear();
                month = next.getMonth();

                draw();
            });
        });

    draw();
}
