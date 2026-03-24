require('dotenv').config();
const {
    Client,
    GatewayIntentBits
} = require('discord.js');

const keep_alive = require('./Service/keep_alive.js');
const { db, init: initDb } = require('./Database/sqlite');
const { loadCommands } = require('./Handlers/commandHandler');
const { loadEvents } = require('./Handlers/eventHandler');
const { broadcastNews, sendLatestNews } = require('./Service/News');

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ]
});

(async () => {
    try {
        await initDb();
        loadCommands(client);
        loadEvents(client);
        await client.login(process.env.TOKEN);

        console.log("--- BOT ONLINE ---");

        // Clean up old news articles every 12 hours
        setInterval(() => {
            const expiry = Math.floor(Date.now() / 1000) - (3 * 24 * 60 * 60);
            db.run("DELETE FROM news_articles WHERE created_at < ?", [expiry]);
        }, 12 * 60 * 60 * 1000);

        // On startup: always send the latest article immediately
        setTimeout(async () => {
            await sendLatestNews(client);
            console.log("[SYSTEM] Startup news sent. Next broadcast in 15 minutes.");
        }, 5000);

        // Send news every 15 minutes
        setInterval(() => broadcastNews(client, false), 15 * 60 * 1000);

    } catch (error) {
        console.error("Initialization error:", error);
    }
})();
