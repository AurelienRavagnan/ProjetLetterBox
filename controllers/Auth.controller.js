const jwt = require("jsonwebtoken");
const db = require("../db/database");
const bcrypt = require("bcryptjs");

const DEMO_USERNAME = "admin";
const DEMO_PASSWORD = "1234";
const SECRET_KEY = "SECRET_KEY";
const createToken = (payload) => jwt.sign(payload, SECRET_KEY, { expiresIn: "1h" });

const authController = {

    login(req, res) {
        const { username, password, email, mot_de_passe } = req.body;

        if (username !== undefined || password !== undefined) {
            if (username === DEMO_USERNAME && password === DEMO_PASSWORD) {
                const token = createToken({ role: "admin-demo" });
                return res.status(200).json({ token });
            }
            return res.status(401).json({ error: "Identifiants invalides", message: "Identifiants invalides" });
        }

        if (typeof email !== "string" || typeof mot_de_passe !== "string") {
            return res.status(400).json({ message: "Email et mot de passe requis." });
        }

        const utilisateur = db.prepare(
            "SELECT * FROM utilisateurs WHERE email = ?"
        ).get(email);

        let ok = false;
        if (utilisateur) {
            try {
                ok = bcrypt.compareSync(mot_de_passe, utilisateur.mot_de_passe);
            } catch {
                ok = false;
            }
        }

        if (!ok) {
            return res.status(401).json({ error: "Identifiants invalides", message: "Email ou mot de passe incorrect." });
        }

        const { mot_de_passe: _, ...utilisateurSafe } = utilisateur;
        const token = createToken({ id: utilisateur.id });
        return res.status(200).json({
            message: "Connexion réussie.",
            utilisateur: utilisateurSafe,
            token
        });
    },

    register(req, res) {
        const { nom, email, mot_de_passe } = req.body;

        if (typeof nom !== "string" || typeof email !== "string" || typeof mot_de_passe !== "string") {
            return res.status(400).json({ message: "Nom, email et mot de passe requis." });
        }

        const emailExistant = db.prepare(
            "SELECT id FROM utilisateurs WHERE email = ?"
        ).get(email);

        if (emailExistant) {
            return res.status(409).json({ message: "Cette adresse e-mail est déjà utilisée." });
        }

        const motDePasseHash = bcrypt.hashSync(mot_de_passe, 10);
        const result = db.prepare(
            "INSERT INTO utilisateurs (nom, email, mot_de_passe) VALUES (?, ?, ?)"
        ).run(nom, email, motDePasseHash);

        const utilisateurSafe = { id: result.lastInsertRowid, nom, email };
        return res.status(201).json({ message: "Compte créé avec succès.", utilisateur: utilisateurSafe });
    },

    checkEmail(req, res) {
        const { email } = req.body;

        const existe = db.prepare(
            "SELECT id FROM utilisateurs WHERE email = ?"
        ).get(email);

        if (!existe) {
            return res.status(404).json({ message: "Aucun compte trouvé avec cet e-mail." });
        }

        return res.status(200).json({ message: "Email trouvé." });
    },

    resetPassword(req, res) {
        const { email, nouveau_mot_de_passe } = req.body;

        if (typeof email !== "string" || typeof nouveau_mot_de_passe !== "string") {
            return res.status(400).json({ message: "Email et nouveau mot de passe requis." });
        }

        const nouveauMotDePasseHash = bcrypt.hashSync(nouveau_mot_de_passe, 10);
        const result = db.prepare(
            "UPDATE utilisateurs SET mot_de_passe = ? WHERE email = ?"
        ).run(nouveauMotDePasseHash, email);

        if (result.changes === 0) {
            return res.status(404).json({ message: "Aucun compte trouvé avec cet e-mail." });
        }

        return res.status(200).json({ message: "Mot de passe mis à jour avec succès." });
    },

    logout(req, res) {
        return res.status(200).json({ message: "Déconnexion réussie." });
    }
};

module.exports = authController;