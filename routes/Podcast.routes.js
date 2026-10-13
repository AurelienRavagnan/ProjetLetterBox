const express = require("express");
const router = express.Router();

const podcastController = require("../controllers/Podcast.controller");
const authMiddleware = require("../middlewares/auth.middleware");

const db = require("../db/database");

// ── MIDDLEWARE ADMIN ──
function adminMiddleware(req, res, next) {
    const utilisateur = db.prepare(
        "SELECT id, role FROM utilisateurs WHERE id = ?"
    ).get(req.userId);

    if (!utilisateur || utilisateur.role !== "admin") {
        return res.status(403).json({
            message: "Accès réservé aux administrateurs."
        });
    }

    next();
}
// ── ROUTES PUBLIQUES ──
router.get(
    "/sources",
    podcastController.getSources.bind(podcastController)
);

router.get(
    "/feed",
    podcastController.getFeed.bind(podcastController)
);

// ── ROUTES ADMIN ──
router.post(
    "/sources",
    authMiddleware,
    adminMiddleware,
    podcastController.ajouterSource.bind(podcastController)
);

router.delete(
    "/sources/:id",
    authMiddleware,
    adminMiddleware,
    podcastController.supprimerSource.bind(podcastController)
);

module.exports = router;