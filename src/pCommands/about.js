const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { db } = require('../Database/sqlite');

module.exports = {
    name: 'about',
    description: 'About Pathram',
    async execute(message, args, client) {
        const devId = '1467553291444686848';

        db.get('SELECT total_sent FROM stats WHERE id = 1', async (err, row) => {
            const totalNews = row?.total_sent ?? 0;
            const totalServers = client.guilds.cache.size;
            const totalUsers = client.guilds.cache.reduce((a, g) => a + g.memberCount, 0);

            const developer = await client.users.fetch(devId).catch(() => null);
            const devAvatarURL = developer
                ? developer.displayAvatarURL({ size: 256, extension: 'png' })
                : client.user.displayAvatarURL({ size: 256 });

            const embed = new EmbedBuilder()
                .setColor(0xFFF4B1)
                .setTitle('About Pathram')
                .setThumbnail(client.user.displayAvatarURL({ size: 256 }))
                .setDescription(
                    "**Pathram is your server's dedicated real-time newspaper, delivering trusted Kerala and global news directly into Discord channels.**\n\n" +
                    "**No ads. No clutter. Just clean, fast, and reliable news updates.**"
                )
                .addFields(
                    { name: 'Quick Stats', value:
                        `**Total News Sent:** \`${totalNews}\`\n` +
                        `**Total Servers:** \`${totalServers}\`\n` +
                        `**Total Users:** \`${totalUsers}\``
                    },
                    { name: 'Developer', value:
                        `**[@Argon](https://discord.com/users/1467553291444686848)**\n` +
                        `Developer & Creator of Pathram\n` +
                        `*Specialized in JavaScript, Python & Discord bot development.*`
                    }
                )
                .setFooter({ text: 'Powered By Argon / Aero Dev Hub', iconURL: devAvatarURL });

            const buttons = new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setLabel('Support')
                    .setStyle(ButtonStyle.Link)
                    .setURL('https://discord.gg/YOUR_SUPPORT_SERVER'),
                new ButtonBuilder()
                    .setLabel('Invite')
                    .setStyle(ButtonStyle.Link)
                    .setURL(`https://discord.com/oauth2/authorize?client_id=${client.user.id}&scope=bot%20applications.commands&permissions=274877975552`),
                new ButtonBuilder()
                    .setLabel('Vote')
                    .setStyle(ButtonStyle.Link)
                    .setURL('https://top.gg/bot/YOUR_BOT_ID/vote')
            );

            const sent = await message.channel.send({ embeds: [embed], components: [buttons] });

            setTimeout(() => {
                sent.delete().catch(() => {});
            }, 60_000);
        });
    }
};
