const {
    MessageFlags,
    ContainerBuilder,
    TextDisplayBuilder,
    SeparatorBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    version: djsVersion,
} = require('discord.js');

const os = require('os');
const process = require('process');
const { db } = require('../Database/sqlite');

function formatUptime(ms) {
    const sec = Math.floor(ms / 1000);
    const days = Math.floor(sec / 86400);
    const hours = Math.floor((sec % 86400) / 3600);
    const mins = Math.floor((sec % 3600) / 60);
    return `${days}d ${hours}h ${mins}m`;
}

function formatBytes(bytes) {
    return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

module.exports = {
    name: 'status',
    description: 'View bot statistics',
    async execute(message, args, client) {
        db.get('SELECT total_sent FROM stats WHERE id = 1', (err, row) => {
            const totalSent = row?.total_sent || 0;

            db.all('SELECT guild_id FROM settings', (err, rows) => {
                const activeChannels = rows?.length || 0;
                const memoryUsed = formatBytes(process.memoryUsage().rss);
                const memoryTotal = formatBytes(os.totalmem());

                const container = new ContainerBuilder()
                    .setAccentColor(0xFFF4B1)
                    .addTextDisplayComponents(
                        new TextDisplayBuilder().setContent('## Bot Status')
                    )
                    .addSeparatorComponents(
                        new SeparatorBuilder().setDivider(true)
                    )
                    .addTextDisplayComponents(
                        new TextDisplayBuilder().setContent(
                            `**Status:** \`Online\`\n` +
                            `**Latency:** \`${Math.round(client.ws.ping)}ms\`\n` +
                            `**Library:** \`discord.js v${djsVersion}\`\n` +
                            `**Node.js:** \`${process.version}\`\n` +
                            `**Servers:** \`${client.guilds.cache.size}\`\n` +
                            `**Users:** \`${client.guilds.cache.reduce((a, g) => a + g.memberCount, 0)}\`\n` +
                            `**Active Channels:** \`${activeChannels}\`\n` +
                            `**Total News Sent:** \`${totalSent}\``
                        )
                    )
                    .addSeparatorComponents(
                        new SeparatorBuilder().setDivider(true)
                    )
                    .addTextDisplayComponents(
                        new TextDisplayBuilder().setContent(
                            `**System Information**\n` +
                            `OS: \`${os.type()} ${os.release()}\`\n` +
                            `CPU: \`${os.cpus().length} Cores\`\n` +
                            `Memory: \`${memoryUsed} / ${memoryTotal}\``
                        )
                    )
                    .addSeparatorComponents(
                        new SeparatorBuilder().setDivider(true)
                    )
                    .addActionRowComponents(
                        new ActionRowBuilder().addComponents(
                            new ButtonBuilder()
                                .setStyle(ButtonStyle.Secondary)
                                .setLabel(`BOT UPTIME : ${formatUptime(client.uptime)}`)
                                .setCustomId('uptime_bot')
                                .setDisabled(true),
                            new ButtonBuilder()
                                .setStyle(ButtonStyle.Secondary)
                                .setLabel(`SYSTEM UPTIME : ${formatUptime(os.uptime() * 1000)}`)
                                .setCustomId('uptime_system')
                                .setDisabled(true)
                        )
                    );

                message.channel.send({
                    flags: MessageFlags.IsComponentsV2,
                    components: [container],
                });
            });
        });
    }
};
