const {
    ContainerBuilder,
    TextDisplayBuilder,
    SeparatorBuilder,
    SeparatorSpacingSize,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    MessageFlags
} = require("discord.js");

const { PREFIX } = require("../config/config");

module.exports = {
    name: "messageCreate",
    async execute(message, client) {

        if (message.author.bot) return;
        if (!message.guild) return;

        if (message.mentions.everyone) return;

        if (message.mentions.roles.size > 0) return;

        let content = message.content;
        let usedPrefix = null;

        const mentionRegex = new RegExp(`^<@!?${client.user.id}>`);
        const mentionMatch = content.match(mentionRegex);

        if (mentionMatch) {
            usedPrefix = mentionMatch[0];
        }

        if (!usedPrefix && content.startsWith(PREFIX)) {
            usedPrefix = PREFIX;
        }

        if (!usedPrefix) return;

        // Remove prefix / mention
        const args = content
            .slice(usedPrefix.length)
            .trim()
            .split(/ +/)
            .filter(Boolean);

        const commandName = args.shift()?.toLowerCase();

        if (!commandName && mentionMatch) {

            const container = new ContainerBuilder()
                .setAccentColor(0xFFF4B1)

                .addTextDisplayComponents(
                    new TextDisplayBuilder().setContent(
                        "## Welcome to Pathram!"
                    )
                )

                .addSeparatorComponents(
                    new SeparatorBuilder()
                        .setDivider(true)
                        .setSpacing(SeparatorSpacingSize.Small)
                )

                .addTextDisplayComponents(
                    new TextDisplayBuilder().setContent(
                        `- **Heyy ${message.author.username}**\n- **I am Pathram Your Friendly Daily News Bot.**\n- **Type </help:123456789012345678> for more info**`
                    )
                )

                .addSeparatorComponents(
                    new SeparatorBuilder()
                        .setDivider(true)
                        .setSpacing(SeparatorSpacingSize.Small)
                )

                .addActionRowComponents(
                    new ActionRowBuilder().addComponents(
                        new ButtonBuilder()
                            .setLabel("Invite")
                            .setStyle(ButtonStyle.Link)
                            .setURL(
                                `https://discord.com/oauth2/authorize?client_id=${client.user.id}&permissions=274878295104&scope=bot%20applications.commands`
                            ),

                        new ButtonBuilder()
                            .setLabel("Support")
                            .setStyle(ButtonStyle.Link)
                            .setURL("https://discord.gg/your-support-server"),

                        new ButtonBuilder()
                            .setLabel("Vote")
                            .setStyle(ButtonStyle.Link)
                            .setURL("https://top.gg/bot/your-bot-id/vote")
                    )
                );

            return message.reply({
                flags: MessageFlags.IsComponentsV2,
                components: [container]
            });
        }

        if (!commandName) return;

        const command = client.prefixCommands.get(commandName);
        if (!command) return;

        try {
            await command.execute(message, args, client);
        } catch (error) {
            console.error(error);
            message.reply("There was an error executing that command.");
        }
    }
};