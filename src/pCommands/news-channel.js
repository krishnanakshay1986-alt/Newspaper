const { MessageFlags, ContainerBuilder, TextDisplayBuilder, PermissionsBitField } = require('discord.js');
const { db } = require('../Database/sqlite');

module.exports = {
    name: 'set-channel',
    description: 'Select the channel for news updates',
    async execute(message, args, client) {
        if (!message.member.permissions.has(PermissionsBitField.Flags.Administrator)) {
            return message.channel.send('You need Administrator permission to use this command.');
        }

        const channel = message.mentions.channels.first();
        if (!channel) {
            return message.channel.send('Please mention a channel. Example: `pset-channel #news`');
        }

        db.run(
            `INSERT OR REPLACE INTO settings (guild_id, channel_id) VALUES (?, ?)`,
            [message.guildId, channel.id],
            (err) => {
                if (err) {
                    console.error(err);
                    return message.channel.send('Database Error.');
                }

                const container = new ContainerBuilder()
                    .addTextDisplayComponents(
                        new TextDisplayBuilder().setContent('**News channel set to** ' + channel.toString())
                    );

                message.channel.send({
                    components: [container],
                    flags: MessageFlags.IsComponentsV2,
                });
            }
        );
    }
};
