const jwt = require("jsonwebtoken");

const SECRET_KEY = "SECRET_KEY";

function authMiddleware(req, res, next) {
    const authorizationHeader = req.headers.authorization;

    if (!authorizationHeader) {
        return res.status(401).json({ error: "Token manquant." });
    }

    const [scheme, token] = authorizationHeader.split(" ");

    if (scheme !== "Bearer" || !token) {
        return res.status(401).json({ error: "Format du token invalide." });
    }

    try {
        const decoded = jwt.verify(token, SECRET_KEY);
        req.userId = decoded.id; // Disponible dans toutes les routes suivantes
        return next();
    } catch (error) {
        return res.status(401).json({ error: "Token invalide ou expiré." });
    }
}

module.exports = authMiddleware;
