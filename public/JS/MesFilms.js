const API_KEY = "a0e181fde6a0b7d8cbc52364daaf6d6b";
const BASE_URL = "https://api.themoviedb.org/3";
const IMG_URL = "https://image.tmdb.org/t/p/w300";
const LANG = "fr-FR";

const grid = document.getElementById("films-notes");

// ── HELPERS LOCALSTORAGE ──
function getNotes() {
    return JSON.parse(localStorage.getItem("notes") || "{}");
}

// ── RENDU ÉTOILES ──
function renderEtoiles(note) {
    let etoiles = "";
    for (let i = 1; i <= 5; i++) {
        etoiles += i <= note ? "★" : "☆";
    }
    return etoiles;
}

// ── CHARGEMENT DES FILMS NOTÉS ──
async function chargerMesFilms() {
    const notes = getNotes();
    const filmIds = Object.keys(notes);

    if (filmIds.length === 0) {
        grid.innerHTML = `
            <p id="message-vide">
                Vous n'avez pas encore noté de film.<br>
                <a href="accueil.html">Découvrir des films</a>
            </p>`;
        return;
    }

    // Récupère les infos de chaque film noté via TMDB
    const promises = filmIds.map(id =>
        fetch(`${BASE_URL}/movie/${id}?api_key=${API_KEY}&language=${LANG}`)
            .then(res => res.json())
    );

    const films = await Promise.all(promises);

    // Trie par note décroissante
    films.sort((a, b) => notes[String(b.id)] - notes[String(a.id)]);

    grid.innerHTML = "";

    films.forEach(film => {
        const note = notes[String(film.id)];
        const card = document.createElement("div");
        card.classList.add("film-card");

        const poster = film.poster_path
            ? `${IMG_URL}${film.poster_path}`
            : "https://via.placeholder.com/300x450?text=Pas+d%27image";

        card.innerHTML = `
            <img src="${poster}" alt="${film.title}" loading="lazy">
            <div class="film-card-info">
                <div class="film-card-title">${film.title}</div>
                <div class="film-card-note">${renderEtoiles(note)}</div>
            </div>
        `;

        card.addEventListener("click", () => {
            window.location.href = `film.html?id=${film.id}`;
        });

        grid.appendChild(card);
    });
}

chargerMesFilms();