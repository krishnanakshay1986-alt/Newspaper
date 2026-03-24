require('dotenv').config();
const {
    Client,
    GatewayIntentBits
} = require('discord.js');

const keep_alive = require('./Service/keep_alive.js');
const { db, init: initDb } = require('./Database/sqlite');
const { loadCommands } = require('./Handlers/commandHandler');
const { loadEvents } = require('./Handlers/eventHandler');
const { broadcastNews } = require('./Service/News');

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

        // Initial news check - mark existing news as seen
        setTimeout(async () => {
            client._initialNewsFetch = true;
            await broadcastNews(client);
            client._initialNewsFetch = false;
            console.log("[SYSTEM] Initial news sync complete. Monitoring for new updates...");
        }, 5000);

        // 15-minute interval for news updates
        setInterval(() => broadcastNews(client), 15 * 60 * 1000);

    } catch (error) {
        console.error("Initialization error:", error);
    }
})();
