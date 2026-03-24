const {
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    MessageFlags,
    ContainerBuilder,
    TextDisplayBuilder,
    SeparatorBuilder,
    SeparatorSpacingSize
} = require('discord.js');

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
                if (!interaction.replied && !interaction.deferred) {
                    await interaction.reply({ content: 'There was an error executing this command!', ephemeral: true });
                }
            }
        }

        // 2. FILTER SELECT MENU
        if (interaction.isStringSelectMenu() && interaction.customId.startsWith('filter_select_')) {
            const guildId = interaction.customId.replace('filter_select_', '');
            const selectedFilters = interaction.values.join(',');

            const categoryLabels = {
                kerala: 'Kerala News',
                global: 'Global News',
                sports: 'Sports News'
            };
            const selectedLabels = interaction.values.map(v => `**${categoryLabels[v]}**`).join(', ');

            db.run(
                `UPDATE settings SET filters = ? WHERE guild_id = ?`,
                [selectedFilters, guildId],
                async (err) => {
                    if (err) {
                        console.error(err);
                        return interaction.reply({ content: 'Database Error.', ephemeral: true });
                    }

                    const container = new ContainerBuilder()
                        .setAccentColor(0xFFF4B1)
                        .addTextDisplayComponents(
                            new TextDisplayBuilder().setContent('## Filters Saved!')
                        )
                        .addSeparatorComponents(
                            new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
                        )
                        .addTextDisplayComponents(
                            new TextDisplayBuilder().setContent(
                                `Your selected categories: ${selectedLabels}\n\n` +
                                `-# News will shuffle between selected categories every 15 minutes.`
                            )
                        );

                    await interaction.update({
                        flags: MessageFlags.IsComponentsV2,
                        components: [container]
                    });
                }
            );
        }

        // 3. BUTTONS (Read More / Pagination)
        if (interaction.isButton()) {
            const parts = interaction.customId.split('_');
            const action = parts[0];
            const newsId = parts[1];
            const page = parseInt(parts[2]) || 0;

            db.get("SELECT * FROM news_articles WHERE news_id = ?", [newsId], async (err, newsItem) => {
                if (err || !newsItem) {
                    if (!interaction.replied && !interaction.deferred) {
                        await interaction.reply({
                            content: 'News not found. It may have expired — check a more recent post.',
                            ephemeral: true
                        }).catch(() => {});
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
                    const container = createContainer(newsItem.title, newsItem.image_url, pages[currentPage], true);

                    const components = [container];
                    const paginationRow = createPaginationRow(newsId, currentPage, pages.length);
                    if (paginationRow) components.push(paginationRow);

                    try {
                        const isEphemeral = interaction.message?.flags?.has(MessageFlags.Ephemeral);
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
    }
};
