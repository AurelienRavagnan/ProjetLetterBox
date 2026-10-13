const db = require("../db/database");
const Parser = require("rss-parser");

const parser = new Parser();

const podcastController = {

    // GET /api/podcast/sources — liste des sources (publique)
    getSources(req, res) {
        const sources = db.prepare(
            "SELECT * FROM podcast_sources ORDER BY created_at ASC"
        ).all();

        return res.status(200).json(sources);
    },

    // GET /api/podcast/feed?url=... — parser un flux RSS complet
    async getFeed(req, res) {
        const { url } = req.query;
        if (!url) return res.status(400).json({ message: "URL requise." });

        try {
            const feed = await parser.parseURL(url);

            const items = feed.items.map((item, index) => ({
                guid:        item.guid || item.link || item.title,
                title:       item.title || "Sans titre",
                pubDate:     item.pubDate || item.isoDate || null,
                description: item.contentSnippet || item.content || item.summary || "",
                enclosure:   item.enclosure ? { link: item.enclosure.url } : null,
                link:        item.link || null,
                episode:     item.itunes?.episode || null,
                _index:      index
            }));

            return res.status(200).json({
                feed: {
                    title:       feed.title || "",
                    description: feed.description || "",
                    author:      feed.itunes?.author || feed.author || "",
                    image:       feed.image?.url || feed.itunes?.image || ""
                },
                items
            });

        } catch (err) {
            console.error("Erreur parsing RSS :", err.message);
            return res.status(500).json({ message: "Impossible de parser le flux RSS." });
        }
    },

    // POST /api/podcast/sources — ajouter une source (admin)
    ajouterSource(req, res) {
        const { nom, rss_url } = req.body;

        if (!nom || !rss_url) {
            return res.status(400).json({
                message: "Nom et URL RSS requis."
            });
        }

        const existante = db.prepare(
            "SELECT id FROM podcast_sources WHERE rss_url = ?"
        ).get(rss_url);

        if (existante) {
            return res.status(409).json({
                message: "Ce podcast est déjà ajouté."
            });
        }

        const result = db.prepare(
            "INSERT INTO podcast_sources (nom, rss_url) VALUES (?, ?)"
        ).run(nom, rss_url);

        return res.status(201).json({
            message: "Podcast ajouté.",
            source: {
                id: result.lastInsertRowid,
                nom,
                rss_url
            }
        });
    },

    // DELETE /api/podcast/sources/:id — supprimer une source (admin)
    supprimerSource(req, res) {
        const result = db.prepare(
            "DELETE FROM podcast_sources WHERE id = ?"
        ).run(req.params.id);

        if (result.changes === 0) {
            return res.status(404).json({
                message: "Source introuvable."
            });
        }

        return res.status(200).json({
            message: "Podcast supprimé."
        });
    }
};

module.exports = podcastController;