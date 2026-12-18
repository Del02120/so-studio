/* =====================================
   SO’STUDIO — GESTION DES COUVERTURES
   ===================================== */

const { supabase } = await import(
    "./supabase.js?v=" + window.APP_VERSION
);

const BUCKET = "sostudio-covers";
const MAX_SIZE = 125000;

const folders = new Map();

/* CONVERSION DES IMAGES */

function blobToDataURL(blob) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error);

        reader.readAsDataURL(blob);
    });
}

/* COMPRESSION AUTOMATIQUE */

export async function compressCover(file) {
    const url = URL.createObjectURL(file);

    try {
        const img = new Image();

        await new Promise((resolve, reject) => {
            img.onload = resolve;
            img.onerror = reject;
            img.src = url;
        });

        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");

        let scale = Math.min(
            1,
            1600 / Math.max(img.width, img.height)
        );

        while (true) {
            canvas.width = Math.max(
                1, Math.round(img.width * scale)
            );

            canvas.height = Math.max(
                1, Math.round(img.height * scale)
            );

            ctx.fillStyle = "#FFFFFF";
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            ctx.drawImage(
                img, 0, 0, canvas.width, canvas.height
            );

            for (const quality of [0.88, 0.78, 0.68, 0.58, 0.48]) {
                const blob = await new Promise(resolve =>
                    canvas.toBlob(resolve, "image/jpeg", quality)
                );

                if (blob && blob.size <= MAX_SIZE) {
                    return blobToDataURL(blob);
                }
            }

            if (Math.max(canvas.width, canvas.height) <= 320) {
                throw new Error("Compression impossible.");
            }

            scale *= 0.82;
        }
    } finally {
        URL.revokeObjectURL(url);
    }
}

/* EMPLACEMENT PRIVÉ */

async function coverLocation(key) {
    const { data, error } = await supabase.auth.getSession();

    if (error || !data.session) {
        throw new Error("Connexion nécessaire.");
    }

    const folder =
        data.session.user.id + "/" + key.slice(0, 7);

    const filename = key + ".jpg";

    return {
        folder,
        filename,
        path: folder + "/" + filename
    };
}

/* LISTE DES COUVERTURES DU MOIS */

async function listCovers(folder) {
    const cached = folders.get(folder);

    if (cached && Date.now() - cached.at < 3000) {
        return cached.promise;
    }

    const promise = (async () => {
        const { data, error } = await supabase.storage
            .from(BUCKET)
            .list(folder, { limit: 100 });

        if (error) throw error;

        return data;
    })();

    folders.set(folder, {
        at: Date.now(),
        promise
    });

    try {
        return await promise;
    } catch (error) {
        folders.delete(folder);
        throw error;
    }
}

/* LECTURE */

export async function getRemoteCover(key) {
    const { folder, filename, path } =
        await coverLocation(key);

    const files = await listCovers(folder);

    const file = files.find(item => item.name === filename);

    if (!file) return "";

    const { data, error } = await supabase.storage
        .from(BUCKET)
        .download(
            path,
            { cacheNonce: file.updated_at || Date.now() },
            { cache: "no-store" }
        );

    if (error) throw error;

    return blobToDataURL(data);
}

/* ENREGISTREMENT ET SUPPRESSION */

export async function saveRemoteCover(key, image, overwrite = true) {
    const { folder, path } = await coverLocation(key);

    let result;

    if (image) {
        const blob = await fetch(image).then(
            response => response.blob()
        );

        if (blob.size > MAX_SIZE || blob.type !== "image/jpeg") {
            throw new Error("Format de couverture non conforme.");
        }

        result = await supabase.storage
            .from(BUCKET)
            .upload(path, blob, {
               upsert: overwrite,
                contentType: "image/jpeg",
                cacheControl: "0"
            });
    } else {
        result = await supabase.storage
            .from(BUCKET)
            .remove([path]);
    }

    if (result.error) throw result.error;

    folders.delete(folder);
}
/* INVENTAIRE DES COUVERTURES */

export async function listCoverKeys() {
    const { data, error } = await supabase.auth.getSession();

    if (error || !data.session) {
        throw new Error("Connexion nécessaire.");
    }

    const root = data.session.user.id;

    const { data: months, error: listError } =
        await supabase.storage
            .from(BUCKET)
            .list(root, { limit: 100 });

    if (listError) throw listError;

    const keys = [];

    for (const month of months) {
        if (!/^\d{4}-\d{2}$/.test(month.name)) continue;

        const files = await listCovers(
            root + "/" + month.name
        );

        for (const file of files) {
            if (/^\d{4}-\d{2}-\d{2}\.jpg$/.test(file.name)) {
                keys.push(file.name.replace(".jpg", ""));
            }
        }
    }

    return keys.sort();
}
