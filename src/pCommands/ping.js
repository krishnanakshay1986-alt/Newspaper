const {
    MessageFlags,
    ContainerBuilder,
    TextDisplayBuilder,
    SeparatorBuilder,
    ThumbnailBuilder,
    SectionBuilder,
} = require('discord.js');

module.exports = {
    name: 'ping',
    description: 'Check latency',
    async execute(message, args, client) {
        const sent = await message.channel.send('...');
        const responseTime = sent.createdTimestamp - message.createdTimestamp;
        const apiLatency = Math.round(client.ws.ping);

        let dbLatency = 'N/A';
        try {
            const { db } = require('../Database/sqlite');
            const dbStart = Date.now();
            await new Promise((resolve, reject) => {
                db.get('SELECT 1', (err) => {
                    if (err) reject(err);
                    else resolve();
                });
            });
            dbLatency = `${Date.now() - dbStart}ms`;
        } catch {
            dbLatency = 'Error';
        }

        const botAvatar = client.user.displayAvatarURL({ format: 'png', size: 1024 });

        const container = new ContainerBuilder()
            .setAccentColor(0xFFF4B1)
            .addTextDisplayComponents(
                new TextDisplayBuilder().setContent('## Pinged 👾')
            )
            .addSeparatorComponents(
                new SeparatorBuilder().setDivider(true)
            )
            .addSectionComponents(
                new SectionBuilder()
                    .setThumbnailAccessory(new ThumbnailBuilder().setURL(botAvatar))
                    .addTextDisplayComponents(
                        new TextDisplayBuilder().setContent(
                            `**Response Time:** \`${responseTime}ms\`\n` +
                            `**API Latency:** \`${apiLatency}ms\`\n` +
                            `**Database Latency:** \`${dbLatency}\``
                        )
                    )
            );

        await sent.edit({
            content: null,
            flags: MessageFlags.IsComponentsV2,
            components: [container],
        });
    }
};
