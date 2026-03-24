const { ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags } = require('discord.js');

module.exports = {
    name: 'interactionCreate',
    async execute(interaction, client) {
        const { createContainer, createPaginationRow } = require('../Service/News');
        const { db } = require('../Database/sqlite');

        // 1. SLASH COMMANDS
        if (interaction.isChatInputCommand()) {
            const command = client.commands.get(interaction.commandName);

            if (!command) return;

            try {
                await command.execute(interaction, client);
            } catch (error) {
                console.error(error);
                await interaction.reply({ content: 'There was an error while executing this command!', ephemeral: true });
            }
        }

        // 2. BUTTONS (Read More/Pagination)
        if (interaction.isButton()) {
            const parts = interaction.customId.split('_');
            const action = parts[0];
            const newsId = parts[1];
            const page = parseInt(parts[2]) || 0;
            
            // Fetch from Database
            db.get("SELECT * FROM news_articles WHERE news_id = ?", [newsId], async (err, newsItem) => {
                if (err) {
                    console.error("DB Error in interactionCreate:", err);
                    if (!interaction.replied && !interaction.deferred) {
                        await interaction.reply({ content: "Database Error.", ephemeral: true }).catch(() => {});
                    }
                    return;
                }
                if (!newsItem) {
                    console.log(`[DEBUG] News item not found for ID: ${newsId}`);
                    if (!interaction.replied && !interaction.deferred) {
                        await interaction.reply({ content: "Please wait a moment for the news to load, or check a more recent post.", ephemeral: true }).catch(() => {});
                    }
                    return;
                }

                if (action === 'expand' || action === 'page') {
                    const PAGE_SIZE = 1800;
                    const pages = [];
                    const fullText = newsItem.full_text || "";
                    
                    if (fullText.length === 0) {
                        pages.push("No content available.");
                    } else {
                        for (let i = 0; i < fullText.length; i += PAGE_SIZE) {
                            pages.push(fullText.substring(i, i + PAGE_SIZE));
                        }
                    }

                    const currentPage = Math.max(0, Math.min(page, pages.length - 1));
                    const contentToShow = pages[currentPage];
                    const container = createContainer(newsItem.title, newsItem.image_url, contentToShow, true);

                    const components = [container];
                    const paginationRow = createPaginationRow(newsId, currentPage, pages.length);
                    
                    if (paginationRow) {
                        components.push(paginationRow);
                    }

                    try {
                        const isEphemeral = interaction.message.flags && interaction.message.flags.has(MessageFlags.Ephemeral);
                        if (isEphemeral || action === 'page') {
                            await interaction.update({ components, flags: MessageFlags.IsComponentsV2 });
                        } else {
                            await interaction.reply({ 
                                components, 
                                flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral 
                            });
                        }
                    } catch (error) {
                        console.error("Interaction Reply Error:", error);
                    }
                }
            });
        }
    },
};
