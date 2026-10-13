const API_KEY = "a0e181fde6a0b7d8cbc52364daaf6d6b";
const BASE_URL = "https://api.themoviedb.org/3";
const IMG_URL = "https://image.tmdb.org/t/p/";
const LANG = "fr-FR";

const params = new URLSearchParams(window.location.search);
const filmId = params.get("id");

function getUtilisateurConnecte() {
    return JSON.parse(sessionStorage.getItem("utilisateur_connecte") || "null");
}

// ── CHARGEMENT DU FILM ──
async function chargerFilm() {
    const response = await fetch(`${BASE_URL}/movie/${filmId}?api_key=${API_KEY}&language=${LANG}`);
    const film = await response.json();

    document.title = `Cineclub - ${film.title}`;

    if (film.backdrop_path) {
        document.getElementById("film-backdrop").style.backgroundImage =
            `url(${IMG_URL}w1280${film.backdrop_path})`;
    }

    document.getElementById("film-poster").src = film.poster_path
        ? `${IMG_URL}w500${film.poster_path}`
        : "https://via.placeholder.com/280x420?text=Pas+d%27image";
    document.getElementById("film-poster").alt = film.title;
    document.getElementById("film-titre").textContent = film.title;
    document.getElementById("film-tagline").textContent = film.tagline || "";
    document.getElementById("film-date").textContent = film.release_date
        ? new Date(film.release_date).getFullYear()
        : "Date inconnue";
    document.getElementById("film-duree").textContent = film.runtime ? `${film.runtime} min` : "";
    document.getElementById("film-note-tmdb").textContent = film.vote_average
        ? `⭐ ${film.vote_average.toFixed(1)} / 10`
        : "";
    document.getElementById("film-synopsis").textContent = film.overview || "Aucun synopsis disponible.";

    const genresDiv = document.getElementById("film-genres");
    film.genres.forEach(genre => {
        const tag = document.createElement("span");
        tag.classList.add("genre-tag");
        tag.textContent = genre.name;
        genresDiv.appendChild(tag);
    });
}

// ── SYSTÈME D'ÉTOILES ──
const etoiles = document.querySelectorAll(".etoile");
let noteActuelle = 0;

function mettreAJourEtoiles(valeur) {
    etoiles.forEach(e => {
        parseInt(e.dataset.valeur) <= valeur
            ? e.classList.add("active")
            : e.classList.remove("active");
    });
}

etoiles.forEach(etoile => {
    etoile.addEventListener("mouseover", () => {
        etoiles.forEach(e => e.classList.remove("survol"));
        const valeur = parseInt(etoile.dataset.valeur);
        etoiles.forEach(e => {
            if (parseInt(e.dataset.valeur) <= valeur) e.classList.add("survol");
        });
    });

    etoile.addEventListener("mouseout", () => {
        etoiles.forEach(e => e.classList.remove("survol"));
    });

    etoile.addEventListener("click", async () => {
        noteActuelle = parseInt(etoile.dataset.valeur);
        mettreAJourEtoiles(noteActuelle);
        const utilisateur = getUtilisateurConnecte();
        if (!utilisateur) return;
        try {
            await fetch(`/api/users/${utilisateur.id}/notes`, {
                method: "POST",
                headers: authHeaders(),
                body: JSON.stringify({ film_id: filmId, note: noteActuelle })
            });
        } catch (err) {
            console.error("Erreur sauvegarde note :", err);
        }
    });
});

async function chargerNoteExistante() {
    const utilisateur = getUtilisateurConnecte();
    if (!utilisateur) return;
    try {
        const response = await fetch(`/api/users/${utilisateur.id}/notes/${filmId}`, {
            headers: authHeaders()
        });
        if (response.ok) {
            const data = await response.json();
            if (data.note) {
                noteActuelle = data.note;
                mettreAJourEtoiles(noteActuelle);
            }
        }
    } catch (err) {
        console.error("Erreur chargement note :", err);
    }
}

// ── LISTES ──
async function chargerListes() {
    const utilisateur = getUtilisateurConnecte();
    if (!utilisateur) return;
    try {
        const response = await fetch(`/api/users/${utilisateur.id}/listes`, {
            headers: authHeaders()
        });
        const listes = await response.json();
        const select = document.getElementById("select-liste");
        const listeExistante = document.getElementById("liste-existante");
        select.innerHTML = '<option value="">-- Choisir une liste --</option>';
        listes.forEach(liste => {
            const option = document.createElement("option");
            option.value = liste.id;
            option.textContent = liste.nom;
            select.appendChild(option);
        });
        listeExistante.style.display = listes.length > 0 ? "flex" : "none";
    } catch (err) {
        console.error("Erreur chargement listes :", err);
    }
}

document.getElementById("btn-ajouter-liste").addEventListener("click", async () => {
    const listeId = document.getElementById("select-liste").value;
    const message = document.getElementById("liste-message");
    const utilisateur = getUtilisateurConnecte();
    if (!listeId) { message.textContent = "Veuillez choisir une liste."; return; }
    try {
        await fetch(`/api/users/${utilisateur.id}/listes/${listeId}/films`, {
            method: "POST",
            headers: authHeaders(),
            body: JSON.stringify({ film_id: filmId })
        });
        message.textContent = "Film ajouté à la liste !";
    } catch (err) {
        console.error("Erreur ajout film :", err);
    }
});

document.getElementById("btn-nouvelle-liste").addEventListener("click", () => {
    document.getElementById("nouvelle-liste-form").classList.toggle("hidden");
});

document.getElementById("btn-confirmer-liste").addEventListener("click", async () => {
    const nom = document.getElementById("input-nouvelle-liste").value.trim();
    const message = document.getElementById("liste-message");
    const utilisateur = getUtilisateurConnecte();
    if (!nom) { message.textContent = "Veuillez entrer un nom de liste."; return; }
    try {
        const response = await fetch(`/api/users/${utilisateur.id}/listes`, {
            method: "POST",
            headers: authHeaders(),
            body: JSON.stringify({ nom, film_id: filmId })
        });
        const data = await response.json();
        await chargerListes();
        document.getElementById("select-liste").value = data.liste.id;
        document.getElementById("nouvelle-liste-form").classList.add("hidden");
        document.getElementById("input-nouvelle-liste").value = "";
        message.textContent = `Liste "${nom}" créée et film ajouté !`;
    } catch (err) {
        console.error("Erreur création liste :", err);
    }
});

// ── CRITIQUES ──
async function chargerCritiques() {
    const utilisateur = getUtilisateurConnecte();
    const listeCritiques = document.getElementById("liste-avis");
    const textarea = document.getElementById("avis-textarea");
    const btnSupprimer = document.getElementById("btn-supprimer-avis");
    const btnPublier = document.getElementById("btn-publier-avis");

    btnPublier.textContent = "Publier";
    btnSupprimer.classList.add("hidden");
    textarea.value = "";

    try {
        const response = await fetch(`/api/users/films/${filmId}/critiques`);

        if (!response.ok || !response.headers.get("content-type")?.includes("application/json")) {
            console.error("Réponse inattendue :", response.status, await response.text());
            return;
        }

        const critiques = await response.json();

        listeCritiques.innerHTML = "";

        critiques.forEach(c => {
            const estMoi = utilisateur && c.user_id === utilisateur.id;

            if (estMoi) {
                textarea.value = c.contenu;          // ← "contenu" (pas "texte")
                btnPublier.textContent = "Modifier";
                btnSupprimer.classList.remove("hidden");
            }

            const card = document.createElement("div");
            card.classList.add("avis-card");
            if (estMoi) card.classList.add("mon-avis-card");

            const date = new Date(c.created_at).toLocaleDateString("fr-FR", {
                day: "numeric", month: "long", year: "numeric"
            });

            card.innerHTML = `
                <div class="avis-header">
                    <span class="avis-auteur">${c.auteur}</span>
                    <span class="avis-date">${date}</span>
                </div>
                <p class="avis-texte">${c.contenu}</p>
            `;

            listeCritiques.appendChild(card);
        });

        if (critiques.length === 0) {
            listeCritiques.innerHTML = `<p class="avis-vide">Aucun avis pour l'instant. Soyez le premier !</p>`;
        }

    } catch (err) {
        console.error("Erreur chargement critiques :", err);
    }
}

document.getElementById("btn-publier-avis").addEventListener("click", async () => {
    const contenu = document.getElementById("avis-textarea").value.trim();
    const message = document.getElementById("avis-message");
    const utilisateur = getUtilisateurConnecte();
    const btnPublier = document.getElementById("btn-publier-avis");

    if (!utilisateur) {
        message.style.color = "#e05c5c";
        message.textContent = "Vous devez être connecté pour publier une critique.";
        return;
    }

    if (!contenu) {
        message.style.color = "#e05c5c";
        message.textContent = "Votre critique ne peut pas être vide.";
        return;
    }

    const isModif = btnPublier.textContent === "Modifier";

    try {
        const response = await fetch(`/api/users/${utilisateur.id}/critiques`, {
            method: "POST",                          // toujours POST — le backend fait l'upsert
            headers: authHeaders(),
            body: JSON.stringify({ film_id: filmId, contenu })  // ← "contenu" (pas "texte")
        });

        const data = await response.json();

        if (!response.ok) {
            message.style.color = "#e05c5c";
            message.textContent = data.message;
            return;
        }

        message.style.color = "#6fcf6f";
        message.textContent = isModif ? "✓ Critique modifiée !" : "✓ Critique publiée !";
        setTimeout(() => message.textContent = "", 3000);
        await chargerCritiques();

    } catch (err) {
        console.error("Erreur publication critique :", err);
    }
});

document.getElementById("btn-supprimer-avis").addEventListener("click", async () => {
    if (!confirm("Supprimer votre critique ?")) return;
    const utilisateur = getUtilisateurConnecte();
    const message = document.getElementById("avis-message");

    try {
        const response = await fetch(`/api/users/${utilisateur.id}/critiques/${filmId}`, {
            method: "DELETE",
            headers: authHeaders()
        });

        if (!response.ok) {
            const data = await response.json();
            message.style.color = "#e05c5c";
            message.textContent = data.message;
            return;
        }

        message.style.color = "#6fcf6f";
        message.textContent = "✓ Critique supprimée.";
        setTimeout(() => message.textContent = "", 3000);
        await chargerCritiques();

    } catch (err) {
        console.error("Erreur suppression critique :", err);
    }
});

// ── INITIALISATION ──
chargerFilm();
chargerNoteExistante();
chargerListes();
chargerCritiques();