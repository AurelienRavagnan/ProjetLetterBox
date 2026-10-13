const API_KEY = "a0e181fde6a0b7d8cbc52364daaf6d6b";
const BASE_URL = "https://api.themoviedb.org/3";
const IMG_URL = "https://image.tmdb.org/t/p/w300";
const LANG = "fr-FR";

const grid = document.getElementById("films-notes");

function getUtilisateurConnecte() {
    return JSON.parse(sessionStorage.getItem("utilisateur_connecte") || "null");
}

function renderEtoiles(note) {
    let etoiles = "";
    for (let i = 1; i <= 5; i++) {
        etoiles += i <= note ? "★" : "☆";
    }
    return etoiles;
}

async function chargerMesFilms() {
    const utilisateur = getUtilisateurConnecte();
    if (!utilisateur) return;

    try {
        const response = await fetch(`/api/users/${utilisateur.id}/notes`, {
            headers: authHeaders()
        });

        if (!response.ok) throw new Error(`Erreur serveur : ${response.status}`);

        const notes = await response.json();

        if (!Array.isArray(notes) || notes.length === 0) {
            grid.innerHTML = `
                <p id="message-vide">
                    Vous n'avez pas encore noté de film.<br>
                    <a href="Accueil.html">Découvrir des films</a>
                </p>`;
            return;
        }

        const promises = notes.map(n =>
            fetch(`${BASE_URL}/movie/${n.film_id}?api_key=${API_KEY}&language=${LANG}`)
                .then(res => res.json())
                .then(film => ({ ...film, ma_note: n.note }))
        );

        const films = await Promise.all(promises);
        films.sort((a, b) => b.ma_note - a.ma_note);
        grid.innerHTML = "";

        films.forEach(film => {
            const card = document.createElement("div");
            card.classList.add("film-card");

            const poster = film.poster_path
                ? `${IMG_URL}${film.poster_path}`
                : "https://via.placeholder.com/300x450?text=Pas+d%27image";

            card.innerHTML = `
                <img src="${poster}" alt="${film.title}" loading="lazy">
                <div class="film-card-info">
                    <div class="film-card-title">${film.title}</div>
                    <div class="film-card-note">${renderEtoiles(film.ma_note)}</div>
                </div>
            `;

            card.addEventListener("click", () => allerVers("film", { id: film.id }));
            grid.appendChild(card);
        });

    } catch (err) {
        grid.innerHTML = "<p>Impossible de charger vos films notés.</p>";
        console.error(err);
    }
}

chargerMesFilms();