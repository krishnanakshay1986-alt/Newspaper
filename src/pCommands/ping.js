const { EmbedBuilder } = require('discord.js');

module.exports = {
    name: 'ping',
    description: 'Check latency',
    async execute(message, args, client) {
        const sent = await message.channel.send('Pinging...');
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

        const embed = new EmbedBuilder()
            .setColor(0xFFF4B1)
            .setTitle('Pinged!')
            .addFields(
                { name: 'Response Time', value: `\`${responseTime}ms\``, inline: true },
                { name: 'API Latency', value: `\`${apiLatency}ms\``, inline: true },
                { name: 'Database Latency', value: `\`${dbLatency}\``, inline: true }
            )
            .setThumbnail(client.user.displayAvatarURL({ size: 256 }));

        await sent.edit({ content: null, embeds: [embed] });
    }
};
