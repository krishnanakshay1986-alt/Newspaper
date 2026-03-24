require('dotenv').config();
const { REST, Routes } = require('discord.js');
const fs = require('fs');
const path = require('path');

const commands = [];
const sCommandsPath = path.join(__dirname, 'sCommands');
const sCommandFiles = fs.readdirSync(sCommandsPath).filter(file => file.endsWith('.js'));

for (const file of sCommandFiles) {
    const filePath = path.join(sCommandsPath, file);
    const command = require(filePath);
    if ('data' in command && 'execute' in command) {
        commands.push(command.data.toJSON());
    }
}

const rest = new REST({ version: '10' }).setToken(process.env.TOKEN);

(async () => {
    try {
        const guildId = process.env.GUILD_ID;
        if (!guildId) {
            console.error('Error: GUILD_ID is not defined in environment variables.');
            process.exit(1);
        }

        console.log(`Started refreshing ${commands.length} guild (/) commands for Guild ID: ${guildId}`);

        const data = await rest.put(
            Routes.applicationGuildCommands(process.env.CLIENT_ID, guildId),
            { body: commands },
        );

        console.log(`Successfully reloaded ${data.length} guild (/) commands.`);
    } catch (error) {
        console.error(error);
    }
})();
