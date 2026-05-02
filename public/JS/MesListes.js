const API_KEY = "a0e181fde6a0b7d8cbc52364daaf6d6b";
const BASE_URL = "https://api.themoviedb.org/3";
const IMG_URL = "https://image.tmdb.org/t/p/w300";
const LANG = "fr-FR";

const container = document.getElementById("listes-container");

// ── HELPERS LOCALSTORAGE ──
function getListes() {
    return JSON.parse(localStorage.getItem("listes") || "[]");
}

function saveListes(listes) {
    localStorage.setItem("listes", JSON.stringify(listes));
}

// ── AFFICHAGE DES LISTES ──
async function afficherListes() {
    const listes = getListes();
    container.innerHTML = "";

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
                    window.location.href = `film.html?id=${film.id}`;
                });

                grid.appendChild(card);
            });
        }

        section.appendChild(grid);
        container.appendChild(section);
    }

    // Supprimer une liste
    document.querySelectorAll(".btn-supprimer-liste").forEach(btn => {
        btn.addEventListener("click", () => {
            const id = parseInt(btn.dataset.id);
            let listes = getListes();
            listes = listes.filter(l => l.id !== id);
            saveListes(listes);
            afficherListes();
        });
    });

    // Retirer un film d'une liste
    document.querySelectorAll(".btn-retirer-film").forEach(btn => {
        btn.addEventListener("click", () => {
            const filmId = String(btn.dataset.filmId);
            const listeId = parseInt(btn.dataset.listeId);
            let listes = getListes();
            const liste = listes.find(l => l.id === listeId);
            if (liste) {
                liste.films = liste.films.filter(id => String(id) !== filmId);
                saveListes(listes);
                afficherListes();
            }
        });
    });
}

// ── NOUVELLE LISTE ──
document.getElementById("btn-nouvelle-liste").addEventListener("click", () => {
    document.getElementById("nouvelle-liste-form").classList.toggle("hidden");
    document.getElementById("input-nouvelle-liste").focus();
});

document.getElementById("btn-confirmer-liste").addEventListener("click", () => {
    const nom = document.getElementById("input-nouvelle-liste").value.trim();
    const message = document.getElementById("liste-message");

    if (!nom) {
        message.textContent = "Veuillez entrer un nom de liste.";
        return;
    }

    const listes = getListes();
    const nouvelle = { id: Date.now(), nom, films: [] };
    listes.push(nouvelle);
    saveListes(listes);

    document.getElementById("input-nouvelle-liste").value = "";
    document.getElementById("nouvelle-liste-form").classList.add("hidden");
    message.textContent = `Liste "${nom}" créée !`;
    setTimeout(() => message.textContent = "", 3000);

    afficherListes();
});

// ── INITIALISATION ──
afficherListes();