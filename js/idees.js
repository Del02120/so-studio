
/* =====================================
   SO’STUDIO — MES IDÉES
   ===================================== */

const {
    readData,
    updateData
} = await import(
    `./data.js?v=${window.APP_VERSION}`
);

export function render(container) {

    let category = "YouTube";
    let filter = "Toutes";
    let editingId = null;

    container.innerHTML = `
        <style>

            .ideas-form {
                max-width: 720px;
                margin: 0 auto 24px;
            }

            .ideas-categories,
            .ideas-filters {
                display: flex;
                justify-content: center;
                flex-wrap: wrap;
                gap: 8px;
                margin-bottom: 16px;
            }

            .ideas-form textarea {
                min-height: 100px;
            }

            .ideas-actions {
                display: flex;
                align-items: center;
                justify-content: space-between;
                flex-wrap: wrap;
                gap: 8px;
                margin-top: 12px;
            }

            .ideas-dictation {
                font-size: 12px;
                color: var(--texte-secondaire);
            }

            .ideas-grid {
                display: grid;
                grid-template-columns: repeat(
                    3, minmax(0, 1fr)
                );
                gap: 16px;
            }

            .idea-note {
                display: flex;
                flex-direction: column;
                gap: 10px;
                min-width: 0;
                min-height: 165px;
                padding: 18px;
                border-radius: 12px;
                box-shadow: var(--ombre);
            }

            .idea-youtube {
                background: #F3DDE0;
            }

            .idea-reseaux {
                background: #EFEAE1;
            }

            .idea-category {
                font-size: 11px;
                font-weight: 600;
                letter-spacing: 1px;
                color: #53636E;
            }

            .idea-text {
                flex: 1;
                margin: 0;
                font-size: 15px;
                white-space: pre-wrap;
                overflow-wrap: anywhere;
            }

            .idea-tools {
                display: flex;
                justify-content: flex-end;
                gap: 8px;
            }

            .idea-tools button {
                background: transparent;
                border: none;
                border-radius: 8px;
                color: #53636E;
                padding: 8px;
            }

            .idea-tools button:hover {
                background: rgba(255,255,255,0.5);
            }

            .ideas-empty {
                grid-column: 1 / -1;
                text-align: center;
                color: var(--texte-secondaire);
                padding: 26px 10px;
            }

            @media (max-width: 1050px) {

                .ideas-grid {
                    grid-template-columns: repeat(
                        2, minmax(0, 1fr)
                    );
                }
            }

            @media (max-width: 400px) {

                .ideas-grid {
                    gap: 10px;
                }

                .idea-note {
                    padding: 12px;
                }

                .idea-text {
                    font-size: 14px;
                }
            }

        </style>

        <h2>Mes idées</h2>

        <form class="card ideas-form">

            <div class="ideas-categories">

                <button type="button"
                        class="btn-primary"
                        data-category="YouTube">
                    YouTube
                </button>

                <button type="button"
                        class="btn-secondary"
                        data-category="Réseaux">
                    Réseaux
                </button>

            </div>

            <textarea id="idea-input"
                      aria-label="Mon idée"
                      placeholder="Écris ou dicte ton idée…"
                      required></textarea>

            <div class="ideas-actions">

                <span class="ideas-dictation">
                    🎙️ Dictée du clavier
                </span>

                <div>

                    <button type="button"
                            class="btn-secondary"
                            id="idea-cancel"
                            hidden>
                        Annuler
                    </button>

                    <button type="submit"
                            class="btn-primary"
                            id="idea-save">
                        + Ajouter
                    </button>

                </div>

            </div>

        </form>

        <div class="ideas-filters">

            <button type="button"
                    class="btn-primary"
                    data-filter="Toutes">
                Toutes
            </button>

            <button type="button"
                    class="btn-secondary"
                    data-filter="YouTube">
                YouTube
            </button>

            <button type="button"
                    class="btn-secondary"
                    data-filter="Réseaux">
                Réseaux
            </button>

        </div>

        <div class="ideas-grid"></div>
    `;

    const form =
        container.querySelector(".ideas-form");

    const input =
        container.querySelector("#idea-input");

    const saveButton =
        container.querySelector("#idea-save");

    const cancelButton =
        container.querySelector("#idea-cancel");

    const grid =
        container.querySelector(".ideas-grid");

    const categoryButtons =
        container.querySelectorAll("[data-category]");

    const filterButtons =
        container.querySelectorAll("[data-filter]");

    /* PICTOGRAMMES */

    function icon(name) {

        const paths = {

            edit: `
                <path d="m16 3 5 5-12 12-6 1 1-6z"/>
                <path d="m14 5 5 5"/>
            `,

            delete: `
                <path d="M3 6h18M8 6V3h8v3"/>
                <path d="m5 6 1 15h12l1-15"/>
                <path d="M10 10v7M14 10v7"/>
            `
        };

        return `
            <svg width="20"
                 height="20"
                 viewBox="0 0 24 24"
                 fill="none"
                 stroke="currentColor"
                 stroke-width="1.7"
                 stroke-linecap="round"
                 stroke-linejoin="round"
                 aria-hidden="true">
                ${paths[name]}
            </svg>
        `;
    }

    /* BOUTONS DE CATÉGORIES */

    function updateCategoryButtons() {

        categoryButtons.forEach(button => {

            const active =
                button.dataset.category === category;

            button.className = active
                ? "btn-primary"
                : "btn-secondary";

            button.setAttribute(
                "aria-pressed",
                active
            );
        });
    }

    categoryButtons.forEach(button => {

        button.addEventListener("click", () => {

            category = button.dataset.category;

            updateCategoryButtons();
        });
    });

    /* FILTRES */

    function updateFilterButtons() {

        filterButtons.forEach(button => {

            const active =
                button.dataset.filter === filter;

            button.className = active
                ? "btn-primary"
                : "btn-secondary";

            button.setAttribute(
                "aria-pressed",
                active
            );
        });
    }

    filterButtons.forEach(button => {

        button.addEventListener("click", () => {

            filter = button.dataset.filter;

            draw();
        });
    });

    /* AFFICHAGE DES POST-ITS */

    function draw() {

        const data = readData();

        const ideas = data.idees.filter(idea =>
            filter === "Toutes" ||
            idea.category === filter
        );

        grid.innerHTML = "";

        updateFilterButtons();

        if (!ideas.length) {

            const empty = document.createElement("p");

            empty.className = "ideas-empty";

            empty.textContent =
                "Aucune idée enregistrée pour le moment.";

            grid.appendChild(empty);

            return;
        }

        for (const idea of ideas) {

            const note = document.createElement("article");

            note.className =
                "idea-note " +
                (idea.category === "YouTube"
                    ? "idea-youtube"
                    : "idea-reseaux");

            const label = document.createElement("span");

            label.className = "idea-category";
            label.textContent = idea.category;

            const text = document.createElement("p");

            text.className = "idea-text";
            text.textContent = idea.text;

            const tools = document.createElement("div");

            tools.className = "idea-tools";

            /* MODIFICATION */

            const editButton =
                document.createElement("button");

            editButton.type = "button";
            editButton.innerHTML = icon("edit");
            editButton.title = "Modifier";
            editButton.setAttribute(
                "aria-label",
                "Modifier cette idée"
            );

            editButton.addEventListener("click", () => {

                editingId = idea.id;
                category = idea.category;
                input.value = idea.text;

                saveButton.textContent = "Enregistrer";
                cancelButton.hidden = false;

                updateCategoryButtons();

                form.scrollIntoView({
                    behavior: "smooth",
                    block: "center"
                });

                input.focus();
            });

            /* SUPPRESSION */

            const deleteButton =
                document.createElement("button");

            deleteButton.type = "button";
            deleteButton.innerHTML = icon("delete");
            deleteButton.title = "Supprimer";
            deleteButton.setAttribute(
                "aria-label",
                "Supprimer cette idée"
            );

            deleteButton.addEventListener("click", () => {

                if (!confirm("Supprimer cette idée ?")) {
                    return;
                }

                try {

                    updateData(data => {

                        data.idees = data.idees.filter(
                            item => item.id !== idea.id
                        );
                    });

                    if (editingId === idea.id) {
                        resetForm();
                    }

                    draw();

                } catch (error) {

                    alert(
                        "Impossible de supprimer cette idée."
                    );
                }
            });

            tools.append(editButton, deleteButton);

            note.append(label, text, tools);

            grid.appendChild(note);
        }
    }

    /* RÉINITIALISATION DU FORMULAIRE */

    function resetForm() {

        editingId = null;

        input.value = "";

        saveButton.textContent = "+ Ajouter";

        cancelButton.hidden = true;
    }

    cancelButton.addEventListener(
        "click",
        resetForm
    );

    /* AJOUT OU MODIFICATION */

    form.addEventListener("submit", event => {

        event.preventDefault();

        const text = input.value.trim();

        if (!text) return;

        try {

            updateData(data => {

                if (editingId) {

                    const idea = data.idees.find(
                        item => item.id === editingId
                    );

                    if (idea) {

                        idea.text = text;
                        idea.category = category;
                    }

                } else {

                    data.idees.unshift({

                        id: crypto.randomUUID(),
                        category,
                        text
                    });
                }
            });

            if (filter !== "Toutes") {
                filter = category;
            }

            resetForm();

            draw();

        } catch (error) {

            alert("Impossible d’enregistrer cette idée.");
        }
    });

    updateCategoryButtons();
    draw();
}
