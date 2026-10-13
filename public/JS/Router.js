const ROUTES = {
    connexion:   "Connexion.html",
    accueil:     "Accueil.html",
    film:        "Film.html",
    inscription: "formulaire_inscription.html",
    mesFilms:    "MesFilms.html",
    mesListes:   "MesListes.html",
    podcast:     "Podcast.html"
};

// ── HELPERS ──
function getUtilisateurConnecte() {
    return JSON.parse(sessionStorage.getItem("utilisateur_connecte") || "null");
}

function getToken() {
    return sessionStorage.getItem("auth_token") || null;
}

// À utiliser dans tous les fetch protégés
function authHeaders() {
    return {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${getToken()}`
    };
}

function estConnecte() {
    return getUtilisateurConnecte() !== null && getToken() !== null;
}

function estAdmin() {
    const u = getUtilisateurConnecte();
    return u !== null && u.role === "admin";
}

function seDeconnecter() {
    sessionStorage.removeItem("utilisateur_connecte");
    sessionStorage.removeItem("auth_token");
    allerVers("connexion");
}

function allerVers(nomRoute, params = {}) {
    let url = ROUTES[nomRoute];
    if (!url) {
        console.error(`Route inconnue : ${nomRoute}`);
        return;
    }
    const queryString = new URLSearchParams(params).toString();
    if (queryString) url += `?${queryString}`;
    window.location.href = url;
}

// ── PROTECTION DES PAGES ──
const PAGES_PROTEGEES = [
    ROUTES.accueil,
    ROUTES.film,
    ROUTES.mesFilms,
    ROUTES.mesListes,
    ROUTES.podcast
];

const PAGES_PUBLIC_SEULEMENT = [
    ROUTES.connexion,
    ROUTES.inscription
];

const pageCourante = window.location.pathname.split("/").pop();

if (PAGES_PROTEGEES.includes(pageCourante) && !estConnecte()) {
    allerVers("connexion");
}

if (PAGES_PUBLIC_SEULEMENT.includes(pageCourante) && estConnecte()) {
    allerVers("accueil");
}