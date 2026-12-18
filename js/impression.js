
/* =====================================
   SO’STUDIO — IMPRESSION DES GALERIES
   ===================================== */

const {
    readData,
    MONTHS
} = await import(
    `./data.js?v=${window.APP_VERSION}`
);

const {
    getCover
} = await import(
    `./reseaux.js?v=${window.APP_VERSION}`
);

/* RÉGLAGES DE L'IMPRESSION */

export function renderPrintSettings(container) {

    const now = new Date();
    const data = readData();

    const years = [...new Set([

        now.getFullYear(),
        now.getFullYear() + 1,

        ...Object.keys(data.reseaux).map(
            key => Number(key.slice(0, 4))
        )

    ])].filter(Number.isFinite)
       .sort((a, b) => a - b);

    container.innerHTML = `
        <section class="card settings-card">

            <h3>Impression de mes galeries</h3>

            <div class="settings-field">

                <label for="print-year">
                    Année
                </label>

                <select id="print-year">

                    ${years.map(year => `
                        <option value="${year}"
                            ${year === now.getFullYear()
                                ? "selected" : ""}>
                            ${year}
                        </option>
                    `).join("")}

                </select>

            </div>

            <div class="settings-field">

                <label for="print-period">
                    Période
                </label>

                <select id="print-period">

                    ${MONTHS.map((month, i) => `
                        <option value="m${i + 1}"
                            ${i === now.getMonth()
                                ? "selected" : ""}>
                            ${month}
                        </option>
                    `).join("")}

                    <option value="s1">
                        Janvier – Juin
                    </option>

                    <option value="s2">
                        Juillet – Décembre
                    </option>

                    <option value="year">
                        Année entière
                    </option>

                </select>

            </div>

            <div class="settings-field">

                <label for="print-mode">
                    Présentation
                </label>

                <select id="print-mode">

                    <option value="covers">
                        Couvertures uniquement
                    </option>

                    <option value="full">
                        Couvertures, légendes et hashtags
                    </option>

                </select>

            </div>

            <div class="settings-actions">

                <button type="button"
                        id="print-preview"
                        class="btn-primary">

                    Aperçu avant impression

                </button>

            </div>

            <p class="settings-feedback"
               aria-live="polite"></p>

        </section>
    `;

    const feedback =
        container.querySelector(".settings-feedback");

    container.querySelector("#print-preview")
        .addEventListener("click", () => {

            const year = Number(
                container.querySelector("#print-year").value
            );

            const period =
                container.querySelector("#print-period").value;

            const withCaptions =
                container.querySelector("#print-mode").value
                    === "full";

            let months;

            if (period === "year") {

                months = Array.from(
                    { length: 12 },
                    (_, i) => i + 1
                );

            } else if (period === "s1") {

                months = [1, 2, 3, 4, 5, 6];

            } else if (period === "s2") {

                months = [7, 8, 9, 10, 11, 12];

            } else {

                months = [Number(period.slice(1))];
            }

            /* OUVERTURE DE L'APERÇU */

            const preview = window.open("", "_blank");

            if (!preview) {

                feedback.textContent =
                    "Autorise l’ouverture de la fenêtre d’impression.";

                return;
            }

            feedback.textContent = "";

            buildPreview(
                preview,
                year,
                months,
                withCaptions
            ).catch(error => {

                console.warn("Erreur impression :", error);

                if (!preview.closed) {

                    preview.document.body.textContent =
                        "Impossible de préparer cette impression.";
                }
            });
        });
}

/* CONSTRUCTION DU DOCUMENT */

async function buildPreview(
    preview,
    year,
    months,
    withCaptions
) {

    const doc = preview.document;

    doc.open();

    doc.write(`
        <!DOCTYPE html>
        <html lang="fr">

        <head>

            <meta charset="UTF-8">

            <title>So’Studio — Galeries ${year}</title>

            <style>

                * {
                    box-sizing: border-box;
                }

                body {
                    margin: 20px;
                    font-family: Arial, sans-serif;
                    color: #343A40;
                    background: white;
                }

                .print-tools {
                    max-width: 900px;
                    margin: 0 auto 25px;
                    padding: 16px;
                    background: #E2ECF4;
                    border-radius: 12px;
                    text-align: center;
                }

                .print-tools button {
                    background: #38648D;
                    color: white;
                    border: none;
                    padding: 12px 20px;
                    border-radius: 9px;
                    font-size: 15px;
                    cursor: pointer;
                }

                .print-tools button:disabled {
                    opacity: 0.5;
                    cursor: default;
                }

                .print-document {
                    max-width: 190mm;
                    margin: 0 auto;
                }

                .print-sheet {
                    margin-bottom: 25px;
                }

                .print-heading {
                    color: #193D60;
                    border-bottom: 1px solid #DCE6EE;
                    padding-bottom: 4mm;
                    margin: 0 0 5mm;
                    font-size: 19px;
                }

                .print-grid {
                    display: grid;
                    grid-template-columns: repeat(
                        5, minmax(0, 1fr)
                    );
                    gap: 3mm;
                }

                .print-grid.full {
                    grid-template-columns: repeat(
                        3, minmax(0, 1fr)
                    );
                    gap: 4mm;
                }

                .print-card {
                    border: 1px solid #E6E3DF;
                    border-radius: 5px;
                    padding: 2mm;
                    break-inside: avoid;
                    page-break-inside: avoid;
                    min-width: 0;
                }

                .print-date {
                    font-size: 10px;
                    font-weight: bold;
                    text-align: center;
                    margin-bottom: 2mm;
                }

                .print-cover {
                    display: block;
                    width: 100%;
                    aspect-ratio: 9 / 16;
                    object-fit: contain;
                    margin: 0 auto;
                }

                .full .print-cover {
                    width: 35mm;
                    max-width: 100%;
                }

                .print-title {
                    font-size: 11px;
                    font-weight: 600;
                    margin: 2mm 0;
                    overflow-wrap: anywhere;
                }

                .print-caption {
                    font-size: 10px;
                    line-height: 1.4;
                    white-space: pre-wrap;
                    overflow-wrap: anywhere;
                }

                .print-missing {
                    text-align: center;
                    font-size: 10px;
                    color: #777;
                    padding: 12mm 0;
                }

                @page {

                    size: A4 portrait;
                    margin: 12mm;

                }

                @media print {

                    body {
                        margin: 0;
                    }

                    .print-tools {
                        display: none;
                    }

                    .print-sheet {
                        margin-bottom: 0;
                    }

                    .print-sheet + .print-sheet {
                        break-before: page;
                        page-break-before: always;
                    }
                }

            </style>

        </head>

        <body>

            <div class="print-tools">

                <p id="print-info">
                    Préparation de tes galeries…
                </p>

                <button id="print-button" disabled>

                    Imprimer / Enregistrer en PDF

                </button>

            </div>

            <main class="print-document"></main>

        </body>

        </html>
    `);

    doc.close();

    const output =
        doc.querySelector(".print-document");

    const button =
        doc.querySelector("#print-button");

    const info =
        doc.querySelector("#print-info");

    button.addEventListener("click", () => {
        preview.print();
    });

    const data = readData();

    let total = 0;
    let errors = 0;

    /* CRÉATION DES PAGES PAR MOIS */

    for (const month of months) {

        if (preview.closed) return;

        const prefix =
            year + "-" +
            String(month).padStart(2, "0") + "-";

        const entries = Object.entries(data.reseaux)

            .filter(([key, post]) =>
                key.startsWith(prefix) && post.title
            )

            .sort(([a], [b]) =>
                a.localeCompare(b)
            );

        if (!entries.length) continue;

        const section = doc.createElement("section");

        section.className = "print-sheet";

        const heading = doc.createElement("h2");

        heading.className = "print-heading";

        heading.textContent =
            `So’Studio — ${MONTHS[month - 1]} ${year}`;

        const grid = doc.createElement("div");

        grid.className = withCaptions
            ? "print-grid full"
            : "print-grid";

        section.append(heading, grid);

        /* CRÉATION DES COUVERTURES */

        for (const [key, post] of entries) {

            if (preview.closed) return;

            let cover = "";

            try {

                cover = await getCover(key);

            } catch (error) {

                errors++;
            }

            if (!cover && !withCaptions) {
                continue;
            }

            const card = doc.createElement("article");

            card.className = "print-card";

            const date = doc.createElement("div");

            date.className = "print-date";

            date.textContent = new Date(
                key + "T12:00:00"
            ).toLocaleDateString("fr-FR", {

                weekday: "short",
                day: "numeric",
                month: "short"

            });

            card.appendChild(date);

            if (cover) {

                const img = doc.createElement("img");

                img.src = cover;
                img.alt = post.title;
                img.className = "print-cover";

                card.appendChild(img);

                try {

                    await img.decode();

                } catch (error) {

                    errors++;

                    img.replaceWith(
                        doc.createTextNode(
                            "Couverture indisponible"
                        )
                    );
                }

            } else {

                const missing = doc.createElement("div");

                missing.className = "print-missing";

                missing.textContent =
                    "Pas de couverture";

                card.appendChild(missing);
            }

            /* LÉGENDES ET HASHTAGS */

            if (withCaptions) {

                const title = doc.createElement("h3");

                title.className = "print-title";
                title.textContent = post.title;

                const caption = doc.createElement("div");

                caption.className = "print-caption";
                caption.textContent = post.caption || "";

                card.append(title, caption);
            }

            grid.appendChild(card);

            total++;
        }

        if (grid.children.length) {
            output.appendChild(section);
        }
    }

    /* DOCUMENT PRÊT */

    if (total) {

        info.textContent =
            `${total} publications dans ton document.` +
            (errors
                ? ` ${errors} image(s) indisponible(s).`
                : " Prêt à imprimer !");

        button.disabled = false;

    } else {

        info.textContent =
            "Aucune publication à imprimer pour cette période.";
    }
}
