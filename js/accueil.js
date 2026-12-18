
/* =====================================
   SO’STUDIO — ACCUEIL
   ===================================== */

const { renderSyncIndicator } = await import(
    "./sync.js?v=" + window.APP_VERSION
);
const {
    readData,
    dateKey,
    youtubeDates,
    reseauxDates,
    MONTHS
} = await import(
    `./data.js?v=${window.APP_VERSION}`
);

/* PALETTE D'AVANCEMENT */

const colors = [
    "#A6A7AD",
    "#8CACC6",
    "#5C88AE",
    "#38648D",
    "#193D60"
];

/* PICTOGRAMMES */

function icon(name, color = "currentColor") {

    const paths = {

        youtube: `<rect x="2" y="5" width="20"
                        height="14" rx="4"/>
                  <path d="m10 9 5 3-5 3z"/>`,

        phone: `<rect x="6" y="2" width="12"
                      height="20" rx="3"/>
                <path d="M11 18h2"/>`,

        pencil: `<path d="m16 3 5 5-12 12-6 1 1-6z
                         M14 5l5 5"/>`,

        clipboard: `<rect x="5" y="4" width="14"
                          height="18" rx="2"/>
                    <rect x="8" y="2" width="8"
                          height="4" rx="1"/>
                    <path d="m8 13 3 3 5-6"/>`,

        video: `<rect x="2" y="5" width="14"
                      height="14" rx="2"/>
                <path d="m16 10 6-4v12l-6-4"/>`,

        clapper: `<rect x="3" y="9" width="18"
                        height="12" rx="2"/>
                  <path d="M3 9 2 4l18-3 1 5z
                           M7 3l4 4M14 2l4 4"/>`,

        check: `<circle cx="12" cy="12" r="9"/>
                <path d="m7 12 3 3 7-7"/>`,

        calendar: `<rect x="3" y="5" width="18"
                         height="16" rx="2"/>
                   <path d="M7 2v6M17 2v6M3 11h18"/>`
    };

    return `
        <svg width="23"
             height="23"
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

/* PROTECTION DU TEXTE */

function escapeText(value = "") {

    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
}

/* CALCUL DE L'AVANCEMENT YOUTUBE */

function youtubeProgress(session) {

    if (!session?.title) return 0;

    const status = Number(session.status);

    if (status === 2) {

        const completed = [
            "film",
            "miniature",
            "story"
        ].filter(task =>
            session.montage?.[task]
        ).length;

        return 2 + completed / 3;
    }

    return status;
}

/* CALCUL DES STATISTIQUES */

function getStats(data, year, month) {

    const youtube = youtubeDates(year, month)
        .map(date => data.youtube[dateKey(date)]);

    const reseaux = reseauxDates(year, month)
        .map(date => data.reseaux[dateKey(date)]);

    return {

        youtube: {

            title: "YouTube",
            icon: "youtube",
            page: "youtube",
            total: youtube.length,
            unit: "vidéos",

            percent: Math.round(
                youtube.reduce(
                    (sum, session) =>
                        sum + youtubeProgress(session), 0
                ) / (youtube.length * 4) * 100
            ),

            steps: [

                {
                    label: "Préparation",
                    icon: "clipboard",
                    color: colors[1],
                    count: youtube.filter(
                        v => v?.title && v.status >= 1
                    ).length
                },

                {
                    label: "Tournage",
                    icon: "video",
                    color: colors[2],
                    count: youtube.filter(
                        v => v?.title && v.status >= 2
                    ).length
                },

                {
                    label: "Montage",
                    icon: "clapper",
                    color: colors[3],
                    count: youtube.filter(
                        v => v?.title && v.status >= 3
                    ).length
                },

                {
                    label: "Publication",
                    icon: "check",
                    color: colors[4],
                    count: youtube.filter(
                        v => v?.title && v.status >= 4
                    ).length
                }
            ]
        },

        reseaux: {

            title: "Réseaux",
            icon: "phone",
            page: "reseaux",
            total: reseaux.length,
            unit: "contenus",

            percent: Math.round(
                reseaux.reduce(
                    (sum, post) =>
                        sum + (post?.title
                            ? Number(post.status)
                            : 0), 0
                ) / (reseaux.length * 2) * 100
            ),

            steps: [

                {
                    label: "Sujets définis",
                    icon: "pencil",
                    color: colors[0],
                    count: reseaux.filter(
                        v => v?.title
                    ).length
                },

                {
                    label: "Création",
                    icon: "clapper",
                    color: colors[3],
                    count: reseaux.filter(
                        v => v?.title && v.status >= 1
                    ).length
                },

                {
                    label: "Prêts à publier",
                    icon: "check",
                    color: colors[4],
                    count: reseaux.filter(
                        v => v?.title && v.status >= 2
                    ).length
                }
            ]
        }
    };
}

/* CAMEMBERT */

function donut(percent) {

    const radius = 48;
    const circumference = 2 * Math.PI * radius;

    return `
        <svg class="home-donut"
             viewBox="0 0 120 120"
             aria-label="${percent} pour cent d'avancement"
             role="img">

            <circle cx="60" cy="60" r="${radius}"
                    fill="none"
                    stroke="#E2ECF4"
                    stroke-width="12"/>

            <circle cx="60" cy="60" r="${radius}"
                    fill="none"
                    stroke="#38648D"
                    stroke-width="12"
                    stroke-linecap="round"
                    stroke-dasharray="${circumference}"
                    stroke-dashoffset="${
                        circumference *
                        (1 - percent / 100)
                    }"
                    transform="rotate(-90 60 60)"
                    opacity="${percent === 0 ? 0 : 1}"/>

            <text x="60" y="62"
                  text-anchor="middle"
                  font-size="27"
                  font-weight="700"
                  fill="#193D60">
                ${percent}%
            </text>

            <text x="60" y="77"
                  text-anchor="middle"
                  font-size="8"
                  fill="#666A70">
                AVANCEMENT
            </text>

        </svg>
    `;
}

/* CARTE D'AVANCEMENT */

function statCard(stats) {

    return `
        <button type="button"
                class="card home-card"
                data-open="${stats.page}">

            <span class="home-card-heading">

                ${icon(stats.icon, colors[4])}

                <strong>${stats.title}</strong>

                <span class="home-total">
                    ${stats.total} ${stats.unit}
                </span>

            </span>

            <span class="home-stat-body">

                ${donut(stats.percent)}

                <span class="home-steps">

                    ${stats.steps.map(step => `

                        <span class="home-step">

                            <span class="home-step-heading">

                                ${icon(step.icon, step.color)}

                                <span>${step.label}</span>

                                <strong>
                                    ${step.count}/${stats.total}
                                </strong>

                            </span>

                            <span class="home-progress">

                                <span style="
                                    width:${
                                        step.count /
                                        stats.total * 100
                                    }%;
                                    background:${step.color}
                                "></span>

                            </span>

                        </span>

                    `).join("")}

                </span>

            </span>

        </button>
    `;
}

/* SEMAINE EN COURS */

function getCurrentWeek() {

    const now = new Date();
    const monday = new Date(now);

    monday.setHours(12, 0, 0, 0);

    monday.setDate(
        now.getDate() -
        ((now.getDay() + 6) % 7)
    );

    const sunday = new Date(monday);

    sunday.setDate(monday.getDate() + 6);

    return { monday, sunday };
}

function getWeekPosts(data) {

    const { monday, sunday } = getCurrentWeek();

    const posts = [];

    for (let i = 0; i < 7; i++) {

        const date = new Date(monday);

        date.setDate(monday.getDate() + i);

        const key = dateKey(date);

        const youtube = data.youtube[key];
        const reseaux = data.reseaux[key];

        if (youtube?.title) {

            const count = [
                "film",
                "miniature",
                "story"
            ].filter(task =>
                youtube.montage?.[task]
            ).length;

            const partial =
                youtube.status === 2 && count > 0;

            posts.push({

                date,
                title: youtube.title,
                platform: "YouTube",
                icon: "youtube",

                stateIcon: partial
                    ? "clapper"
                    : [
                        "pencil",
                        "clipboard",
                        "video",
                        "clapper",
                        "check"
                    ][youtube.status],

                stateLabel: partial
                    ? "Montage en cours"
                    : [
                        "Envisagée",
                        "Préparée",
                        "Filmée",
                        "Montée",
                        "Publiée"
                    ][youtube.status],

                color: partial
                    ? colors[3]
                    : colors[youtube.status]
            });
        }

        if (reseaux?.title) {

            posts.push({

                date,
                title: reseaux.title,
                platform: "Réseaux",
                icon: "phone",

                stateIcon: [
                    "pencil",
                    "clapper",
                    "check"
                ][reseaux.status],

                stateLabel: [
                    "Envisagé",
                    "Créé",
                    "Prêt à publier"
                ][reseaux.status],

                color: [
                    colors[0],
                    colors[3],
                    colors[4]
                ][reseaux.status]
            });
        }
    }

    return { monday, sunday, posts };
}

/* AFFICHAGE PRINCIPAL */

export function render(container) {

    const now = new Date();

    let year = now.getFullYear();
    let month = now.getMonth();

    container.innerHTML = `
        <style>

            .home-toolbar {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 12px;
                margin-bottom: 22px;
            }

            .home-toolbar h2 {
                margin: 0;
                text-align: center;
                font-size: 20px;
            }

            .home-arrow {
                width: 40px;
                height: 40px;
                flex-shrink: 0;
                border: none;
                border-radius: 12px;
                background: var(--bleu-pale);
                color: var(--bleu-nuit);
                font-size: 25px;
            }

            .home-card {
                display: flex;
                flex-direction: column;
                gap: 20px;
                width: 100%;
                text-align: left;
                color: var(--texte);
                min-width: 0;
            }

            .home-card-heading {
                display: flex;
                align-items: center;
                gap: 8px;
                font-size: 19px;
            }

            .home-total {
                margin-left: auto;
                color: var(--texte-secondaire);
                font-weight: normal;
                font-size: 12px;
            }

            .home-stat-body {
                display: flex;
                align-items: center;
                gap: 18px;
                flex: 1;
            }

            .home-donut {
                width: 125px;
                flex-shrink: 0;
            }

            .home-steps {
                display: flex;
                flex-direction: column;
                gap: 12px;
                min-width: 0;
                flex: 1;
            }

            .home-step {
                display: flex;
                flex-direction: column;
                gap: 5px;
            }

            .home-step-heading {
                display: flex;
                align-items: center;
                gap: 5px;
                font-size: 12px;
            }

            .home-step-heading strong {
                margin-left: auto;
                font-size: 11px;
                white-space: nowrap;
            }

            .home-step-heading svg {
                width: 18px;
                height: 18px;
                flex-shrink: 0;
            }

            .home-progress {
                display: block;
                width: 100%;
                height: 7px;
                background: #E2ECF4;
                border-radius: 10px;
                overflow: hidden;
            }

            .home-progress > span {
                display: block;
                height: 100%;
                border-radius: 10px;
            }

            .home-week {
                margin-top: 24px;
            }

            .home-week-title {
                display: flex;
                align-items: center;
                gap: 8px;
                margin: 0;
            }

            .home-week-period {
                color: var(--texte-secondaire);
                font-size: 12px;
                margin: 8px 0 12px;
            }

            .home-week-row {
                display: flex;
                align-items: center;
                gap: 12px;
                padding: 14px 0;
                border-bottom: 1px solid var(--bordure);
            }

            .home-week-row:last-child {
                border-bottom: none;
            }

            .home-date {
                width: 65px;
                flex-shrink: 0;
                font-size: 12px;
                color: var(--texte-secondaire);
                font-weight: 600;
            }

            .home-post {
                flex: 1;
                min-width: 0;
                overflow-wrap: anywhere;
                font-size: 14px;
                font-weight: 500;
            }

            .home-post-icon {
                display: flex;
                align-items: center;
                gap: 6px;
            }

            .home-empty {
                color: var(--texte-secondaire);
                font-size: 13px;
            }

            @media (max-width: 1050px) {

                .home-stat-body {
                    gap: 10px;
                }

                .home-donut {
                    width: 100px;
                }
            }

            @media (max-width: 700px) {

                .home-card {
                    padding: 16px;
                    gap: 14px;
                }

                .home-donut {
                    width: 108px;
                }

                .home-week-row {
                    gap: 8px;
                }

                .home-date {
                    width: 48px;
                }

                .home-step-heading {
                    font-size: 11px;
                }
            }

        </style>

        <div class="home-toolbar">

            <button type="button"
                    class="home-arrow"
                    data-direction="-1"
                    aria-label="Mois précédent">‹</button>

            <h2 class="home-period"></h2>

            <button type="button"
                    class="home-arrow"
                    data-direction="1"
                    aria-label="Mois suivant">›</button>

        </div>

        <div class="grid-two home-stats"></div>

        <section class="card home-week"></section>
    `;

    const period =
        container.querySelector(".home-period");

    const stats =
        container.querySelector(".home-stats");

    const week =
        container.querySelector(".home-week");

    /* MISE À JOUR DE L'ACCUEIL */

    function draw() {

        const data = readData();

        period.textContent =
            `${MONTHS[month]} ${year}`;

        const values = getStats(data, year, month);

        stats.innerHTML =
            statCard(values.youtube) +
            statCard(values.reseaux);

        const current = getWeekPosts(data);

        const format = date =>
            date.toLocaleDateString("fr-FR", {
                day: "numeric",
                month: "long"
            });

        week.innerHTML = `
            <h3 class="home-week-title">

                ${icon("calendar", colors[3])}

                Cette semaine

            </h3>

            <p class="home-week-period">

                Du ${format(current.monday)}
                au ${format(current.sunday)}

            </p>

            ${current.posts.length

                ? current.posts.map(post => `

                    <div class="home-week-row">

                        <span class="home-date">

                            ${post.date.toLocaleDateString(
                                "fr-FR",
                                {
                                    weekday: "short",
                                    day: "numeric"
                                }
                            )}

                        </span>

                        <span class="home-post-icon"
                              title="${post.platform}">

                            ${icon(post.icon, colors[3])}

                        </span>

                        <span class="home-post">

                            ${escapeText(post.title)}

                        </span>

                        <span class="home-post-icon"
                              title="${post.stateLabel}"
                              role="img"
                              aria-label="${post.stateLabel}">

                            ${icon(
                                post.stateIcon,
                                post.color
                            )}

                        </span>

                    </div>

                `).join("")

                : `<p class="home-empty">
                       Aucun sujet renseigné pour cette semaine.
                   </p>`
            }
                `;

        /* INDICATEUR DE SYNCHRONISATION */

        let indicator = container.querySelector(
            "#studio-sync-indicator"
        );

        if (!indicator) {
            indicator = document.createElement("p");

            indicator.id = "studio-sync-indicator";
            indicator.setAttribute("role", "status");

            indicator.style.cssText = `
                text-align:center;
                font-size:11px;
                margin:8px 0 0;
            `;

            week.after(indicator);
        }

        renderSyncIndicator(indicator);
    }

    /* NAVIGATION MENSUELLE */

    container.querySelectorAll("[data-direction]")
        .forEach(button => {

            button.addEventListener("click", () => {

                const direction =
                    Number(button.dataset.direction);

                const next =
                    new Date(year, month + direction, 1);

                year = next.getFullYear();
                month = next.getMonth();

                draw();
            });
        });

    /* ACCÈS AUX ONGLETS */

    stats.addEventListener("click", event => {

        const button = event.target.closest("[data-open]");

        if (button) {

            window.SoStudio.openPage(
                button.dataset.open
            );
        }
    });

    draw();
}
