/* =====================================
   SO’STUDIO — SYNCHRONISATION
   ===================================== */

const { supabase } = await import(
    "./supabase.js?v=" + window.APP_VERSION
);

const TABLE = "sostudio_documents";

let ownerId = null;

let state = {
    base: {},
    pending: {}
};

/* CACHE LOCAL PERSONNEL */

function storageKey() {
    return "sostudio_sync_v1_" + ownerId;
}

function saveState(next) {
    localStorage.setItem(
        storageKey(),
        JSON.stringify(next)
    );

    state = next;
}

function initializeLocal(user) {
    ownerId = user.id;

    const saved = localStorage.getItem(storageKey());

    state = saved
        ? JSON.parse(saved)
        : { base: {}, pending: {} };
}

/* IDENTIFICATION DES DOCUMENTS */

function documentId(kind, key) {
    return JSON.stringify([kind, key]);
}

function stable(value) {
    if (Array.isArray(value)) {
        return value.map(stable);
    }

    if (value && typeof value === "object") {
        return Object.fromEntries(
            Object.keys(value).sort().map(
                key => [key, stable(value[key])]
            )
        );
    }

    return value;
}

function same(a, b) {
    return JSON.stringify(stable(a)) ===
           JSON.stringify(stable(b));
}

/* TRANSFORMATION DES DONNÉES */

function packData(data) {
    const documents = {};

    function add(kind, key, value) {
        documents[documentId(kind, key)] = {
            kind: kind,
            doc_key: key,
            payload: { value: value }
        };
    }

    Object.entries(data.youtube).forEach(
        ([key, value]) => add("youtube", key, value)
    );

    Object.entries(data.reseaux).forEach(
        ([key, value]) => add("reseaux", key, value)
    );

    add("idees", "liste", data.idees);
    add("reglages", "principal", data.reglages);

    return documents;
}

/* LECTURE DU CACHE */

export function readSyncedData() {
    const data = {
        youtube: {},
        reseaux: {},
        idees: [],
        reglages: { couleurs: {} }
    };

    const documents = {
        ...state.base,
        ...state.pending
    };

    Object.values(documents).forEach(doc => {
        if (doc.payload.deleted) return;

        const value = doc.payload.value;

        if (doc.kind === "youtube") {
            data.youtube[doc.doc_key] = value;
        }

        if (doc.kind === "reseaux") {
            data.reseaux[doc.doc_key] = value;
        }

        if (doc.kind === "idees") {
            data.idees = value;
        }

        if (doc.kind === "reglages") {
            data.reglages = value;
        }
    });

    return structuredClone(data);
}
/* ENREGISTREMENT DES MODIFICATIONS */

export function writeSyncedData(data) {
    if (!ownerId) {
        throw new Error("Synchronisation non initialisée.");
    }

    const before = packData(readSyncedData());
    const after = packData(data);

    const pending = { ...state.pending };

    const keys = new Set([
        ...Object.keys(before),
        ...Object.keys(after)
    ]);

    let changed = false;

    for (const id of keys) {
        if (same(before[id], after[id])) continue;

        const doc = after[id] || {
            kind: before[id].kind,
            doc_key: before[id].doc_key,
            payload: { deleted: true }
        };

        pending[id] = {
            ...doc,
            expected: pending[id]?.expected ??
                Number(state.base[id]?.revision || 0),
            stamp: crypto.randomUUID()
        };

        changed = true;
    }

    if (changed) {
        saveState({ ...state, pending });

        if (running) {
            running.then(() => syncNow());
        } else {
            syncNow();
        }
    }

    return data;
}

/* RÉCUPÉRATION DEPUIS SUPABASE */

async function pullRemote() {
    const base = {};
    let offset = 0;

    while (true) {
        const { data, error } = await supabase
            .from(TABLE)
            .select("kind,doc_key,payload,revision")
            .eq("owner_id", ownerId)
            .order("kind")
            .order("doc_key")
            .range(offset, offset + 99);

        if (error) throw error;

        for (const doc of data) {
            base[documentId(doc.kind, doc.doc_key)] = doc;
        }

        if (data.length < 100) break;

        offset += 100;
    }

    saveState({ ...state, base });
}

/* CONFIRMATION DES ENREGISTREMENTS */

function acknowledge(id, entry, row) {
    const base = { ...state.base };
    const pending = { ...state.pending };

    if (row) {
        base[id] = row;
    } else {
        delete base[id];
    }

    if (pending[id]?.stamp === entry.stamp) {
        delete pending[id];
    } else if (pending[id]) {
        pending[id] = {
            ...pending[id],
            expected: Number(row?.revision || 0)
        };
    }

    saveState({ base, pending });
}

/* ENVOI VERS SUPABASE */

async function performSync() {
    await pullRemote();

    let attempted = false;

    for (const id of Object.keys(state.pending)) {
        const entry = state.pending[id];
        const remote = state.base[id];

        if (!entry) continue;

        if (
            same(remote?.payload, entry.payload) ||
            (!remote && entry.payload.deleted)
        ) {
            acknowledge(id, entry, remote);
            continue;
        }

        const revision = Number(remote?.revision || 0);

        if (revision !== entry.expected) continue;

        const values = {
            owner_id: ownerId,
            kind: entry.kind,
            doc_key: entry.doc_key,
            payload: entry.payload,
            revision: revision + 1,
            updated_at: new Date().toISOString()
        };

        attempted = true;

        let result;

        if (!remote) {
            result = await supabase
                .from(TABLE)
                .insert(values)
                .select("kind,doc_key,payload,revision")
                .single();
        } else {
            result = await supabase
                .from(TABLE)
                .update(values)
                .eq("owner_id", ownerId)
                .eq("kind", entry.kind)
                .eq("doc_key", entry.doc_key)
                .eq("revision", revision)
                .select("kind,doc_key,payload,revision")
                .maybeSingle();
        }

        if (result.error) {
            if (result.error.code === "23505") continue;
            throw result.error;
        }

        if (result.data) {
            acknowledge(id, entry, result.data);
        }
    }

    if (attempted) await pullRemote();

    return Object.keys(state.pending).length === 0;
}

/* ÉTAT DE LA SYNCHRONISATION */

let running = null;
let lastError = null;

export function getSyncStatus() {
    const entries = Object.entries(state.pending);

    return {
        running: Boolean(running),
        pending: entries.length,
        conflicts: entries.filter(([id, entry]) =>
            Number(state.base[id]?.revision || 0) !==
            entry.expected
        ).length,
        error: lastError
    };
}

function publishStatus() {
    window.dispatchEvent(
        new CustomEvent("sostudio-sync-status", {
            detail: getSyncStatus()
        })
    );
}

export function syncNow() {
    if (!ownerId) return Promise.resolve(false);

    if (running) return running;

    lastError = null;

    running = performSync()
        .catch(error => {
            console.error("SoStudio sync :", error);
            lastError = "Synchronisation indisponible.";
            return false;
        })
        .finally(() => {
            running = null;
            publishStatus();
        });

    publishStatus();

    return running;
}

/* INITIALISATION */

export async function initializeSync(user) {
    initializeLocal(user);

    const hasCache = Boolean(
        localStorage.getItem(storageKey())
    );

    const ok = await syncNow();

    if (!ok && !hasCache) {
        throw new Error(
            "Impossible de récupérer tes données."
        );
    }
}
/* INDICATEUR DE SYNCHRONISATION */

export function renderSyncIndicator(element) {
    const status = getSyncStatus();

    let label = "✓ Données synchronisées";
    let color = "#638774";

    if (status.running) {
        label = "↻ Synchronisation en cours…";
        color = "#5C88AE";
    } else if (status.conflicts) {
        label = "⚠ Conflit de synchronisation";
        color = "#B45D65";
    } else if (status.pending || status.error) {
        label = "☁ Synchronisation en attente";
        color = "#A17D38";
    }

    element.textContent = label;
    element.style.color = color;
}

/* ACTUALISATION DE L'INDICATEUR */

window.addEventListener("sostudio-sync-status", () => {
    const indicator = document.getElementById(
        "studio-sync-indicator"
    );

    if (indicator) renderSyncIndicator(indicator);
});

/* REPRISE AUTOMATIQUE DE LA SYNCHRONISATION */

window.addEventListener("online", () => {
    if (ownerId) syncNow();
});

setInterval(() => {
    const status = getSyncStatus();

    if (
        ownerId &&
        navigator.onLine &&
        !status.running &&
        status.pending > status.conflicts
    ) {
        syncNow();
    }
}, 30000);
/* GESTION DES CONFLITS */

export function getSyncConflicts() {
    return Object.entries(state.pending)
        .filter(([id, entry]) =>
            Number(state.base[id]?.revision || 0) !==
            entry.expected
        )
        .map(([id, entry]) => ({
            id: id,
            kind: entry.kind,
            key: entry.doc_key,
            local: entry.payload,
            remote: state.base[id]?.payload || {
                deleted: true
            },
            revision: Number(state.base[id]?.revision || 0),
            stamp: entry.stamp
        }));
}

export async function resolveSyncConflict(conflict, choice) {
    await syncNow();

    if (lastError) {
        throw new Error("Connexion nécessaire.");
    }

    const entry = state.pending[conflict.id];

    if (!entry) return;

    const revision = Number(
        state.base[conflict.id]?.revision || 0
    );

    if (
        revision !== conflict.revision ||
        entry.stamp !== conflict.stamp
    ) {
        throw new Error(
            "Le contenu a encore été modifié. Vérifie les deux versions."
        );
    }

    const pending = { ...state.pending };

    if (choice === "remote") {
        delete pending[conflict.id];
    } else if (choice === "local") {
        pending[conflict.id] = {
            ...entry,
            expected: revision,
            stamp: crypto.randomUUID()
        };
    } else {
        return;
    }

    saveState({ ...state, pending });

    publishStatus();

    await syncNow();
}
