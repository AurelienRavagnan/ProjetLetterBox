const db = require("../db/database");

const usersController = {

    // ── CRUD UTILISATEURS ──
    getAllUsers(req, res) {
        const utilisateurs = db.prepare(
            "SELECT id, nom, email FROM utilisateurs"
        ).all();
        return res.status(200).json(utilisateurs);
    },

    getUserById(req, res) {
        const utilisateur = db.prepare(
            "SELECT id, nom, email FROM utilisateurs WHERE id = ?"
        ).get(req.params.id);

        if (!utilisateur) {
            return res.status(404).json({ message: "Utilisateur introuvable." });
        }
        return res.status(200).json(utilisateur);
    },

    createUser(req, res) {
        const { nom, email, mot_de_passe } = req.body;

        const result = db.prepare(
            "INSERT INTO utilisateurs (nom, email, mot_de_passe) VALUES (?, ?, ?)"
        ).run(nom, email, mot_de_passe);

        return res.status(201).json({ id: result.lastInsertRowid, nom, email });
    },

    updateUser(req, res) {
        const { nom, email } = req.body;

        const result = db.prepare(
            "UPDATE utilisateurs SET nom = COALESCE(?, nom), email = COALESCE(?, email) WHERE id = ?"
        ).run(nom || null, email || null, req.params.id);

        if (result.changes === 0) {
            return res.status(404).json({ message: "Utilisateur introuvable." });
        }

        const utilisateur = db.prepare(
            "SELECT id, nom, email FROM utilisateurs WHERE id = ?"
        ).get(req.params.id);

        return res.status(200).json(utilisateur);
    },

    deleteUser(req, res) {
        const result = db.prepare(
            "DELETE FROM utilisateurs WHERE id = ?"
        ).run(req.params.id);

        if (result.changes === 0) {
            return res.status(404).json({ message: "Utilisateur introuvable." });
        }
        return res.status(200).json({ message: "Utilisateur supprimé." });
    },

    // ── NOTES ──
    getNotes(req, res) {
        const utilisateur = db.prepare(
            "SELECT id FROM utilisateurs WHERE id = ?"
        ).get(req.params.id);

        if (!utilisateur) {
            return res.status(404).json({ message: "Utilisateur introuvable." });
        }

        const notes = db.prepare(
            "SELECT film_id, note FROM notes WHERE user_id = ?"
        ).all(req.params.id);

        return res.status(200).json(notes);
    },

    getNoteFilm(req, res) {
        const utilisateur = db.prepare(
            "SELECT id FROM utilisateurs WHERE id = ?"
        ).get(req.params.id);

        if (!utilisateur) {
            return res.status(404).json({ message: "Utilisateur introuvable." });
        }

        const note = db.prepare(
            "SELECT film_id, note FROM notes WHERE user_id = ? AND film_id = ?"
        ).get(req.params.id, req.params.filmId);

        return res.status(200).json(note || { film_id: req.params.filmId, note: null });
    },

    saveNote(req, res) {
        const utilisateur = db.prepare(
            "SELECT id FROM utilisateurs WHERE id = ?"
        ).get(req.params.id);

        if (!utilisateur) {
            return res.status(404).json({ message: "Utilisateur introuvable." });
        }

        const { film_id, note } = req.body;

        // INSERT ou UPDATE si la note existe déjà (UPSERT)
        db.prepare(`
            INSERT INTO notes (user_id, film_id, note) VALUES (?, ?, ?)
            ON CONFLICT(user_id, film_id) DO UPDATE SET note = excluded.note
        `).run(req.params.id, film_id, note);

        return res.status(200).json({ message: "Note sauvegardée.", film_id, note });
    },

    // ── LISTES ──
    getListes(req, res) {
        const utilisateur = db.prepare(
            "SELECT id FROM utilisateurs WHERE id = ?"
        ).get(req.params.id);

        if (!utilisateur) {
            return res.status(404).json({ message: "Utilisateur introuvable." });
        }

        const listes = db.prepare(
            "SELECT id, nom FROM listes WHERE user_id = ?"
        ).all(req.params.id);

        // Ajoute les films de chaque liste
        const listesAvecFilms = listes.map(liste => {
            const films = db.prepare(
                "SELECT film_id FROM listes_films WHERE liste_id = ?"
            ).all(liste.id).map(f => f.film_id);
            return { ...liste, films };
        });

        return res.status(200).json(listesAvecFilms);
    },

    creerListe(req, res) {
        const utilisateur = db.prepare(
            "SELECT id FROM utilisateurs WHERE id = ?"
        ).get(req.params.id);

        if (!utilisateur) {
            return res.status(404).json({ message: "Utilisateur introuvable." });
        }

        const { nom, film_id } = req.body;

        const result = db.prepare(
            "INSERT INTO listes (user_id, nom) VALUES (?, ?)"
        ).run(req.params.id, nom);

        const listeId = result.lastInsertRowid;

        if (film_id) {
            db.prepare(
                "INSERT OR IGNORE INTO listes_films (liste_id, film_id) VALUES (?, ?)"
            ).run(listeId, String(film_id));
        }

        const films = film_id ? [String(film_id)] : [];
        return res.status(201).json({
            message: "Liste créée.",
            liste: { id: listeId, nom, films }
        });
    },

    supprimerListe(req, res) {
        const result = db.prepare(
            "DELETE FROM listes WHERE id = ? AND user_id = ?"
        ).run(req.params.listeId, req.params.id);

        if (result.changes === 0) {
            return res.status(404).json({ message: "Liste introuvable." });
        }
        return res.status(200).json({ message: "Liste supprimée." });
    },

    // ── FILMS DANS LES LISTES ──
    ajouterFilmListe(req, res) {
        const liste = db.prepare(
            "SELECT id FROM listes WHERE id = ? AND user_id = ?"
        ).get(req.params.listeId, req.params.id);

        if (!liste) {
            return res.status(404).json({ message: "Liste introuvable." });
        }

        const { film_id } = req.body;

        db.prepare(
            "INSERT OR IGNORE INTO listes_films (liste_id, film_id) VALUES (?, ?)"
        ).run(req.params.listeId, String(film_id));

        const films = db.prepare(
            "SELECT film_id FROM listes_films WHERE liste_id = ?"
        ).all(req.params.listeId).map(f => f.film_id);

        return res.status(200).json({
            message: "Film ajouté à la liste.",
            liste: { ...liste, films }
        });
    },

    retirerFilmListe(req, res) {
        const liste = db.prepare(
            "SELECT id FROM listes WHERE id = ? AND user_id = ?"
        ).get(req.params.listeId, req.params.id);

        if (!liste) {
            return res.status(404).json({ message: "Liste introuvable." });
        }

        db.prepare(
            "DELETE FROM listes_films WHERE liste_id = ? AND film_id = ?"
        ).run(req.params.listeId, String(req.params.filmId));

        const films = db.prepare(
            "SELECT film_id FROM listes_films WHERE liste_id = ?"
        ).all(req.params.listeId).map(f => f.film_id);

        return res.status(200).json({
            message: "Film retiré de la liste.",
            liste: { ...liste, films }
        });
    },

    // ── PROGRESSION PODCAST ──
    getProgressions(req, res) {
        const utilisateur = db.prepare("SELECT id FROM utilisateurs WHERE id = ?").get(req.params.id);
        if (!utilisateur) return res.status(404).json({ message: "Utilisateur introuvable." });

        const progressions = db.prepare(
            "SELECT episode_id, rss_url, position, duree, titre, updated_at FROM podcast_progression WHERE user_id = ? ORDER BY updated_at DESC"
        ).all(req.params.id);

        return res.status(200).json(progressions);
    },

    saveProgression(req, res) {
        const utilisateur = db.prepare("SELECT id FROM utilisateurs WHERE id = ?").get(req.params.id);
        if (!utilisateur) return res.status(404).json({ message: "Utilisateur introuvable." });

        const { episode_id, rss_url, position, duree, titre } = req.body;

        db.prepare(`
            INSERT INTO podcast_progression (user_id, episode_id, rss_url, position, duree, titre, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
            ON CONFLICT(user_id, episode_id) DO UPDATE SET
                position = excluded.position,
                duree = excluded.duree,
                titre = excluded.titre,
                updated_at = datetime('now')
        `).run(req.params.id, episode_id, rss_url, position, duree || 0, titre || '');

        return res.status(200).json({ message: "Progression sauvegardée." });
    },

    deleteProgression(req, res) {
        db.prepare(
            "DELETE FROM podcast_progression WHERE user_id = ? AND episode_id = ?"
        ).run(req.params.id, req.params.episodeId);
        return res.status(200).json({ message: "Progression supprimée." });
    },

    // ── LISTES PODCAST ──
    getListesPodcast(req, res) {
        const listes = db.prepare("SELECT id, nom FROM listes_podcast WHERE user_id = ? ORDER BY created_at DESC").all(req.params.id);
        const listesAvecEpisodes = listes.map(l => {
            const episodes = db.prepare("SELECT episode_id, titre, rss_url FROM listes_podcast_episodes WHERE liste_id = ?").all(l.id);
            return { ...l, episodes };
        });
        return res.status(200).json(listesAvecEpisodes);
    },

    creerListePodcast(req, res) {
        const { nom } = req.body;
        if (!nom) return res.status(400).json({ message: "Nom requis." });
        const result = db.prepare("INSERT INTO listes_podcast (user_id, nom) VALUES (?, ?)").run(req.params.id, nom);
        return res.status(201).json({ id: result.lastInsertRowid, nom, episodes: [] });
    },

    ajouterEpisodeListe(req, res) {
        const liste = db.prepare("SELECT id FROM listes_podcast WHERE id = ? AND user_id = ?").get(req.params.listeId, req.params.id);
        if (!liste) return res.status(404).json({ message: "Liste introuvable." });
        const { episode_id, titre, rss_url } = req.body;
        db.prepare("INSERT OR IGNORE INTO listes_podcast_episodes (liste_id, episode_id, titre, rss_url) VALUES (?, ?, ?, ?)").run(req.params.listeId, episode_id, titre || "", rss_url || "");
        return res.status(200).json({ message: "Épisode ajouté." });
    },

    supprimerEpisodeListe(req, res) {
        db.prepare("DELETE FROM listes_podcast_episodes WHERE liste_id = ? AND episode_id = ?").run(req.params.listeId, req.params.episodeId);
        return res.status(200).json({ message: "Épisode retiré." });
    },

    supprimerListePodcast(req, res) {
        const result = db.prepare("DELETE FROM listes_podcast WHERE id = ? AND user_id = ?").run(req.params.listeId, req.params.id);
        if (result.changes === 0) return res.status(404).json({ message: "Liste introuvable." });
        return res.status(200).json({ message: "Liste supprimée." });
    },

    // ── CRITIQUES ──
    getCritiquesFilm(req, res) {
        const critiques = db.prepare(`
            SELECT critiques.id, critiques.contenu, critiques.created_at,
                   utilisateurs.nom AS auteur, utilisateurs.id AS user_id
            FROM critiques
            JOIN utilisateurs ON critiques.user_id = utilisateurs.id
            WHERE critiques.film_id = ?
            ORDER BY critiques.created_at DESC
        `).all(req.params.filmId);

        return res.status(200).json(critiques);
    },

    saveCritique(req, res) {
        const utilisateur = db.prepare(
            "SELECT id FROM utilisateurs WHERE id = ?"
        ).get(req.params.id);

        if (!utilisateur) {
            return res.status(404).json({ message: "Utilisateur introuvable." });
        }

        const { film_id, contenu } = req.body;

        if (!contenu || contenu.trim().length === 0) {
            return res.status(400).json({ message: "Le contenu ne peut pas être vide." });
        }

        db.prepare(`
            INSERT INTO critiques (user_id, film_id, contenu)
            VALUES (?, ?, ?)
            ON CONFLICT(user_id, film_id) DO UPDATE SET contenu = excluded.contenu, created_at = datetime('now')
        `).run(req.params.id, film_id, contenu.trim());

        const critique = db.prepare(`
            SELECT critiques.id, critiques.contenu, critiques.created_at,
                   utilisateurs.nom AS auteur, utilisateurs.id AS user_id
            FROM critiques
            JOIN utilisateurs ON critiques.user_id = utilisateurs.id
            WHERE critiques.film_id = ? AND critiques.user_id = ?
        `).get(film_id, req.params.id);

        return res.status(200).json({ message: "Critique sauvegardée.", critique });
    },

    supprimerCritique(req, res) {
        const result = db.prepare(
            "DELETE FROM critiques WHERE film_id = ? AND user_id = ?"
        ).run(req.params.filmId, req.params.id);

        if (result.changes === 0) {
            return res.status(404).json({ message: "Critique introuvable." });
        }
        return res.status(200).json({ message: "Critique supprimée." });
    }
};

module.exports = usersController;