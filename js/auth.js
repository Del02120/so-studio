const { supabase } = await import(
    "./supabase.js?v=" + window.APP_VERSION
);

async function checkAccess() {
    const { data, error } = await supabase.rpc(
        "sostudio_can_access"
    );

    if (error) {
        throw new Error("Impossible de vérifier ton accès.");
    }

    if (data !== true) {
        await supabase.auth.signOut({ scope: "local" });
        throw new Error("Cet espace est réservé à Anne-Sophie.");
    }
}

export async function getStudioUser() {
    const { data, error } = await supabase.auth.getSession();

    if (error) throw error;
    if (!data.session) return null;

    const result = await supabase.auth.getUser();

    if (result.error) throw result.error;

    await checkAccess();

    return result.data.user;
}

export function renderLogin(container, onLogin) {
    container.innerHTML = `
        <div class="card" style="
            max-width:380px;
            margin:30px auto;
            padding:25px;
        ">
            <div style="
                text-align:center;
                font-size:32px;
                margin-bottom:12px;
            ">🔐</div>

            <h2 style="text-align:center;">
                Mon espace de création
            </h2>

            <p style="text-align:center;color:#757575;">
                Bienvenue dans ton studio personnel.
            </p>

            <form id="studio-login" style="
                display:grid;
                gap:12px;
                margin-top:25px;
            ">
                <label for="studio-email">Adresse mail</label>

                <input id="studio-email"
                    type="email"
                    autocomplete="email"
                    required>

                <label for="studio-password">Mot de passe</label>

                <input id="studio-password"
                    type="password"
                    autocomplete="current-password"
                    required>

                <button class="btn-primary" type="submit">
                    Se connecter
                </button>

                <p id="studio-message"
                    aria-live="polite"
                    style="color:#B45D65;text-align:center;">
                </p>
            </form>
        </div>
    `;

    const form = container.querySelector("#studio-login");
    const button = form.querySelector("button");
    const message = form.querySelector("#studio-message");

    form.addEventListener("submit", async (event) => {
        event.preventDefault();

        button.disabled = true;
        button.textContent = "Connexion…";
        message.textContent = "";

        try {
            const { data, error } =
                await supabase.auth.signInWithPassword({
                    email: form.querySelector("#studio-email").value.trim(),
                    password: form.querySelector("#studio-password").value
                });

            if (error) {
                throw new Error(
                    "Adresse mail ou mot de passe incorrect, ou connexion indisponible."
                );
            }

            await checkAccess();
            await onLogin(data.user);

        } catch (error) {
            message.textContent = error.message;
        } finally {
            button.disabled = false;
            button.textContent = "Se connecter";
        }
    });
}

export async function logoutStudio() {
    return supabase.auth.signOut({
        scope: "local"
    });
}
