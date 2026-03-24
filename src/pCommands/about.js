const {
    MessageFlags,
    ContainerBuilder,
    TextDisplayBuilder,
    SectionBuilder,
    ThumbnailBuilder,
    SeparatorBuilder,
    SeparatorSpacingSize,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle
} = require('discord.js');
const { db } = require('../Database/sqlite');

module.exports = {
    name: 'about',
    description: 'About Pathram',
    async execute(message, args, client) {
        const devId = '1467553291444686848';

        db.get('SELECT total_sent FROM stats WHERE id = 1', async (err, row) => {
            if (err) {
                console.error(err);
                return message.channel.send('Database error.');
            }

            const totalNews = row?.total_sent ?? 0;
            const totalServers = client.guilds.cache.size;
            const totalUsers = client.guilds.cache.reduce((a, g) => a + g.memberCount, 0);

            const developer = await client.users.fetch(devId).catch(() => null);
            const devAvatarURL = developer
                ? developer.displayAvatarURL({ size: 256, extension: 'png' })
                : client.user.displayAvatarURL({ size: 256 });

            const buttons = new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setLabel('Support')
                    .setStyle(ButtonStyle.Link)
                    .setURL('https://discord.gg/YOUR_SUPPORT_SERVER'),
                new ButtonBuilder()
                    .setLabel('Invite')
                    .setStyle(ButtonStyle.Link)
                    .setURL(
                        `https://discord.com/oauth2/authorize?client_id=${client.user.id}&scope=bot%20applications.commands&permissions=274877975552`
                    ),
                new ButtonBuilder()
                    .setLabel('Vote')
                    .setStyle(ButtonStyle.Link)
                    .setURL('https://top.gg/bot/YOUR_BOT_ID/vote')
            );

            const container = new ContainerBuilder()
                .setAccentColor(0xFFF4B1)
                .addTextDisplayComponents(
                    new TextDisplayBuilder().setContent('## About Pathram')
                )
                .addSeparatorComponents(
                    new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
                )
                .addSectionComponents(
                    new SectionBuilder()
                        .addTextDisplayComponents(
                            new TextDisplayBuilder().setContent(
                                "**Pathram is your server's dedicated real-time newspaper, delivering trusted Kerala and global news directly into Discord channels.**"
                            )
                        )
                        .setThumbnailAccessory(
                            new ThumbnailBuilder().setURL(client.user.displayAvatarURL({ size: 256 }))
                        )
                )
                .addTextDisplayComponents(
                    new TextDisplayBuilder().setContent(
                        '**No ads. No clutter. Just clean, fast, and reliable news updates.**'
                    )
                )
                .addSeparatorComponents(
                    new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
                )
                .addTextDisplayComponents(
                    new TextDisplayBuilder().setContent(
                        `> **Quick Stats:**\n` +
                        `> **Total News Sent:** \`${totalNews}\`\n` +
                        `> **Total Servers:** \`${totalServers}\`\n` +
                        `> **Total Users:** \`${totalUsers}\``
                    )
                )
                .addSeparatorComponents(
                    new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
                )
                .addSectionComponents(
                    new SectionBuilder()
                        .setThumbnailAccessory(
                            new ThumbnailBuilder().setURL(devAvatarURL)
                        )
                        .addTextDisplayComponents(
                            new TextDisplayBuilder().setContent(
                                `> **Developer:**\n` +
                                `> **[@Argon](https://discord.com/users/1467553291444686848)**\n` +
                                `> **Developer & Creator of Pathram**\n` +
                                `> *Specialized in JavaScript, Python & Discord bot development.*`
                            )
                        )
                )
                .addActionRowComponents(buttons);

            const sent = await message.channel.send({
                flags: MessageFlags.IsComponentsV2,
                components: [container],
            });

            setTimeout(() => {
                sent.delete().catch(() => {});
            }, 60_000);
        });
    }
};
