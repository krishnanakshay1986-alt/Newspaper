const {
  AuditLogEvent,
  ContainerBuilder,
  TextDisplayBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags
} = require("discord.js");

module.exports = {
  name: "guildCreate",
  async execute(guild, client) {

      let inviter = null;

      try {
          const logs = await guild.fetchAuditLogs({
              type: AuditLogEvent.BotAdd,
              limit: 5,
          });

          const entry = logs.entries.find(
              e => e.target?.id === client.user.id
          );

          inviter = entry?.executor || null;
      } catch {
          inviter = null;
      }

      // Fallback: owner (ONLY if inviter not found)
      if (!inviter) {
          const owner = await guild.fetchOwner().catch(() => null);
          inviter = owner?.user ?? null;
      }

      if (!inviter) return;

      const container = new ContainerBuilder()
          .setAccentColor(0xFFF4B1)
          .addTextDisplayComponents(
              new TextDisplayBuilder().setContent(
                  `## Thanks for adding Pathram`
              )
          )
          .addTextDisplayComponents(
              new TextDisplayBuilder().setContent(
                  `Hey **${inviter.username}**, thanks for adding **Pathram News Bot** to **${guild.name}**.\n\n` +
                  `Use \`/news-channel\` to start receiving real-time news instantly.`
              )
          );

      const row = new ActionRowBuilder().addComponents(
          new ButtonBuilder()
              .setLabel("Invite")
              .setStyle(ButtonStyle.Link)
              .setURL(`https://discord.com/oauth2/authorize?client_id=${client.user.id}&scope=bot%20applications.commands&permissions=274877975552`),

          new ButtonBuilder()
              .setLabel("Support")
              .setStyle(ButtonStyle.Link)
              .setURL("https://discord.gg/YOUR_SUPPORT"),

          new ButtonBuilder()
              .setLabel("Vote")
              .setStyle(ButtonStyle.Link)
              .setURL("https://top.gg/bot/YOUR_BOT_ID")
      );

      container.addActionRowComponents(row);

      inviter.send({
          flags: MessageFlags.IsComponentsV2,
          components: [container],
      }).catch(() => {});
  },
};