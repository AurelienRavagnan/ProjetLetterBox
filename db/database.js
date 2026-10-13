const Database = require("better-sqlite3");
const path = require("path");

const DB_PATH = path.join(__dirname, "letterbox.db");
const db = new Database(DB_PATH);

db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
    CREATE TABLE IF NOT EXISTS utilisateurs (
        id           INTEGER PRIMARY KEY AUTOINCREMENT,
        nom          TEXT    NOT NULL,
        email        TEXT    NOT NULL UNIQUE,
        mot_de_passe TEXT    NOT NULL,
        role         TEXT    NOT NULL DEFAULT 'user'
    );

    CREATE TABLE IF NOT EXISTS notes (
        id       INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id  INTEGER NOT NULL REFERENCES utilisateurs(id) ON DELETE CASCADE,
        film_id  TEXT    NOT NULL,
        note     INTEGER NOT NULL CHECK(note BETWEEN 1 AND 5),
        UNIQUE(user_id, film_id)
    );

    CREATE TABLE IF NOT EXISTS listes (
        id      INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL REFERENCES utilisateurs(id) ON DELETE CASCADE,
        nom     TEXT    NOT NULL
    );

    CREATE TABLE IF NOT EXISTS listes_films (
        id       INTEGER PRIMARY KEY AUTOINCREMENT,
        liste_id INTEGER NOT NULL REFERENCES listes(id) ON DELETE CASCADE,
        film_id  TEXT    NOT NULL,
        UNIQUE(liste_id, film_id)
    );

    CREATE TABLE IF NOT EXISTS podcast_sources (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        nom         TEXT NOT NULL,
        rss_url     TEXT NOT NULL UNIQUE,
        created_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS podcast_progression (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id     INTEGER NOT NULL REFERENCES utilisateurs(id) ON DELETE CASCADE,
        episode_id  TEXT    NOT NULL,
        rss_url     TEXT    NOT NULL,
        position    REAL    NOT NULL DEFAULT 0,
        duree       REAL    NOT NULL DEFAULT 0,
        titre       TEXT    NOT NULL DEFAULT '',
        updated_at  TEXT    NOT NULL DEFAULT (datetime('now')),
        UNIQUE(user_id, episode_id)
    );

    CREATE TABLE IF NOT EXISTS listes_podcast (
        id         INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id    INTEGER NOT NULL REFERENCES utilisateurs(id) ON DELETE CASCADE,
        nom        TEXT    NOT NULL,
        created_at TEXT    NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS listes_podcast_episodes (
        id         INTEGER PRIMARY KEY AUTOINCREMENT,
        liste_id   INTEGER NOT NULL REFERENCES listes_podcast(id) ON DELETE CASCADE,
        episode_id TEXT    NOT NULL,
        titre      TEXT    NOT NULL DEFAULT '',
        rss_url    TEXT    NOT NULL DEFAULT '',
        UNIQUE(liste_id, episode_id)
    );

    CREATE TABLE IF NOT EXISTS critiques (
        id         INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id    INTEGER NOT NULL REFERENCES utilisateurs(id) ON DELETE CASCADE,
        film_id    TEXT    NOT NULL,
        contenu    TEXT    NOT NULL,
        created_at TEXT    NOT NULL DEFAULT (datetime('now')),
        UNIQUE(user_id, film_id)
    );
`);

// ── Migration : ajout colonne role si elle n'existe pas encore ──
const colonnes = db.prepare("PRAGMA table_info(utilisateurs)").all();
const aRole = colonnes.some(c => c.name === "role");
if (!aRole) {
    db.exec("ALTER TABLE utilisateurs ADD COLUMN role TEXT NOT NULL DEFAULT 'user'");
}

// ── Podcast par défaut ──
const sourcesExistantes = db.prepare("SELECT COUNT(*) as count FROM podcast_sources").get();
if (sourcesExistantes.count === 0) {
    db.prepare(
        "INSERT INTO podcast_sources (nom, rss_url) VALUES (?, ?)"
    ).run("Le Pire Podcast Cinéma", "https://anchor.fm/s/1068a7a6c/podcast/rss");
}

module.exports = db;