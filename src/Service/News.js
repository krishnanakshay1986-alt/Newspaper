const {
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    MessageFlags,
    ContainerBuilder,
    TextDisplayBuilder,
    MediaGalleryBuilder,
    MediaGalleryItemBuilder,
    SeparatorBuilder,
    SeparatorSpacingSize
} = require('discord.js');
const Parser = require('rss-parser');
const he = require('he');
const { RSS_SOURCES } = require('../config/config');
const { db } = require('../Database/sqlite');
const { getUnixTimestamp } = require('../Utils/formatTime');

const parser = new Parser({
    customFields: {
        item: [
            ['content:encoded', 'contentEncoded'],
            ['media:content', 'mediaContent'],
            ['description', 'descriptionText'],
            ['media:thumbnail', 'mediaThumbnail']
        ]
    }
});

let fetch;
(async () => {
    fetch = (await import('node-fetch')).default;
})();

const CATEGORY_LABELS = {
    kerala: 'Kerala News',
    global: 'Global News',
    sports: 'Sports News'
};

function extractNewsImage(item) {
    const defaultImg = "https://i.ibb.co/FbTJztSb/pathram.gif";
    let imgUrl = null;

    if (item.mediaContent) {
        imgUrl = Array.isArray(item.mediaContent) ? item.mediaContent[0]?.$?.url : item.mediaContent.$?.url;
    }
    if (!imgUrl && item.mediaThumbnail?.$?.url) imgUrl = item.mediaThumbnail.$.url;
    if (!imgUrl && item.enclosure?.url) imgUrl = item.enclosure.url;

    if (!imgUrl) {
        const pool = (item.contentEncoded || "") + (item.descriptionText || "");
        const match = pool.match(/<img[^>]+src=["']([^"']+)["']/i);
        if (match?.[1]) imgUrl = match[1];
    }

    return (typeof imgUrl === 'string' && imgUrl.startsWith('http')) ? imgUrl : defaultImg;
}

function createContainer(title, thumbnail, content, isFullText = false, category = 'kerala') {
    const safeThumbnail = (typeof thumbnail === 'string' && thumbnail.length > 5)
        ? thumbnail
        : "https://i.ibb.co/FbTJztSb/pathram.gif";

    const headerLabel = isFullText
        ? "## Full News"
        : `## Pathram — ${CATEGORY_LABELS[category] || 'News'}`;

    const container = new ContainerBuilder()
        .setAccentColor(0xFFF4B1)
        .addTextDisplayComponents(new TextDisplayBuilder().setContent(headerLabel))
        .addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small))
        .addTextDisplayComponents(new TextDisplayBuilder().setContent(`**${title || "News Update"}**`))
        .addTextDisplayComponents(new TextDisplayBuilder().setContent(content || "No description available"))
        .addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small));

    if (safeThumbnail) {
        container.addMediaGalleryComponents(
            new MediaGalleryBuilder().addItems(
                new MediaGalleryItemBuilder().setURL(safeThumbnail)
            )
        );
    }

    const timestamp = getUnixTimestamp();
    container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`-# **Powered By Argon / Aero Dev Hub** | <t:${timestamp}:R>`)
    );

    return container;
}

function cleanText(text) {
    if (!text) return "";
    let cleaned = text
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/p>/gi, '\n')
        .replace(/<p[^>]*>/gi, '');
    return he.decode(cleaned).replace(/<[^>]*>/g, '').replace(/[ \t]+/g, ' ').trim();
}

// Fetch articles from a category's RSS feeds
async function fetchArticles(category) {
    if (!fetch) return [];
    const urls = RSS_SOURCES[category] || [];
    const articles = [];

    for (const url of urls) {
        try {
            const res = await fetch(url, {
                headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
            });
            if (!res.ok) { console.error(`[HTTP ${res.status}] ${url}`); continue; }

            const rawBody = await res.text();
            if (!rawBody.trim().startsWith('<')) { console.error(`[Non-XML] ${url}`); continue; }

            const feed = await parser.parseString(rawBody.trim());
            if (feed.items?.length) articles.push(...feed.items);
        } catch (err) {
            console.error(`[Feed Error] ${url} → ${err.message}`);
        }
    }

    return articles;
}

// Check if an article was already sent to a specific channel
function wasSentToChannel(channelId, title) {
    return new Promise((resolve) => {
        db.get(
            "SELECT 1 FROM sent_articles WHERE channel_id = ? AND title = ?",
            [channelId, title],
            (err, row) => resolve(!err && !!row)
        );
    });
}

// Mark article as sent to a channel
function markSentToChannel(channelId, title, category) {
    db.run(
        "INSERT OR IGNORE INTO sent_articles (channel_id, title, category, sent_at) VALUES (?, ?, ?, ?)",
        [channelId, title, category, Math.floor(Date.now() / 1000)]
    );
}

// Save full article content for "Read More" button
function saveArticle(newsId, title, fullText, imgUrl) {
    db.run(
        "INSERT OR IGNORE INTO news_articles (news_id, title, full_text, image_url, created_at) VALUES (?, ?, ?, ?, ?)",
        [newsId, title, fullText, imgUrl, Math.floor(Date.now() / 1000)]
    );
    db.run("UPDATE stats SET total_sent = total_sent + 1 WHERE id = 1");
}

// Send one article to a specific channel
async function sendArticleToChannel(client, channelId, item, category) {
    const channel = client.channels.cache.get(channelId) ||
                    await client.channels.fetch(channelId).catch((err) => {
                        console.error(`[CHANNEL ERROR] ${channelId}: ${err.message}`);
                        return null;
                    });
    if (!channel) return;

    const rawText = cleanText(item.contentEncoded || item.descriptionText || "");
    const shortBody = rawText.length > 300 ? rawText.slice(0, 300) + "..." : rawText;
    const newsId = Date.now().toString() + Math.floor(Math.random() * 1000);
    const imgUrl = extractNewsImage(item);

    saveArticle(newsId, item.title, rawText, imgUrl);
    markSentToChannel(channelId, item.title, category);

    const container = createContainer(item.title, imgUrl, shortBody, false, category);
    container.addActionRowComponents(
        new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId(`expand_${newsId}`)
                .setLabel("Read Full News")
                .setStyle(ButtonStyle.Primary)
        )
    );

    await channel.send({
        flags: MessageFlags.IsComponentsV2,
        components: [container]
    }).catch((err) => console.error(`[SEND ERROR] ${channelId}: ${err.message}`));
}

// Pick a random category from a list
function pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}

// Broadcast news to all channels — each channel gets a random category from its filters
async function broadcastNews(client) {
    if (!fetch) return;

    console.log(`[${new Date().toLocaleTimeString()}] Broadcasting news...`);

    db.all("SELECT channel_id, filters FROM settings", async (err, rows) => {
        if (err || !rows?.length) return;

        // Cache fetched articles per category to avoid re-fetching for same category
        const articleCache = {};

        for (const row of rows) {
            const filters = row.filters ? row.filters.split(',') : ['kerala'];
            const category = pickRandom(filters);

            if (!articleCache[category]) {
                articleCache[category] = await fetchArticles(category);
            }

            const articles = articleCache[category];
            if (!articles.length) continue;

            // Find latest article not yet sent to this channel
            let articleToSend = null;
            for (const item of articles) {
                const alreadySent = await wasSentToChannel(row.channel_id, item.title);
                if (!alreadySent) {
                    articleToSend = item;
                    break;
                }
            }

            if (!articleToSend) {
                console.log(`[INFO] No new ${category} articles for channel ${row.channel_id}`);
                continue;
            }

            console.log(`[SENDING] [${category}] ${articleToSend.title}`);
            await sendArticleToChannel(client, row.channel_id, articleToSend, category);
        }
    });
}

// On startup: always send the latest article from each channel's first filter
async function sendLatestNews(client) {
    if (!fetch) return;

    console.log(`[STARTUP] Sending latest news to all channels...`);

    db.all("SELECT channel_id, filters FROM settings", async (err, rows) => {
        if (err || !rows?.length) {
            console.log('[STARTUP] No channels configured yet.');
            return;
        }

        const articleCache = {};

        for (const row of rows) {
            const filters = row.filters ? row.filters.split(',') : ['kerala'];
            const category = filters[0]; // Use first filter on startup

            if (!articleCache[category]) {
                articleCache[category] = await fetchArticles(category);
            }

            const articles = articleCache[category];
            if (!articles.length) continue;

            // Find the latest article not yet sent to this channel
            let latest = null;
            for (const item of articles) {
                const alreadySent = await wasSentToChannel(row.channel_id, item.title);
                if (!alreadySent) {
                    latest = item;
                    break;
                }
            }

            if (!latest) {
                console.log(`[STARTUP] No new ${category} articles for channel ${row.channel_id}`);
                continue;
            }

            console.log(`[STARTUP] Sending [${category}]: ${latest.title}`);
            await sendArticleToChannel(client, row.channel_id, latest, category);
        }
    });
}

function createPaginationRow(newsId, currentPage, totalPages) {
    if (totalPages <= 1) return null;

    const row = new ActionRowBuilder();

    if (currentPage > 0) {
        row.addComponents(
            new ButtonBuilder()
                .setCustomId(`page_${newsId}_${currentPage - 1}`)
                .setLabel('Previous')
                .setStyle(ButtonStyle.Secondary)
        );
    }

    if (currentPage < totalPages - 1) {
        row.addComponents(
            new ButtonBuilder()
                .setCustomId(`page_${newsId}_${currentPage + 1}`)
                .setLabel('Next')
                .setStyle(ButtonStyle.Primary)
        );
    }

    return row;
}

module.exports = { createContainer, broadcastNews, sendLatestNews, createPaginationRow, cleanText, extractNewsImage, db };
