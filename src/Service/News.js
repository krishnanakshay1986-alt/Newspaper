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

const sessionGuids = new Set();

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

function createContainer(title, thumbnail, content, isFullText = false) {
    const safeThumbnail = (typeof thumbnail === 'string' && thumbnail.length > 5) 
        ? thumbnail 
        : "https://i.ibb.co/FbTJztSb/pathram.gif";

    const container = new ContainerBuilder()
        .setAccentColor(0xFFF4B1)
        .addTextDisplayComponents(new TextDisplayBuilder().setContent(isFullText ? "## 📖 Full News" : "## 📰 Pathram News"))
        .addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small))
        .addTextDisplayComponents(new TextDisplayBuilder().setContent(`**${title || "News Updates"}**`))
        .addTextDisplayComponents(new TextDisplayBuilder().setContent(content || "No Description available")) 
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
    let cleaned = text.replace(/<br\s*\/?>/gi, '\n')
                      .replace(/<\/p>/gi, '\n')
                      .replace(/<p[^>]*>/gi, '');
    return he.decode(cleaned).replace(/<[^>]*>/g, '').replace(/[ \t]+/g, ' ').trim();
}

async function broadcastNews(client) {
    if (!fetch) return;

    console.log(`[${new Date().toLocaleTimeString()}] 🔎 Checking for news updates...`);

    for (const url of RSS_SOURCES) {
        try {
            const res = await fetch(url, { 
                headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36' } 
            });

            if (!res.ok) {
                console.error(`[HTTP Error] ${url} returned status ${res.status}`);
                continue;
            }

            const rawBody = await res.text();
            const trimmedBody = rawBody.trim();
            
            if (trimmedBody.startsWith('{')) {
                console.error(`[Feed Error] ${url} returned JSON instead of XML.`);
                continue;
            }

            if (!trimmedBody.startsWith('<')) {
                console.error(`[Feed Error] ${url} returned non-XML content: ${trimmedBody.slice(0, 100)}`);
                continue;
            }
            const feed = await parser.parseString(trimmedBody);

            if (!feed.items?.length) continue;

            // Reverse items to process oldest first to maintain chronological order
            const items = feed.items.slice().reverse();

            for (const item of items) {
                const currentGuid = item.guid || item.link || item.title;

                if (sessionGuids.has(currentGuid)) continue;

                const isProcessed = await new Promise((resolve) => {
                    db.get("SELECT news_id FROM news_articles WHERE title = ?", [item.title], (err, row) => {
                        if (err) {
                            console.error("DB Error in isProcessed:", err);
                            return resolve(false);
                        }
                        resolve(!!row);
                    });
                });

                if (isProcessed) {
                    sessionGuids.add(currentGuid);
                    continue;
                }

                // If this is the initial startup fetch, just mark everything as seen
                if (client._initialNewsFetch) {
                    sessionGuids.add(currentGuid);
                    continue;
                }

                sessionGuids.add(currentGuid); 
                console.log(`[NEW ARTICLE] Sending: ${item.title}`);

                const rawText = cleanText(item.contentEncoded || item.descriptionText || "");
                const shortBody = rawText.length > 300 ? rawText.slice(0, 300) + "..." : rawText;
                const newsId = Date.now().toString() + Math.floor(Math.random() * 1000);
                const imgUrl = extractNewsImage(item);

                db.run(
                    "INSERT INTO news_articles (news_id, title, full_text, image_url, created_at) VALUES (?, ?, ?, ?, ?)",
                    [newsId, item.title, rawText, imgUrl, Math.floor(Date.now() / 1000)]
                );
                
                // Update total_sent in stats
                db.run("UPDATE stats SET total_sent = total_sent + 1 WHERE id = 1");

                sessionGuids.add(currentGuid);

                const sendNews = async () => {
                    db.all("SELECT channel_id FROM settings", async (_, rows) => {
                        if (!rows) return;
                        for (const r of rows) {
                            const channel = client.channels.cache.get(r.channel_id) || 
                                           await client.channels.fetch(r.channel_id).catch(() => null);

                            if (!channel) continue;

                            const container = createContainer(item.title, imgUrl, shortBody);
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
                            }).catch(() => {});
                        }
                    });
                };
                sendNews();
            }
        } catch (err) { 
            console.error(`[Feed Error] Failed to parse: ${url}`);
            console.error(`Reason: ${err.message}`);
        }
    }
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

module.exports = { createContainer, broadcastNews, createPaginationRow, cleanText, extractNewsImage, db };
