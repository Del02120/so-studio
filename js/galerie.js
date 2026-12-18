
/* =====================================
   SO’STUDIO — GALERIE DES COUVERTURES
   ===================================== */

const {
    dateKey,
    reseauxDates
} = await import(
    `./data.js?v=${window.APP_VERSION}`
);

/* AFFICHAGE DE LA GALERIE */

export async function renderGallery(
    container,
    { year, month, data, getCover, onOpen }
) {

    container.innerHTML = `
        <style>

            .gal-week {
                margin-bottom: 22px;
            }

            .gal-week-label {
                font-size: 13px;
                font-weight: 600;
                color: var(--texte-secondaire);
                margin-bottom: 8px;
            }

            .gal-grid {
                display: grid;
                grid-template-columns: repeat(
                    3, minmax(0, 1fr)
                );
                gap: 12px;
            }

            .gal-card {
                display: flex;
                flex-direction: column;
                padding: 0;
                overflow: hidden;
                border: 1px solid var(--bordure);
                border-radius: 12px;
                background: white;
                color: var(--texte);
                min-width: 0;
            }

            .gal-date {
                background: var(
                    --rs-month-color, #5C88AE
                );
                color: var(
                    --rs-month-text, #FFFFFF
                );
                text-align: center;
                font-weight: 700;
                padding: 8px 4px;
                font-size: 14px;
                width: 100%;
            }

            .gal-image {
                display: flex;
                align-items: center;
                justify-content: center;
                aspect-ratio: 9 / 16;
                width: 100%;
                background: var(--fond);
                overflow: hidden;
                padding: 4px;
                font-size: 12px;
                color: var(--texte-secondaire);
                text-align: center;
            }

            .gal-image img {
                width: 100%;
                height: 100%;
                display: block;
                object-fit: contain;
            }

            .gal-title {
                padding: 9px;
                font-size: 13px;
                text-align: center;
                overflow-wrap: anywhere;
            }

            @media (max-width: 700px) {

                .gal-grid {
                    gap: 6px;
                }

                .gal-date,
                .gal-title {
                    font-size: 11px;
                }

                .gal-image {
                    font-size: 10px;
                }
            }

        </style>

        <div class="gal-content"></div>
    `;

    const content =
        container.querySelector(".gal-content");

    const dates = reseauxDates(year, month);

    const weeks = new Map();

    for (const date of dates) {

        const monday = new Date(date);

        monday.setDate(
            date.getDate() -
            ((date.getDay() + 6) % 7)
        );

        const key = dateKey(monday);

        if (!weeks.has(key)) {
            weeks.set(key, []);
        }

        weeks.get(key).push(date);
    }

    /* CRÉATION DES SEMAINES */

    for (const [weekKey, weekDates] of weeks) {

        const monday = new Date(
            weekKey + "T12:00:00"
        );

        const sunday = new Date(monday);

        sunday.setDate(monday.getDate() + 6);

        const format = date =>
            date.toLocaleDateString("fr-FR", {
                day: "numeric",
                month: "short"
            });

        const section = document.createElement("section");

        section.className = "gal-week";

        const label = document.createElement("div");

        label.className = "gal-week-label";

        label.textContent =
            `Du ${format(monday)} au ${format(sunday)}`;

        section.appendChild(label);

        const grid = document.createElement("div");

        grid.className = "gal-grid";

        section.appendChild(grid);

        content.appendChild(section);

        /* MARDI, JEUDI ET SAMEDI */

        for (const day of [2, 4, 6]) {

            const date = weekDates.find(
                d => d.getDay() === day
            );

            if (!date) {

                grid.appendChild(
                    document.createElement("div")
                );

                continue;
            }

            const key = dateKey(date);

            const post = data.reseaux[key];

            const card = document.createElement("button");

            card.type = "button";
            card.className = "gal-card";

            const dateLabel = document.createElement("span");

            dateLabel.className = "gal-date";

            const dayText = date.toLocaleDateString(
                "fr-FR",
                {
                    weekday: "long",
                    day: "numeric"
                }
            );

            dateLabel.textContent =
                dayText.charAt(0).toUpperCase() +
                dayText.slice(1);

            const image = document.createElement("div");

            image.className = "gal-image";
            image.textContent = "Chargement…";

            const title = document.createElement("span");

            title.className = "gal-title";
            title.textContent = post?.title || "À définir";

            card.append(dateLabel, image, title);

            card.addEventListener("click", () => {
                onOpen(key);
            });

            grid.appendChild(card);

            /* RÉCUPÉRATION DE LA COUVERTURE */

            getCover(key).then(cover => {

                image.textContent = "";

                if (cover) {

                    const img = document.createElement("img");

                    img.src = cover;
                    img.alt = post?.title || "Couverture";

                    image.appendChild(img);

                } else {

                    image.textContent = "Pas encore de couverture";
                }

            }).catch(() => {

                image.textContent = "Couverture indisponible";
            });
        }
    }
}
