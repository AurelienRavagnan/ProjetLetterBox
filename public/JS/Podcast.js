let audioElement = null;
let episodesActuels = [];
let triAscendant = false;
let rssActuelle = "";

function getUtilisateurConnecte() {
    return JSON.parse(sessionStorage.getItem("utilisateur_connecte") || "null");
}

// ══════════════════════════════════════════
// DERNIER ÉCOUTÉ
// ══════════════════════════════════════════

function sauvegarderDernierEcoute(ep) {
    const data = {
        titre: ep.title,
        rss_url: rssActuelle,
        episode_index: ep._index
    };
    localStorage.setItem("dernier_ecoute", JSON.stringify(data));

    const utilisateur = getUtilisateurConnecte();
    if (!utilisateur || !audioElement) return;
    fetch(`/api/users/${utilisateur.id}/progressions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            episode_id: ep.guid || ep.link || ep.title,
            rss_url: rssActuelle,
            position: audioElement.currentTime || 0,
            duree: audioElement.duration || 0,
            titre: ep.title
        })
    });
}

function afficherDernierEcoute() {
    const data = JSON.parse(localStorage.getItem("dernier_ecoute") || "null");
    const banner = document.getElementById("dernier-ecoute");
    if (!data) { banner.style.display = "none"; return; }

    banner.style.display = "block";
    banner.innerHTML = `
        <div class="dernier-ecoute-inner">
            <span class="dernier-ecoute-label">▶ Reprendre</span>
            <span class="dernier-ecoute-titre">${data.titre}</span>
            <button id="btn-reprendre">Écouter</button>
            <button id="btn-ignorer-dernier">✕</button>
        </div>
    `;

    document.getElementById("btn-reprendre").addEventListener("click", async () => {
        if (data.rss_url !== rssActuelle) {
            document.querySelectorAll(".podcast-nav-btn").forEach(b => {
                if (b.dataset.rss === data.rss_url) b.click();
            });
            await new Promise(r => setTimeout(r, 1500));
        }
        const cards = document.querySelectorAll(".episode-card");
        if (cards[data.episode_index]) {
            cards[data.episode_index].scrollIntoView({ behavior: "smooth" });
            cards[data.episode_index].click();
        }
    });

    document.getElementById("btn-ignorer-dernier").addEventListener("click", () => {
        localStorage.removeItem("dernier_ecoute");
        banner.style.display = "none";
    });
}

// ══════════════════════════════════════════
// SOURCES
// ══════════════════════════════════════════

async function chargerSources() {
    try {
        const response = await fetch("/api/podcast/sources");
        const sources = await response.json();
        const nav = document.getElementById("podcasts-nav");
        nav.innerHTML = "";

        sources.forEach((source, index) => {
            const btn = document.createElement("button");
            btn.classList.add("podcast-nav-btn");
            btn.dataset.id = source.id;
            btn.dataset.rss = source.rss_url;

            const nomSpan = document.createElement("span");
            nomSpan.textContent = source.nom;
            btn.appendChild(nomSpan);

            if (estAdmin()) {
                const del = document.createElement("span");
                del.classList.add("btn-supprimer-source");
                del.textContent = "✕";
                del.title = "Supprimer";
                del.addEventListener("click", (e) => {
                    e.stopPropagation();
                    supprimerSource(source.id, source.nom);
                });
                btn.appendChild(del);
            }

            btn.addEventListener("click", () => {
                document.querySelectorAll(".podcast-nav-btn").forEach(b => b.classList.remove("active"));
                btn.classList.add("active");
                chargerEpisodes(source.rss_url);
            });

            nav.appendChild(btn);
            if (index === 0) { btn.classList.add("active"); chargerEpisodes(source.rss_url); }
        });

        if (estAdmin()) afficherFormulaireAdmin();
    } catch (err) {
        console.error("Erreur chargement sources :", err);
    }
}

// ══════════════════════════════════════════
// ÉPISODES
// ══════════════════════════════════════════

async function chargerEpisodes(rssUrl) {
    const container = document.getElementById("episodes-container");
    const podcastInfo = document.getElementById("podcast-info");
    rssActuelle = rssUrl;
    container.innerHTML = `<div class="chargement">Chargement des épisodes...</div>`;
    podcastInfo.innerHTML = "";
    if (audioElement) { audioElement.pause(); audioElement = null; }

    try {
        const response = await fetch(`/api/podcast/feed?url=${encodeURIComponent(rssUrl)}`);
        if (!response.ok) {
            container.innerHTML = `<p class="erreur">Impossible de charger les épisodes.</p>`;
            return;
        }
        const data = await response.json();
        afficherInfoPodcast(data.feed);
        episodesActuels = data.items.map((ep, i) => ({ ...ep, _index: i }));
        afficherEpisodes();
    } catch (err) {
        container.innerHTML = `<p class="erreur">Une erreur est survenue.</p>`;
        console.error(err);
    }
}

function afficherEpisodes() {
    const container = document.getElementById("episodes-container");
    container.innerHTML = "";
    const episodes = triAscendant ? [...episodesActuels].reverse() : [...episodesActuels];
    episodes.forEach((ep, index) => container.appendChild(creerCarteEpisode(ep, index)));
}

function afficherInfoPodcast(feed) {
    document.getElementById("podcast-info").innerHTML = `
        ${feed.image ? `<img src="${feed.image}" alt="${feed.title}" class="podcast-cover">` : ""}
        <div class="podcast-meta">
            <h1 class="podcast-titre">${feed.title}</h1>
            ${feed.author ? `<p class="podcast-auteur">${feed.author}</p>` : ""}
            ${feed.description ? `<p class="podcast-description">${feed.description}</p>` : ""}
        </div>
    `;
}

function creerCarteEpisode(ep, index) {
    const card = document.createElement("div");
    card.classList.add("episode-card");
    const numEp = ep.episode ? `Épisode ${ep.episode}` : `#${ep._index + 1}`;
    const date = new Date(ep.pubDate).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });

    card.innerHTML = `
        <div class="episode-header">
            <div class="episode-meta">
                <span class="episode-num">${numEp}</span>
                <span class="episode-date">${date}</span>
            </div>
            <h3 class="episode-titre">${ep.title}</h3>
        </div>
        <div class="episode-body hidden" id="body-${index}">
            <p class="episode-description">${ep.description ? ep.description.replace(/<[^>]*>/g, "") : "Aucune description."}</p>
            <div class="episode-actions-pod">
                <button class="btn-ajouter-liste-pod">+ Ajouter à une liste</button>
            </div>
            <div class="episode-player" id="player-${index}"></div>
        </div>
    `;

    card.addEventListener("click", (e) => {
        if (e.target.classList.contains("btn-ajouter-liste-pod")) return;
        toggleEpisode(ep, index, card);
    });

    card.querySelector(".btn-ajouter-liste-pod").addEventListener("click", (e) => {
        e.stopPropagation();
        ouvrirModalListes(ep);
    });

    return card;
}

function toggleEpisode(ep, index, card) {
    const body = document.getElementById(`body-${index}`);
    const isOpen = !body.classList.contains("hidden");

    document.querySelectorAll(".episode-body").forEach(b => b.classList.add("hidden"));
    document.querySelectorAll(".episode-card").forEach(c => c.classList.remove("active"));
    if (audioElement) { audioElement.pause(); audioElement = null; }

    if (!isOpen) {
        body.classList.remove("hidden");
        card.classList.add("active");
        const playerEl = document.getElementById(`player-${index}`);
        const audioUrl = ep.enclosure?.link || ep.link;

        if (audioUrl && playerEl && !playerEl.querySelector("audio")) {
            playerEl.innerHTML = `<audio controls preload="none" style="width:100%"><source src="${audioUrl}" type="audio/mpeg"></audio>`;
            audioElement = playerEl.querySelector("audio");
            sauvegarderDernierEcoute(ep);
            audioElement.addEventListener("pause", () => sauvegarderDernierEcoute(ep));
        }
    }
}

// ══════════════════════════════════════════
// TRI
// ══════════════════════════════════════════

document.getElementById("btn-tri")?.addEventListener("click", () => {
    triAscendant = !triAscendant;
    document.getElementById("btn-tri").textContent = triAscendant ? "↑ Plus ancien" : "↓ Plus récent";
    afficherEpisodes();
});

// ══════════════════════════════════════════
// LISTES DE PODCASTS
// ══════════════════════════════════════════

let episodeEnCours = null;

async function chargerListesPodcast() {
    const utilisateur = getUtilisateurConnecte();
    if (!utilisateur) return [];
    try {
        const res = await fetch(`/api/users/${utilisateur.id}/listes-podcast`);
        return await res.json();
    } catch { return []; }
}

async function ouvrirModalListes(ep) {
    episodeEnCours = ep;
    document.getElementById("modal-listes-overlay").classList.add("open");
    await rafraichirModalListes();
}

async function rafraichirModalListes() {
    const utilisateur = getUtilisateurConnecte();
    const content = document.getElementById("modal-listes-content");
    const message = document.getElementById("modal-liste-message");
    message.textContent = "";

    const listes = await chargerListesPodcast();

    if (listes.length === 0) {
        content.innerHTML = `<p class="modal-vide">Aucune liste. Créez-en une ci-dessous.</p>`;
    } else {
        content.innerHTML = listes.map(liste => `
            <div class="modal-liste-item">
                <span>${liste.nom} <small>(${liste.episodes.length} épisode${liste.episodes.length !== 1 ? "s" : ""})</small></span>
                ${episodeEnCours ? `<button class="btn-ajouter-a-liste" data-id="${liste.id}">+ Ajouter</button>` : ""}
            </div>
        `).join("");

        content.querySelectorAll(".btn-ajouter-a-liste").forEach(btn => {
            btn.addEventListener("click", async () => {
                try {
                    await fetch(`/api/users/${utilisateur.id}/listes-podcast/${btn.dataset.id}/episodes`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            episode_id: episodeEnCours.guid || episodeEnCours.link || episodeEnCours.title,
                            titre: episodeEnCours.title,
                            rss_url: rssActuelle
                        })
                    });
                    message.textContent = "✓ Épisode ajouté !";
                    message.style.color = "#6fcf6f";
                } catch {
                    message.textContent = "Erreur lors de l'ajout.";
                    message.style.color = "#e05c5c";
                }
            });
        });
    }
}

document.getElementById("modal-listes-close")?.addEventListener("click", () => {
    document.getElementById("modal-listes-overlay").classList.remove("open");
});

document.getElementById("modal-listes-overlay")?.addEventListener("click", (e) => {
    if (e.target.id === "modal-listes-overlay")
        document.getElementById("modal-listes-overlay").classList.remove("open");
});

document.getElementById("modal-btn-creer-liste")?.addEventListener("click", async () => {
    const utilisateur = getUtilisateurConnecte();
    const nom = document.getElementById("modal-input-liste").value.trim();
    const message = document.getElementById("modal-liste-message");

    if (!nom) { message.textContent = "Entrez un nom."; message.style.color = "#e05c5c"; return; }

    try {
        await fetch(`/api/users/${utilisateur.id}/listes-podcast`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ nom })
        });
        document.getElementById("modal-input-liste").value = "";
        message.textContent = `✓ Liste "${nom}" créée !`;
        message.style.color = "#6fcf6f";
        await rafraichirModalListes();
    } catch {
        message.textContent = "Erreur.";
        message.style.color = "#e05c5c";
    }
});

document.getElementById("btn-mes-listes-pod")?.addEventListener("click", () => {
    episodeEnCours = null;
    ouvrirModalListes(null);
});

// ══════════════════════════════════════════
// ADMIN
// ══════════════════════════════════════════

function afficherFormulaireAdmin() {
    document.getElementById("admin-section").innerHTML = `
        <div class="admin-panel">
            <h3 class="admin-titre">Ajouter un podcast</h3>
            <div class="admin-form">
                <input type="text" id="admin-nom" placeholder="Nom du podcast" class="admin-input">
                <input type="url" id="admin-rss" placeholder="URL du flux RSS" class="admin-input">
                <button id="admin-btn-ajouter" class="admin-btn">Ajouter</button>
            </div>
            <p class="admin-message" id="admin-message"></p>
        </div>
    `;
    document.getElementById("admin-btn-ajouter").addEventListener("click", ajouterSource);
}

async function ajouterSource() {
    const nom = document.getElementById("admin-nom").value.trim();
    const rss_url = document.getElementById("admin-rss").value.trim();
    const message = document.getElementById("admin-message");
    if (!nom || !rss_url) { message.style.color = "#e05c5c"; message.textContent = "Nom et URL RSS requis."; return; }
    message.style.color = "#888"; message.textContent = "Ajout en cours...";
    try {
        const response = await fetch("/api/podcast/sources", { method: "POST", headers: authHeaders(), body: JSON.stringify({ nom, rss_url }) });
        const data = await response.json();
        if (!response.ok) { message.style.color = "#e05c5c"; message.textContent = data.message; return; }
        message.style.color = "#6fcf6f"; message.textContent = `✓ "${nom}" ajouté !`;
        document.getElementById("admin-nom").value = "";
        document.getElementById("admin-rss").value = "";
        await chargerSources();
    } catch { message.style.color = "#e05c5c"; message.textContent = "Une erreur est survenue."; }
}

async function supprimerSource(id, nom) {
    if (!confirm(`Supprimer le podcast "${nom}" ?`)) return;
    try {
        await fetch(`/api/podcast/sources/${id}`, { method: "DELETE", headers: authHeaders() });
        await chargerSources();
    } catch (err) { console.error("Erreur suppression source :", err); }
}

// ══════════════════════════════════════════
// INIT
// ══════════════════════════════════════════
afficherDernierEcoute();
chargerSources();