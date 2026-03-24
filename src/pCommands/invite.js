const {
    MessageFlags,
    ContainerBuilder,
    TextDisplayBuilder,
    SeparatorBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
} = require('discord.js');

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

        const container = new ContainerBuilder()
            .setAccentColor(0xFFF4B1)
            .addTextDisplayComponents(
                new TextDisplayBuilder().setContent('## Invite Pathram')
            )
            .addSeparatorComponents(
                new SeparatorBuilder().setDivider(true)
            )
            .addTextDisplayComponents(
                new TextDisplayBuilder().setContent(
                    'Invite **Pathram** Using The Button Below To Invite And Get Kerala\'s Daily Updates..'
                )
            )
            .addActionRowComponents(
                new ActionRowBuilder().addComponents(
                    new ButtonBuilder()
                        .setStyle(ButtonStyle.Link)
                        .setLabel('Invite Pathram')
                        .setURL(inviteUrl)
                )
            )
            .addTextDisplayComponents(
                new TextDisplayBuilder().setContent(
                    '-# Tip: **You can always adjust permissions per-channel after inviting.**'
                )
            );

        await message.channel.send({
            flags: MessageFlags.IsComponentsV2,
            components: [container],
        });
    }
};
