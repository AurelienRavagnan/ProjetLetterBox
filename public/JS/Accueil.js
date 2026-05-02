const API_KEY = "a0e181fde6a0b7d8cbc52364daaf6d6b";
const BASE_URL = "https://api.themoviedb.org/3";
const IMG_URL = "https://image.tmdb.org/t/p/w300";
const LANG = "fr-FR";

// ── AFFICHAGE DES PLACEHOLDERS ──
function afficherPlaceholders(gridId, nombre = 10) {
    const grid = document.getElementById(gridId);
    grid.innerHTML = "";
    for (let i = 0; i < nombre; i++) {
        const div = document.createElement("div");
        div.classList.add("film-placeholder");
        grid.appendChild(div);
    }
}

// ── CRÉATION D'UNE CARTE FILM ──
function creerCarteFilm(film) {
    const card = document.createElement("div");
    card.classList.add("film-card");

    const poster = film.poster_path
        ? `${IMG_URL}${film.poster_path}`
        : "https://via.placeholder.com/300x450?text=Pas+d%27image";

    const note = film.vote_average ? film.vote_average.toFixed(1) : "N/A";

    card.innerHTML = `
        <img src="${poster}" alt="${film.title}" loading="lazy">
        <div class="film-card-info">
            <div class="film-card-title">${film.title}</div>
            <div class="film-card-note">⭐ ${note}</div>
        </div>
    `;

    card.addEventListener("click", () => {
    window.location.href = `film.html?id=${film.id}`;
});

    return card;
}

// ── CHARGEMENT DES FILMS ──
async function chargerFilms(endpoint, gridId) {
    afficherPlaceholders(gridId);
    const grid = document.getElementById(gridId);

    try {
        const response = await fetch(`${BASE_URL}${endpoint}?api_key=${API_KEY}&language=${LANG}`);
        const data = await response.json();
        grid.innerHTML = "";
        data.results.forEach(film => {
            grid.appendChild(creerCarteFilm(film));
        });
    } catch (error) {
        grid.innerHTML = "<p>Impossible de charger les films.</p>";
        console.error(error);
    }
}

// ── RECHERCHE ──
async function rechercherFilms(query) {
    const gridPopulaires = document.getElementById("grid-populaires");
    const gridTopRated = document.getElementById("grid-top-rated");
    const sectionPopulaires = document.getElementById("section-populaires");
    const sectionTopRated = document.getElementById("section-top-rated");

    if (query.trim() === "") {
        sectionPopulaires.style.display = "block";
        sectionTopRated.style.display = "block";
        chargerFilms("/movie/popular", "grid-populaires");
        chargerFilms("/movie/top_rated", "grid-top-rated");
        return;
    }

    sectionPopulaires.querySelector("h2").textContent = `Résultats pour "${query}"`;
    sectionTopRated.style.display = "none";
    afficherPlaceholders("grid-populaires");

    try {
        const response = await fetch(`${BASE_URL}/search/movie?api_key=${API_KEY}&language=${LANG}&query=${encodeURIComponent(query)}`);
        const data = await response.json();
        gridPopulaires.innerHTML = "";

        if (data.results.length === 0) {
            gridPopulaires.innerHTML = "<p>Aucun film trouvé.</p>";
            return;
        }

        data.results.forEach(film => {
            gridPopulaires.appendChild(creerCarteFilm(film));
        });
    } catch (error) {
        gridPopulaires.innerHTML = "<p>Erreur lors de la recherche.</p>";
        console.error(error);
    }
}

// ── ÉVÉNEMENTS ──
document.getElementById("search-btn").addEventListener("click", () => {
    const query = document.getElementById("search-input").value;
    rechercherFilms(query);
});

document.getElementById("search-input").addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
        rechercherFilms(e.target.value);
    }
});

// ── INITIALISATION ──
chargerFilms("/movie/popular", "grid-populaires");
chargerFilms("/movie/top_rated", "grid-top-rated");