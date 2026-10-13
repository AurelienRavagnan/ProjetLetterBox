const express = require("express");
const router = express.Router();
const usersController = require("../controllers/Users.controller");
const authMiddleware = require("../middlewares/auth.middleware");

// ── CRUD UTILISATEURS ──
router.get("/", usersController.getAllUsers.bind(usersController));
router.get("/:id", usersController.getUserById.bind(usersController));
router.post("/", authMiddleware, usersController.createUser.bind(usersController));
router.patch("/:id", authMiddleware, usersController.updateUser.bind(usersController));
router.delete("/:id", authMiddleware, usersController.deleteUser.bind(usersController));

// ── NOTES ──
router.get("/:id/notes", usersController.getNotes.bind(usersController));
router.get("/:id/notes/:filmId", usersController.getNoteFilm.bind(usersController));
router.post("/:id/notes", usersController.saveNote.bind(usersController));

// ── LISTES ──
router.get("/:id/listes", usersController.getListes.bind(usersController));
router.post("/:id/listes", usersController.creerListe.bind(usersController));
router.delete("/:id/listes/:listeId", usersController.supprimerListe.bind(usersController));

// ── FILMS DANS LES LISTES ──
router.post("/:id/listes/:listeId/films", usersController.ajouterFilmListe.bind(usersController));
router.delete("/:id/listes/:listeId/films/:filmId", usersController.retirerFilmListe.bind(usersController));

// ── PROGRESSION PODCAST ──
router.get("/:id/progressions", usersController.getProgressions.bind(usersController));
router.post("/:id/progressions", usersController.saveProgression.bind(usersController));
router.delete("/:id/progressions/:episodeId", usersController.deleteProgression.bind(usersController));

// ── LISTES PODCAST ──
router.get("/:id/listes-podcast", usersController.getListesPodcast.bind(usersController));
router.post("/:id/listes-podcast", usersController.creerListePodcast.bind(usersController));
router.delete("/:id/listes-podcast/:listeId", usersController.supprimerListePodcast.bind(usersController));
router.post("/:id/listes-podcast/:listeId/episodes", usersController.ajouterEpisodeListe.bind(usersController));
router.delete("/:id/listes-podcast/:listeId/episodes/:episodeId", usersController.supprimerEpisodeListe.bind(usersController));

// ── CRITIQUES ──
router.get("/films/:filmId/critiques", usersController.getCritiquesFilm.bind(usersController));
router.post("/:id/critiques", usersController.saveCritique.bind(usersController));
router.delete("/:id/critiques/:filmId", usersController.supprimerCritique.bind(usersController));

module.exports = router;