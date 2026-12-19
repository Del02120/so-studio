
/* =====================================
   SO’STUDIO — RÉGLAGES
   ===================================== */

const { renderExceptionSettings } = await import(
    "./exceptions.js?v=" + window.APP_VERSION
);
const { renderAccountSettings } = await import(
    "./compte.js?v=" + window.APP_VERSION
);
const { renderBackupSettings } = await import(
    "./sauvegarde.js?v=" + window.APP_VERSION
);
const {
    readData,
    updateData,
    MONTHS
} = await import(
    `./data.js?v=${window.APP_VERSION}`
);
const { renderPrintSettings } = await import(
    `./impression.js?v=${window.APP_VERSION}`
);
/* PALETTES PAR DÉFAUT */

function defaultPalette(month) {

    if (month === 1) {

        return {
            name: "Bleu glacier & ivoire",
            colors: ["#BBD5E5", "#FFFCEF"]
        };
    }

    if (month === 12) {

        return {
            name: "Noir doux, or champagne & rouge",
            colors: ["#343434", "#DCC8A3", "#A74C4C"]
        };
    }

    return {
        name: "",
        colors: ["#5C88AE"]
    };
}

/* AFFICHAGE DES RÉGLAGES */

export function render(container) {

    let selectedMonth = new Date().getMonth() + 1;
    let dirty = false;

    container.innerHTML = `
        <style>

            .settings-card {
                max-width: 720px;
                margin: 0 auto 20px;
            }

            .settings-field {
                margin-bottom: 18px;
            }

            .settings-field label {
                display: block;
                font-size: 13px;
                font-weight: 600;
                margin-bottom: 6px;
            }

            .settings-color-row {
                display: flex;
                align-items: center;
                gap: 12px;
                margin-bottom: 10px;
            }

            .settings-color-row input[type="color"] {
                width: 52px;
                height: 44px;
                padding: 3px;
                flex-shrink: 0;
                cursor: pointer;
            }

            .settings-hex {
                flex: 1;
                min-width: 0;
                font-family: monospace;
                text-transform: uppercase;
            }

            .settings-remove {
                border: none;
                background: transparent;
                color: #77777B;
                font-size: 23px;
                padding: 8px;
            }

            .settings-remove:disabled {
                opacity: 0.3;
                cursor: default;
            }

            .settings-help {
                font-size: 12px;
                color: var(--texte-secondaire);
                margin: 10px 0 16px;
            }

            .settings-actions {
                display: flex;
                justify-content: flex-end;
                margin-top: 20px;
            }

            .settings-feedback {
                font-size: 13px;
                text-align: right;
                color: var(--bleu-soutenu);
            }

        </style>

        <h2>Réglages</h2>

        <section class="card settings-card"
                 id="settings-colors">

            <h3>Mes couleurs mensuelles</h3>

            <form id="palette-form">

                <div class="settings-field">

                    <label for="palette-month">
                        Mois
                    </label>

                    <select id="palette-month">

                        ${MONTHS.map((month, i) => `
                            <option value="${i + 1}">
                                ${month}
                            </option>
                        `).join("")}

                    </select>

                </div>

                <div class="settings-field">

                    <label for="palette-name">
                        Nom de la palette
                    </label>

                    <input id="palette-name"
                           placeholder="Bleu glacier & ivoire…">

                </div>

                <label style="font-weight:600;font-size:13px">
                    Mes couleurs
                </label>

                <p class="settings-help">

                    La première couleur sera utilisée
                    pour les étiquettes des réseaux.

                </p>

                <div id="palette-colors"></div>

                <button type="button"
                        id="palette-add"
                        class="btn-secondary">

                    + Ajouter une couleur

                </button>

                <div class="settings-actions">

                    <button type="submit"
                            class="btn-primary">

                        Enregistrer les couleurs

                    </button>

                </div>

                <p class="settings-feedback"
                   aria-live="polite"></p>

            </form>

        </section>

        <p style="
            text-align:center;
            font-size:12px;
            color:var(--texte-secondaire)
        ">
            So’Studio · Version ${window.APP_VERSION}
        </p>
    `;

    const form =
        container.querySelector("#palette-form");

    const monthSelect =
        container.querySelector("#palette-month");

    const nameInput =
        container.querySelector("#palette-name");

    const colorsContainer =
        container.querySelector("#palette-colors");

    const addButton =
        container.querySelector("#palette-add");

    const feedback =
        container.querySelector(".settings-feedback");

    /* FORMAT DES COULEURS */

    function validColor(color) {

        return /^#[0-9a-f]{6}$/i.test(color);
    }

    /* MODIFICATIONS EN COURS */

    function markChanged() {

        dirty = true;

        feedback.textContent =
            "Modifications non enregistrées.";
    }

    /* ACTUALISATION DES BOUTONS */

    function refreshButtons() {

        const rows =
            colorsContainer.querySelectorAll(
                ".settings-color-row"
            );

        rows.forEach((row, i) => {

            const remove =
                row.querySelector(".settings-remove");

            remove.disabled = rows.length === 1;

            row.querySelector(".settings-hex")
                .setAttribute(
                    "aria-label",
                    `Code hexadécimal couleur ${i + 1}`
                );
        });

        addButton.disabled = rows.length >= 5;
    }

    /* AJOUT D'UNE COULEUR */

    function addColor(color = "#5C88AE") {

        const row = document.createElement("div");

        row.className = "settings-color-row";

        row.innerHTML = `
            <input type="color"
                   aria-label="Choisir la couleur">

            <input type="text"
                   class="settings-hex"
                   maxlength="7"
                   placeholder="#5C88AE"
                   required>

            <button type="button"
                    class="settings-remove"
                    title="Retirer cette couleur"
                    aria-label="Retirer cette couleur">
                ×
            </button>
        `;

        const picker =
            row.querySelector('input[type="color"]');

        const hex =
            row.querySelector(".settings-hex");

        const remove =
            row.querySelector(".settings-remove");

        picker.value = validColor(color)
            ? color
            : "#5C88AE";

        hex.value = picker.value.toUpperCase();

        /* SÉLECTEUR DE COULEUR */

        picker.addEventListener("input", () => {

            hex.value = picker.value.toUpperCase();

            hex.setCustomValidity("");

            markChanged();
        });

        /* SAISIE D'UN CODE CANVA */

        hex.addEventListener("input", () => {

            const value = hex.value.trim();

            if (validColor(value)) {

                picker.value = value;

                hex.setCustomValidity("");

            } else {

                hex.setCustomValidity(
                    "Saisis un code comme #BBD5E5."
                );
            }

            markChanged();
        });

        /* SUPPRESSION D'UNE COULEUR */

        remove.addEventListener("click", () => {

            if (colorsContainer.children.length <= 1) {
                return;
            }

            row.remove();

            refreshButtons();

            markChanged();
        });

        colorsContainer.appendChild(row);

        refreshButtons();
    }

    /* CHARGEMENT DU MOIS */

    function loadMonth() {

        const data = readData();

        const palette =
            data.reglages.couleurs[selectedMonth] ||
            defaultPalette(selectedMonth);

        monthSelect.value = selectedMonth;

        nameInput.value = palette.name || "";

        colorsContainer.innerHTML = "";

        const colors = palette.colors?.length
            ? palette.colors
            : ["#5C88AE"];

        colors.forEach(color => addColor(color));

        dirty = false;

        feedback.textContent = "";
    }

    /* CHANGEMENT DE MOIS */

    monthSelect.addEventListener("change", () => {

        if (dirty) {

            const confirmed = confirm(
                "Les couleurs ne sont pas enregistrées. Changer de mois ?"
            );

            if (!confirmed) {

                monthSelect.value = selectedMonth;

                return;
            }
        }

        selectedMonth = Number(monthSelect.value);

        loadMonth();
    });

    nameInput.addEventListener(
        "input",
        markChanged
    );

    addButton.addEventListener("click", () => {

        if (colorsContainer.children.length >= 5) {
            return;
        }

        addColor("#FFFFFF");

        markChanged();
    });

    /* ENREGISTREMENT */

    form.addEventListener("submit", event => {

        event.preventDefault();

        const name = nameInput.value.trim()
            || "Mes couleurs";

        const colors = Array.from(

            colorsContainer.querySelectorAll(
                ".settings-hex"
            )

        ).map(input =>
            input.value.trim().toUpperCase()
        );

        if (!colors.every(validColor)) {

            alert("Vérifie tes codes couleurs.");

            return;
        }

        try {

            updateData(data => {

                data.reglages.couleurs[selectedMonth] = {

                    name,
                    colors

                };
            });

            dirty = false;

            feedback.textContent =
                "Couleurs enregistrées ✓";

        } catch (error) {

            alert("Impossible d’enregistrer les couleurs.");
        }
    });

        loadMonth();
   
/* RUBRIQUE EXCEPTIONS DE COULEURS */

const exceptionContainer = document.createElement("div");

container.querySelector("#settings-colors")
    .after(exceptionContainer);

renderExceptionSettings(exceptionContainer);
   
    /* RUBRIQUE IMPRESSION */

    const printContainer =
        document.createElement("div");

    exceptionContainer.after(printContainer);

    renderPrintSettings(printContainer);
   
   /* RUBRIQUE SAUVEGARDE */

const backupContainer = document.createElement("div");

printContainer.after(backupContainer);

renderBackupSettings(backupContainer);
   
/* RUBRIQUE MON COMPTE */

const accountContainer = document.createElement("div");

backupContainer.after(accountContainer);

renderAccountSettings(accountContainer);
}
