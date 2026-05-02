const API_KEY = "a0e181fde6a0b7d8cbc52364daaf6d6b";
const BASE_URL = "https://api.themoviedb.org/3";
const IMG_URL = "https://image.tmdb.org/t/p/";
const LANG = "fr-FR";

const params = new URLSearchParams(window.location.search);
const filmId = params.get("id");

// ── HELPERS LOCALSTORAGE ──
function getNotes() {
    return JSON.parse(localStorage.getItem("notes") || "{}");
}

function saveNote(filmId, note) {
    const notes = getNotes();
    notes[filmId] = note;
    localStorage.setItem("notes", JSON.stringify(notes));
}

function getListes() {
    return JSON.parse(localStorage.getItem("listes") || "[]");
}

function saveListes(listes) {
    localStorage.setItem("listes", JSON.stringify(listes));
}

// ── CHARGEMENT DU FILM ──
async function chargerFilm() {
    const response = await fetch(`${BASE_URL}/movie/${filmId}?api_key=${API_KEY}&language=${LANG}`);
    const film = await response.json();

    document.title = `MoviesBox - ${film.title}`;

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
    document.getElementById("film-duree").textContent = film.runtime
        ? `${film.runtime} min`
        : "";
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
        if (parseInt(e.dataset.valeur) <= valeur) {
            e.classList.add("active");
        } else {
            e.classList.remove("active");
        }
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

    etoile.addEventListener("click", () => {
        noteActuelle = parseInt(etoile.dataset.valeur);
        mettreAJourEtoiles(noteActuelle);
        saveNote(filmId, noteActuelle);
    });
});

function chargerNoteExistante() {
    const notes = getNotes();
    if (notes[filmId]) {
        noteActuelle = notes[filmId];
        mettreAJourEtoiles(noteActuelle);
    }
}

// ── LISTES ──
function chargerListes() {
    const listes = getListes();
    const select = document.getElementById("select-liste");
    select.innerHTML = '<option value="">-- Choisir une liste --</option>';
    listes.forEach(liste => {
        const option = document.createElement("option");
        option.value = liste.id;
        option.textContent = liste.nom;
        select.appendChild(option);
    });
}

document.getElementById("btn-ajouter-liste").addEventListener("click", () => {
    const listeId = document.getElementById("select-liste").value;
    const message = document.getElementById("liste-message");

    if (!listeId) {
        message.textContent = "Veuillez choisir une liste.";
        return;
    }

    const listes = getListes();
    const liste = listes.find(l => l.id == listeId);

    if (!liste.films.includes(filmId)) {
        liste.films.push(filmId);
        saveListes(listes);
    }

    message.textContent = "Film ajouté à la liste !";
});

document.getElementById("btn-nouvelle-liste").addEventListener("click", () => {
    const form = document.getElementById("nouvelle-liste-form");
    form.classList.toggle("hidden");
});

document.getElementById("btn-confirmer-liste").addEventListener("click", () => {
    const nom = document.getElementById("input-nouvelle-liste").value.trim();
    const message = document.getElementById("liste-message");

    if (!nom) {
        message.textContent = "Veuillez entrer un nom de liste.";
        return;
    }

    const listes = getListes();
    const nouvelleListe = {
        id: Date.now(),
        nom,
        films: [filmId]
    };
    listes.push(nouvelleListe);
    saveListes(listes);
    chargerListes();

    document.getElementById("select-liste").value = nouvelleListe.id;
    document.getElementById("nouvelle-liste-form").classList.add("hidden");
    document.getElementById("input-nouvelle-liste").value = "";
    message.textContent = `Liste "${nom}" créée et film ajouté !`;
});

// ── INITIALISATION ──
chargerFilm();
chargerNoteExistante();
chargerListes();