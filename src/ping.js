const {
  SlashCommandBuilder,
  MessageFlags,
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  ThumbnailBuilder, 
  SectionBuilder, 
} = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
      .setName("ping")
      .setDescription("Check latency"),

  async execute(interaction, client) {
      await interaction.deferReply({
          flags: MessageFlags.IsComponentsV2,
      });

      const apiLatency = Math.round(client.ws.ping);

      let dbLatency = "N/A";
      let dbStart = Date.now();
      try {
          const { db } = require("../Database/sqlite");
          dbStart = Date.now();
          await new Promise((resolve, reject) => {
              db.get("SELECT 1", (err) => {
                  if (err) reject(err);
                  else resolve();
              });
          });
          dbLatency = `${Date.now() - dbStart}ms`;
      } catch (err) {
          console.error("Database Ping Error:", err);
          dbLatency = "Error";
      }

      const responseTime = Date.now() - interaction.createdTimestamp;
      const botAvatar = client.user.displayAvatarURL({ format: 'png', size: 1024 })

      const container = new ContainerBuilder()
          .setAccentColor(0xFFF4B1) 
          .addTextDisplayComponents(
              new TextDisplayBuilder().setContent(
                  "## Pinged 👾"
              )
          )

          .addSeparatorComponents(
              new SeparatorBuilder().setDivider(true)
          )
.addSectionComponents(new SectionBuilder()
                      .setThumbnailAccessory(new ThumbnailBuilder().setURL(botAvatar))
                      
          .addTextDisplayComponents(
              new TextDisplayBuilder().setContent(
                  `**Response Time:** \`${responseTime}ms\`\n` +
                  `**API Latency:** \`${apiLatency}ms\`\n` +
                  `**Database Latency:** \`${dbLatency}\``
              )
              ) 
          );

      await interaction.editReply({
          flags: MessageFlags.IsComponentsV2,
          components: [container],
      });
  },
};