/* =====================================
   SO’STUDIO — EXCEPTIONS DE COULEURS
   ===================================== */

const { readData, updateData, dateKey, MONTHS } = await import(
    "./data.js?v=" + window.APP_VERSION
);

/* PALETTE À UTILISER POUR UNE DATE */

export function paletteMonthForDate(data, date) {

    const exception = Number(
        data.reglages.exceptionsCouleurs?.[dateKey(date)]
    );

    return exception >= 1 && exception <= 12
        ? exception - 1
        : date.getMonth();
}

/* INTERFACE DES RÉGLAGES */

export function renderExceptionSettings(container) {

    container.innerHTML = `
        <div class="card" style="margin-top:16px;">

            <h2>Exceptions de couleurs</h2>

            <p>Utiliser la palette d'un autre mois
               pour une date particulière.</p>

            <form id="exception-form">

                <label for="exception-date">
                    Date de publication
                </label>

                <input type="date"
                       id="exception-date"
                       required>

                <label for="exception-month">
                    Palette à utiliser
                </label>

                <select id="exception-month" required>
                    <option value="">Choisir un mois</option>

                    ${MONTHS.map((name, index) => `
                        <option value="${index + 1}">
                            ${name}
                        </option>
                    `).join("")}

                </select>

                <button class="btn-primary"
                        style="margin-top:12px;"
                        type="submit">
                    Enregistrer l'exception
                </button>

            </form>

            <div id="exception-list"
                 style="margin-top:16px;"></div>

        </div>
    `;

    const form = container.querySelector("#exception-form");
    const dateInput = container.querySelector("#exception-date");
    const monthInput = container.querySelector("#exception-month");
    const list = container.querySelector("#exception-list");

    function draw() {

        const exceptions =
            readData().reglages.exceptionsCouleurs || {};

        list.replaceChildren();

        for (const [key, month] of
            Object.entries(exceptions).sort()) {

            const row = document.createElement("div");

            row.style.cssText =
                "display:flex;align-items:center;gap:12px;" +
                "border-top:1px solid #E5E5E5;padding:12px 0;";

            const text = document.createElement("span");

            const date = new Date(key + "T12:00:00");

            text.textContent =
                date.toLocaleDateString("fr-FR") +
                " → " + MONTHS[month - 1];

            text.style.flex = "1";

            const remove = document.createElement("button");

            remove.type = "button";
            remove.className = "btn-secondary";
            remove.textContent = "Supprimer";

            remove.addEventListener("click", () => {

                updateData(data => {
                    delete data.reglages.exceptionsCouleurs[key];
                });

                draw();
            });

            row.append(text, remove);
            list.appendChild(row);
        }
    }

    form.addEventListener("submit", event => {

        event.preventDefault();

        const key = dateInput.value;
        const month = Number(monthInput.value);

        if (!key || month < 1 || month > 12) return;

        updateData(data => {

            data.reglages.exceptionsCouleurs ||= {};

            data.reglages.exceptionsCouleurs[key] = month;
        });

        form.reset();
        draw();
    });

    draw();
}
