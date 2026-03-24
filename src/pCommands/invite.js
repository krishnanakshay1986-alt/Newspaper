const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

const clientId = process.env.CLIENT_ID;

module.exports = {
    name: 'invite',
    description: 'Invite Pathram!',
    async execute(message, args, client) {
        const inviteUrl =
            `https://discord.com/oauth2/authorize` +
            `?client_id=${clientId || client.user.id}` +
            `&scope=bot%20applications.commands` +
            `&permissions=274877975552`;

        const embed = new EmbedBuilder()
            .setColor(0xFFF4B1)
            .setTitle('Invite Pathram')
            .setDescription(
                "Invite **Pathram** using the button below to get Kerala's daily updates.\n\n" +
                "-# Tip: **You can always adjust permissions per-channel after inviting.**"
            );

        const buttons = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setStyle(ButtonStyle.Link)
                .setLabel('Invite Pathram')
                .setURL(inviteUrl)
        );

        await message.channel.send({ embeds: [embed], components: [buttons] });
    }
};
