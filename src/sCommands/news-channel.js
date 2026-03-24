const {
    SlashCommandBuilder,
    PermissionFlagsBits,
    MessageFlags,
    ContainerBuilder,
    TextDisplayBuilder,
    SeparatorBuilder,
    ActionRowBuilder,
    StringSelectMenuBuilder,
    StringSelectMenuOptionBuilder,
    SeparatorSpacingSize
} = require('discord.js');
const { db } = require('../Database/sqlite');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('set-channel')
        .setDescription('Set the news channel and choose your news filters')
        .addChannelOption(opt =>
            opt.setName('channel').setDescription('The channel to send news to').setRequired(true)
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    async execute(interaction, client) {
        const channel = interaction.options.getChannel('channel');

        db.run(
            `INSERT OR REPLACE INTO settings (guild_id, channel_id, filters) VALUES (?, ?, ?)`,
            [interaction.guildId, channel.id, 'kerala'],
            async (err) => {
                if (err) {
                    console.error(err);
                    return interaction.reply({ content: 'Database Error.', ephemeral: true });
                }

                const selectMenu = new StringSelectMenuBuilder()
                    .setCustomId(`filter_select_${interaction.guildId}`)
                    .setPlaceholder('Select one or more news categories...')
                    .setMinValues(1)
                    .setMaxValues(3)
                    .addOptions(
                        new StringSelectMenuOptionBuilder()
                            .setLabel('Kerala News')
                            .setDescription('Latest Kerala news in Malayalam')
                            .setValue('kerala'),
                        new StringSelectMenuOptionBuilder()
                            .setLabel('Global News')
                            .setDescription('World news in English')
                            .setValue('global'),
                        new StringSelectMenuOptionBuilder()
                            .setLabel('Sports News')
                            .setDescription('Sports news in English')
                            .setValue('sports')
                    );

                const container = new ContainerBuilder()
                    .setAccentColor(0xFFF4B1)
                    .addTextDisplayComponents(
                        new TextDisplayBuilder().setContent('## News Channel Set!')
                    )
                    .addSeparatorComponents(
                        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
                    )
                    .addTextDisplayComponents(
                        new TextDisplayBuilder().setContent(
                            `News will be delivered to ${channel.toString()}\n\n**Now choose your news filters below:**`
                        )
                    )
                    .addActionRowComponents(
                        new ActionRowBuilder().addComponents(selectMenu)
                    );

                await interaction.reply({
                    flags: MessageFlags.IsComponentsV2,
                    components: [container]
                });
            }
        );
    }
};
