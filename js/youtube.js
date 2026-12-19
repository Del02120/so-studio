
/* =====================================
   SO’STUDIO — YOUTUBE
   ===================================== */

const {
    readData,
    updateData,
    dateKey,
    youtubeDates,
    MONTHS
} = await import(
    `./data.js?v=${window.APP_VERSION}`
);

/* ÉTATS D'AVANCEMENT */

const states = [
    { label: "Envisagée", color: "#A6A7AD", icon: "pencil" },
    { label: "Préparée", color: "#8CACC6", icon: "clipboard" },
    { label: "Filmée", color: "#5C88AE", icon: "video" },
    { label: "Montée", color: "#38648D", icon: "clapper" },
    { label: "Publiée", color: "#193D60", icon: "check" }
];

const tasks = [
    { key: "film", label: "Film", icon: "film" },
    { key: "miniature", label: "Miniature", icon: "image" },
    { key: "story", label: "Story", icon: "phone" }
];

/* PICTOGRAMMES */

function icon(name, color = "currentColor") {

    const paths = {
        pencil: `<path d="m16 3 5 5-12 12-6 1 1-6zM14 5l5 5"/>`,
        clipboard: `<rect x="5" y="4" width="14" height="18" rx="2"/>
                    <rect x="8" y="2" width="8" height="4" rx="1"/>
                    <path d="m8 13 3 3 5-6"/>`,
        video: `<rect x="2" y="5" width="14" height="14" rx="2"/>
                <path d="m16 10 6-4v12l-6-4"/>`,
        clapper: `<rect x="3" y="9" width="18" height="12" rx="2"/>
                  <path d="M3 9 2 4l18-3 1 5zM7 3l4 4M14 2l4 4"/>`,
        check: `<circle cx="12" cy="12" r="9"/>
                <path d="m7 12 3 3 7-7"/>`,
        film: `<rect x="3" y="3" width="18" height="18" rx="2"/>
               <path d="M7 3v18M17 3v18M3 9h4M3 15h4M17 9h4M17 15h4"/>`,
        image: `<rect x="3" y="3" width="18" height="18" rx="2"/>
                <circle cx="9" cy="9" r="2"/>
                <path d="m3 17 6-5 4 4 3-3 5 5"/>`,
        phone: `<rect x="6" y="2" width="12" height="20" rx="3"/>
                <path d="M11 18h2"/>`
    };

    return `
        <svg width="22" height="22"
             viewBox="0 0 24 24"
             fill="none" stroke="${color}"
             stroke-width="1.7"
             stroke-linecap="round"
             stroke-linejoin="round"
             aria-hidden="true">
            ${paths[name] || ""}
        </svg>
    `;
}

/* PROTECTION DU TEXTE SAISI */

function escapeText(value = "") {
    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
}

/* FICHE VIDE */

function emptySession() {
    return {
        title: "",
        status: 0,
        montage: {
            film: false,
            miniature: false,
            story: false
        }
    };
}

/* AFFICHAGE PRINCIPAL */

export function render(container) {

    const now = new Date();
    let year = now.getFullYear();
    let month = now.getMonth();

    container.innerHTML = `
        <style>
            .yt-toolbar {
                display: flex;
                justify-content: space-between;
                align-items: center;
                gap: 12px;
                margin-bottom: 20px;
            }

            .yt-toolbar h2 {
                margin: 0;
                text-align: center;
                font-size: 19px;
            }

            .yt-arrow {
                background: var(--bleu-pale);
                color: var(--bleu-nuit);
                border: none;
                border-radius: 12px;
                width: 40px;
                height: 40px;
                flex-shrink: 0;
                font-size: 25px;
            }

            .yt-grid {
                display: grid;
                grid-template-columns: repeat(
                    3, minmax(0, 1fr)
                );
                gap: 16px;
            }

            .yt-month {
                overflow: hidden;
                background: white;
                border: 1px solid var(--bordure);
                border-radius: 16px;
                box-shadow: var(--ombre);
            }

            .yt-month h3 {
                margin: 0;
                padding: 12px;
                background: var(--bleu-pale);
                text-align: center;
                font-size: 16px;
            }

            .yt-days {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 8px;
                padding: 10px;
            }

            .yt-column {
                min-width: 0;
            }

            .yt-column-title {
                text-align: center;
                font-size: 11px;
                font-weight: 600;
                color: var(--texte-secondaire);
                margin: 5px 0 10px;
            }

            .yt-entry {
                position: relative;
                border-radius: 9px;
                background: var(--fond);
                border-left: 4px solid var(--entry-color);
                margin-bottom: 8px;
                overflow: hidden;
            }

            .yt-open {
                width: 100%;
                min-height: 100px;
                border: none;
                background: transparent;
                text-align: left;
                padding: 8px;
                color: var(--texte);
            }

            .yt-date {
                font-size: 11px;
                color: var(--texte-secondaire);
            }

            .yt-title {
                display: block;
                margin: 6px 0;
                font-size: 13px;
                font-weight: 600;
                overflow-wrap: anywhere;
            }

            .yt-empty {
                font-weight: normal;
                color: var(--texte-secondaire);
            }

            .yt-status {
                display: flex;
                align-items: center;
                gap: 4px;
                font-size: 10px;
            }

            .yt-status svg {
                width: 17px;
                height: 17px;
                flex-shrink: 0;
            }

            .yt-tasks {
                display: flex;
                justify-content: space-around;
                border-top: 1px solid var(--bordure);
                padding: 4px 2px;
            }

            .yt-task {
                background: transparent;
                border: none;
                border-radius: 8px;
                padding: 5px;
                display: flex;
                justify-content: center;
            }

            .yt-legend {
                display: flex;
                flex-wrap: wrap;
                justify-content: center;
                gap: 16px;
                margin-top: 20px;
                font-size: 11px;
            }

            .yt-legend span {
                display: flex;
                align-items: center;
                gap: 5px;
            }

            .yt-dialog {
                width: min(460px, calc(100% - 32px));
                max-height: 90dvh;
                padding: 22px;
                border: none;
                border-radius: 20px;
                background: white;
                color: var(--texte);
                overflow: auto;
            }

            .yt-dialog::backdrop {
                background: rgba(25, 61, 96, 0.4);
            }

            .yt-option {
                display: flex;
                align-items: center;
                gap: 10px;
                padding: 8px 0;
                cursor: pointer;
            }

            .yt-option input {
                width: 18px;
                height: 18px;
                accent-color: var(--bleu-soutenu);
            }

            .yt-edit-tasks {
                background: var(--fond);
                border-radius: 12px;
                padding: 12px;
                margin: 10px 0;
            }

            .yt-actions {
                display: flex;
                justify-content: flex-end;
                gap: 10px;
                margin-top: 20px;
            }

            .yt-mobile-title {
                display: none;
            }

            @media (max-width: 1050px) {
                .yt-grid {
                    grid-template-columns: repeat(
                        2, minmax(0, 1fr)
                    );
                }
            }

            @media (max-width: 700px) {
                .yt-grid {
                    grid-template-columns: 1fr;
                }

                .yt-month:not(.yt-current) {
                    display: none;
                }

                .yt-desktop-title {
                    display: none;
                }

                .yt-mobile-title {
                    display: inline;
                }

                .yt-title {
                    font-size: 14px;
                }

                .yt-task {
                    padding: 9px;
                }
            }
        </style>

        <section class="yt-page">

            <div class="yt-toolbar">
                <button class="yt-arrow"
                        data-direction="-1"
                        aria-label="Période précédente">‹</button>

                <h2 id="yt-period"></h2>

                <button class="yt-arrow"
                        data-direction="1"
                        aria-label="Période suivante">›</button>
            </div>

            <div class="yt-grid"></div>

            <div class="yt-legend">
                ${states.map(state => `
                    <span>
                        ${icon(state.icon, state.color)}
                        ${state.label}
                    </span>
                `).join("")}
            </div>

        </section>

        <dialog class="yt-dialog"></dialog>
    `;

    const grid = container.querySelector(".yt-grid");
    const period = container.querySelector("#yt-period");
    const dialog = container.querySelector(".yt-dialog");

    /* AFFICHAGE DES SIX MOIS */

    function draw() {

        const data = readData();
        const firstMonth = month < 6 ? 0 : 6;

        period.innerHTML = `
            <span class="yt-desktop-title">
                ${MONTHS[firstMonth]} –
                ${MONTHS[firstMonth + 5]} ${year}
            </span>
            <span class="yt-mobile-title">
                ${MONTHS[month]} ${year}
            </span>
        `;

        grid.innerHTML = "";

        for (let m = firstMonth; m < firstMonth + 6; m++) {

            const dates = youtubeDates(year, m);
           const weeks = new Map();

for (const date of dates) {

    const monday = new Date(date);

    monday.setDate(
        monday.getDate() -
        (monday.getDay() + 6) % 7
    );

    const key = monday.getTime();

    if (!weeks.has(key)) {
        weeks.set(key, {});
    }

    weeks.get(key)[date.getDay()] = date;
}

            const section = document.createElement("section");

            section.className =
                "yt-month" + (m === month ? " yt-current" : "");

            section.innerHTML = `
    <h3>${MONTHS[m]}</h3>

    <div class="yt-days"
         style="display:grid;
                grid-template-columns:repeat(2,minmax(0,1fr));
                align-items:stretch;">

        <div class="yt-column-title">MERCREDI</div>

        <div class="yt-column-title">SAMEDI</div>

        ${Array.from(weeks.values()).map(week =>

            [3, 6].map(day => `
                <div class="yt-column">
                    ${week[day]
                        ? entryHTML(week[day], data)
                        : ""}
                </div>
            `).join("")

        ).join("")}

    </div>
`;

            grid.appendChild(section);
        }
    }

    /* CASE D'UNE SÉANCE */

    function entryHTML(date, data) {

        const key = dateKey(date);

        const session =
            data.youtube[key] || emptySession();

        const state = states[session.status];

        const count = tasks.filter(
            task => session.montage[task.key]
        ).length;

        const partial =
            session.status === 2 && count > 0;

        const displayState = partial ? states[3] : state;

        return `
            <article class="yt-entry"
                     style="--entry-color:${displayState.color}">

                <button class="yt-open" data-date="${key}">

                    <span class="yt-date">
                        ${date.getDate()} ${MONTHS[date.getMonth()]}
                    </span>

                    <span class="yt-title ${session.title ? "" : "yt-empty"}">
                        ${escapeText(session.title || "+ Ajouter")}
                    </span>

                    ${session.title ? `
                        <span class="yt-status">
                            ${icon(displayState.icon, displayState.color)}
                            ${partial
                                ? `Montage ${count}/3`
                                : state.label}
                        </span>
                    ` : ""}

                </button>

                ${session.title && session.status >= 2 ? `
                    <div class="yt-tasks">
                        ${tasks.map(task => `
                            <button class="yt-task"
                                    data-task="${task.key}"
                                    data-date="${key}"
                                    title="${task.label}"
                                    aria-label="${task.label}"
                                    aria-pressed="${session.montage[task.key]}">
                                ${icon(
                                    task.icon,
                                    session.montage[task.key]
                                        ? "#193D60"
                                        : "#A6A7AD"
                                )}
                            </button>
                        `).join("")}
                    </div>
                ` : ""}

            </article>
        `;
    }

    /* OUVERTURE D'UNE FICHE */

    function openSession(key) {

        const session =
            readData().youtube[key] || emptySession();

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

                <h2>Ma séance</h2>

                <label for="yt-title">Séance proposée</label>

                <input id="yt-title"
                       placeholder="Step, marche active…"
                       value="${escapeText(session.title)}">

                <h3 style="margin:20px 0 8px">
                    Avancement
                </h3>

                ${states.map((state, index) => `
                    <label class="yt-option">
                        <input type="radio"
                               name="status"
                               value="${index}"
                               ${session.status === index
                                   ? "checked" : ""}>
                        ${icon(state.icon, state.color)}
                        ${state.label}
                    </label>
                `).join("")}

                <div class="yt-edit-tasks">

                    <strong>Détail du montage</strong>

                    ${tasks.map(task => `
                        <label class="yt-option">
                            <input type="checkbox"
                                   name="${task.key}"
                                   ${session.montage[task.key]
                                       ? "checked" : ""}>
                            ${icon(task.icon, "#38648D")}
                            ${task.label}
                        </label>
                    `).join("")}

                </div>

                <div class="yt-actions">
                    <button type="button"
                            class="btn-secondary"
                            id="yt-cancel">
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

        const checks = tasks.map(
            task => form.elements[task.key]
        );

        function syncTasks() {
            const status = Number(form.elements.status.value);

            checks.forEach(check => {
                check.disabled = status < 2;
            });
        }

        form.querySelectorAll('[name="status"]')
            .forEach(radio => {

                radio.addEventListener("change", () => {

                    const status = Number(radio.value);

                    checks.forEach(check => {
                        check.checked = status >= 3;
                    });

                    syncTasks();
                });
            });

        checks.forEach(check => {

            check.addEventListener("change", () => {

                const complete = checks.every(c => c.checked);

                const current = Number(
                    form.elements.status.value
                );

                form.elements.status.value = complete
                    ? String(current === 4 ? 4 : 3)
                    : "2";

                syncTasks();
            });
        });

        form.addEventListener("submit", event => {

            event.preventDefault();

            const title = form.querySelector("#yt-title")
                .value.trim();

            if (!title && session.title) {
                if (!confirm("Supprimer cette séance ?")) return;
            }

            try {

                updateData(data => {

                    if (!title) {
                        delete data.youtube[key];
                        return;
                    }

                    data.youtube[key] = {
                        title,
                        status: Number(form.elements.status.value),
                        montage: Object.fromEntries(
                            tasks.map(task => [
                                task.key,
                                form.elements[task.key].checked
                            ])
                        )
                    };
                });

                dialog.close();
                draw();

            } catch (error) {
                alert("Impossible d’enregistrer la séance.");
            }
        });

        dialog.querySelector("#yt-cancel")
            .addEventListener("click", () => dialog.close());

        syncTasks();
        dialog.showModal();
    }

    /* CLICS SUR LES SÉANCES */

    grid.addEventListener("click", event => {

        const button = event.target.closest("button");

        if (!button) return;

        const key = button.dataset.date;
        const task = button.dataset.task;

        if (task) {

            try {

                updateData(data => {

                    const session = data.youtube[key];

                    if (!session || session.status < 2) return;

                    session.montage[task] =
                        !session.montage[task];

                    const complete = tasks.every(
                        item => session.montage[item.key]
                    );

                    session.status = complete
                        ? (session.status === 4 ? 4 : 3)
                        : 2;
                });

                draw();

            } catch (error) {
                alert("Impossible d’enregistrer le montage.");
            }

        } else if (key) {

            openSession(key);
        }
    });

    /* NAVIGATION ENTRE LES PÉRIODES */

    container.querySelectorAll("[data-direction]")
        .forEach(button => {

            button.addEventListener("click", () => {

                const direction = Number(
                    button.dataset.direction
                );

                const mobile = window.matchMedia(
                    "(max-width: 700px)"
                ).matches;

                const step = mobile ? 1 : 6;

                const next = new Date(
                    year,
                    month + direction * step,
                    1
                );

                year = next.getFullYear();
                month = next.getMonth();

                draw();
            });
        });

    draw();
}
