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
