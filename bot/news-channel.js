const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags, ContainerBuilder, TextDisplayBuilder } = require('discord.js');
const { db } = require('../Database/sqlite');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('set-channel')
        .setDescription('Select the channel for news updates')
        .addChannelOption(opt => opt.setName('channel').setDescription('The channel').setRequired(true))
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
    async execute(interaction, client) {
        const channel = interaction.options.getChannel('channel');

        db.run(`INSERT OR REPLACE INTO settings (guild_id, channel_id) VALUES (?, ?)`, [interaction.guildId, channel.id], (err) => {
            if (err) {
                console.error(err);
                return interaction.reply({ content: "Database Error.", ephemeral: true });
            }
            const container = new ContainerBuilder().addTextDisplayComponents(new TextDisplayBuilder().setContent("**News channel set to** "  + channel.toString()))
            interaction.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
        });
    },
};
