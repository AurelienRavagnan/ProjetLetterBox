const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// ── ROUTES ──
const authRoutes = require("./routes/Auth.routes");
const usersRoutes = require("./routes/Users.routes");
const podcastRoutes = require("./routes/Podcast.routes");

app.use("/api/auth", authRoutes);
app.use("/api/users", usersRoutes);
app.use("/api/podcast", podcastRoutes);

// ── PAGE D'ENTRÉE ──
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "Connexion.html"));
});

app.get("/:page.html", (req, res) => {
    res.redirect(301, "/" + req.params.page);
});

app.get("/:page", (req, res) => {
    res.sendFile(path.join(__dirname, "public", req.params.page + ".html"));
});

app.listen(PORT, () => {
    console.log(`Serveur démarré sur le port ${PORT}`);
});