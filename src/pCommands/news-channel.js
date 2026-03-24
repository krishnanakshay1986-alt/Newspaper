const {
    MessageFlags,
    ContainerBuilder,
    TextDisplayBuilder,
    SeparatorBuilder,
    ActionRowBuilder,
    StringSelectMenuBuilder,
    StringSelectMenuOptionBuilder,
    SeparatorSpacingSize,
    PermissionsBitField
} = require('discord.js');
const { db } = require('../Database/sqlite');

module.exports = {
    name: 'set-channel',
    description: 'Set the news channel and choose your news filters',
    async execute(message, args, client) {
        if (!message.member.permissions.has(PermissionsBitField.Flags.Administrator)) {
            return message.channel.send('You need Administrator permission to use this command.');
        }

        const channel = message.mentions.channels.first();
        if (!channel) {
            return message.channel.send('Please mention a channel. Example: `p!set-channel #news`');
        }

        db.run(
            `INSERT OR REPLACE INTO settings (guild_id, channel_id, filters) VALUES (?, ?, ?)`,
            [message.guildId, channel.id, 'kerala'],
            async (err) => {
                if (err) {
                    console.error(err);
                    return message.channel.send('Database Error.');
                }

                const selectMenu = new StringSelectMenuBuilder()
                    .setCustomId(`filter_select_${message.guildId}`)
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

                await message.channel.send({
                    flags: MessageFlags.IsComponentsV2,
                    components: [container]
                });
            }
        );
    }
};
