const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const dbPath = path.join(__dirname, 'pathram.db');
const db = new sqlite3.Database(dbPath);

function init() {
    return new Promise((resolve, reject) => {
        db.serialize(() => {
            // Channel settings
            db.run("CREATE TABLE IF NOT EXISTS settings (guild_id TEXT PRIMARY KEY, channel_id TEXT)");

            // Bot Stats
            db.run("CREATE TABLE IF NOT EXISTS stats (id INTEGER PRIMARY KEY, last_guid TEXT, total_sent INTEGER)");

            // PERSISTENCE: This table prevents "Read More" from breaking after restarts
            db.run(`CREATE TABLE IF NOT EXISTS news_articles (
                news_id TEXT PRIMARY KEY,
                title TEXT,
                full_text TEXT,
                image_url TEXT,
                created_at INTEGER
            )`);

            db.get("SELECT * FROM stats WHERE id = 1", (err, row) => {
                if (err) return reject(err);
                if (!row) {
                    db.run("INSERT INTO stats (id, last_guid, total_sent) VALUES (1, '', 0)", (err) => {
                        if (err) return reject(err);
                        resolve();
                    });
                } else {
                    resolve();
                }
            });
        });
    });
}

module.exports = { db, init };
