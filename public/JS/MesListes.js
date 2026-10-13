const API_KEY = "a0e181fde6a0b7d8cbc52364daaf6d6b";
const BASE_URL = "https://api.themoviedb.org/3";
const IMG_URL = "https://image.tmdb.org/t/p/w300";
const LANG = "fr-FR";

const container = document.getElementById("listes-container");

function getUtilisateurConnecte() {
    return JSON.parse(sessionStorage.getItem("utilisateur_connecte") || "null");
}

async function afficherListes() {
    const utilisateur = getUtilisateurConnecte();
    if (!utilisateur) return;

    container.innerHTML = "";

    try {
        const response = await fetch(`/api/users/${utilisateur.id}/listes`, {
            headers: authHeaders()
        });
        const listes = await response.json();

        if (listes.length === 0) {
            container.innerHTML = `
                <p id="message-vide">
                    Vous n'avez pas encore créé de liste.<br>
                    Cliquez sur <strong>+ Nouvelle liste</strong> pour commencer.
                </p>`;
            return;
        }

        for (const liste of listes) {
            const section = document.createElement("div");
            section.classList.add("liste-section");
            section.dataset.listeId = liste.id;

            const header = document.createElement("h3");
            header.innerHTML = `
                ${liste.nom}
                <button class="btn-supprimer-liste" data-id="${liste.id}">🗑 Supprimer la liste</button>
            `;
            section.appendChild(header);

            const grid = document.createElement("div");
            grid.classList.add("liste-films-grid");

            if (!liste.films || liste.films.length === 0) {
                grid.innerHTML = `<p class="liste-vide">Aucun film dans cette liste.</p>`;
            } else {
                const promises = liste.films.map(filmId =>
                    fetch(`${BASE_URL}/movie/${filmId}?api_key=${API_KEY}&language=${LANG}`)
                        .then(res => res.json())
                );
                const films = await Promise.all(promises);

                films.forEach(film => {
                    const card = document.createElement("div");
                    card.classList.add("film-card");

                    const poster = film.poster_path
                        ? `${IMG_URL}${film.poster_path}`
                        : "https://placehold.co/300x450?text=Pas+d%27image";

                    card.innerHTML = `
                        <img src="${poster}" alt="${film.title}" loading="lazy">
                        <button class="btn-retirer-film" data-film-id="${film.id}" data-liste-id="${liste.id}">✕</button>
                        <div class="film-card-info">
                            <div class="film-card-title">${film.title}</div>
                        </div>
                    `;

                    card.addEventListener("click", (e) => {
                        if (e.target.classList.contains("btn-retirer-film")) return;
                        allerVers("film", { id: film.id });
                    });

                    grid.appendChild(card);
                });
            }

            section.appendChild(grid);
            container.appendChild(section);
        }

        document.querySelectorAll(".btn-supprimer-liste").forEach(btn => {
            btn.addEventListener("click", async () => {
                const listeId = btn.dataset.id;
                try {
                    await fetch(`/api/users/${utilisateur.id}/listes/${listeId}`, {
                        method: "DELETE",
                        headers: authHeaders()
                    });
                    afficherListes();
                } catch (err) {
                    console.error("Erreur suppression liste :", err);
                }
            });
        });

        document.querySelectorAll(".btn-retirer-film").forEach(btn => {
            btn.addEventListener("click", async () => {
                const filmId = btn.dataset.filmId;
                const listeId = btn.dataset.listeId;
                try {
                    await fetch(`/api/users/${utilisateur.id}/listes/${listeId}/films/${filmId}`, {
                        method: "DELETE",
                        headers: authHeaders()
                    });
                    afficherListes();
                } catch (err) {
                    console.error("Erreur suppression film :", err);
                }
            });
        });

    } catch (err) {
        container.innerHTML = "<p>Impossible de charger vos listes.</p>";
        console.error(err);
    }
}

document.getElementById("btn-nouvelle-liste").addEventListener("click", () => {
    document.getElementById("nouvelle-liste-form").classList.toggle("hidden");
    document.getElementById("input-nouvelle-liste").focus();
});

document.getElementById("btn-confirmer-liste").addEventListener("click", async () => {
    const nom = document.getElementById("input-nouvelle-liste").value.trim();
    const message = document.getElementById("liste-message");
    const utilisateur = getUtilisateurConnecte();

    if (!nom) { message.textContent = "Veuillez entrer un nom de liste."; return; }

    try {
        await fetch(`/api/users/${utilisateur.id}/listes`, {
            method: "POST",
            headers: authHeaders(),
            body: JSON.stringify({ nom })
        });

        document.getElementById("input-nouvelle-liste").value = "";
        document.getElementById("nouvelle-liste-form").classList.add("hidden");
        message.textContent = `Liste "${nom}" créée !`;
        setTimeout(() => message.textContent = "", 3000);
        afficherListes();
    } catch (err) {
        console.error("Erreur création liste :", err);
    }
});

afficherListes();