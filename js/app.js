
/* =====================================
   SO’STUDIO — NAVIGATION PRINCIPALE
   ===================================== */
let studioUser = null;
let studioSync = null;

const VERSION = window.APP_VERSION;

const content = document.getElementById("app-content");
const navigation = document.getElementById("bottom-nav");
const buttons = navigation.querySelectorAll("button");

/* PICTOGRAMMES */

const icons = {
    accueil: `
        <path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2H5
        a2 2 0 0 1-2-2z"/>
        <path d="M9 21V12h6v9"/>
    `,

    youtube: `
        <rect x="2" y="5" width="20"
              height="14" rx="4"/>
        <path d="m10 9 5 3-5 3z"/>
    `,

    reseaux: `
        <rect x="6" y="2" width="12"
              height="20" rx="3"/>
        <path d="M11 18h2"/>
    `,

    idees: `
        <path d="M9 18h6M10 22h4"/>
        <path d="M8 14a6 6 0 1 1 8 0
        c-1 1-1 2-1 2H9s0-1-1-2z"/>
    `,

    reglages: `
        <circle cx="12" cy="12" r="3"/>
        <path d="M12 2v3M12 19v3
        M2 12h3M19 12h3
        M5 5l2 2M17 17l2 2
        M5 19l2-2M17 7l2-2"/>
        <circle cx="12" cy="12" r="7"/>
    `
};

/* TITRES DES ONGLETS */

const pages = {
    accueil: "Accueil",
    youtube: "YouTube",
    reseaux: "Réseaux",
    idees: "Mes idées",
    reglages: "Réglages"
};

/* CRÉATION DES ICÔNES */

function createIcon(name) {
    return `
        <svg xmlns="http://www.w3.org/2000/svg"
             width="24"
             height="24"
             viewBox="0 0 24 24"
             fill="none"
             stroke="currentColor"
             stroke-width="1.7"
             stroke-linecap="round"
             stroke-linejoin="round"
             aria-hidden="true">
            ${icons[name] || ""}
        </svg>
    `;
}

/* INITIALISATION DE LA NAVIGATION */

buttons.forEach(button => {

    const page = button.dataset.page;
    const label = button.textContent.trim();

    button.innerHTML = `
        ${createIcon(page)}
        <span>${label}</span>
    `;

    button.addEventListener("click", () => {
        openPage(page);
    });

});

/* AFFICHAGE DES ONGLETS */

let navigationId = 0;

async function openPage(page, refresh = true) {
    if (!studioUser) return;
    if (refresh) await studioSync.syncNow();
    if (!Object.hasOwn(pages, page)) {
        page = "accueil";
    }

    const currentId = ++navigationId;

    buttons.forEach(button => {

        const active = button.dataset.page === page;

        button.classList.toggle("active", active);

        if (active) {
            button.setAttribute("aria-current", "page");
        } else {
            button.removeAttribute("aria-current");
        }
    });

    content.innerHTML = "<p>Chargement…</p>";

    window.scrollTo(0, 0);

    const container = document.createElement("div");

    try {

        const module = await import(
            `./${page}.js?v=${VERSION}`
        );

        await module.render(container);

        if (currentId !== navigationId) return;

        content.replaceChildren(container);

    } catch (error) {

        if (currentId !== navigationId) return;

        console.warn("Module indisponible :", page, error);

        content.innerHTML = `
            <section class="card">
                <h2>${pages[page]}</h2>
                <p>Cet espace n'est pas encore disponible.</p>
            </section>
        `;
    }
}

/* ACCÈS À LA NAVIGATION */

window.SoStudio = {
    version: VERSION,
    openPage: openPage
};

/* OUVERTURE DE L'APPLICATION */

async function startStudio() {
    const main = document.getElementById("app-content");
    const nav = document.getElementById("bottom-nav");

    nav.style.display = "none";

    main.innerHTML = "<p>Connexion à So’Studio…</p>";

    try {
        const { getStudioUser, renderLogin } = await import(
            "./auth.js?v=" + window.APP_VERSION
        );

        studioSync = await import(
    "./sync.js?v=" + window.APP_VERSION
);

async function enterStudio(user) {
    await studioSync.initializeSync(user);
    studioUser = user;
            nav.style.removeProperty("display");
            await openPage("accueil", false);
        }

        try {
            const user = await getStudioUser();

            if (user) {
                await enterStudio(user);
            } else {
                renderLogin(main, enterStudio);
            }
        } catch (error) {
            renderLogin(main, enterStudio);
            main.querySelector("#studio-message").textContent =
                error.message;
        }

    } catch (error) {
        console.error(error);
        main.textContent =
            "Connexion indisponible. Actualise la page.";
    }
}

startStudio();
