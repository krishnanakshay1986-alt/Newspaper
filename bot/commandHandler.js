const fs = require('fs');
const path = require('path');

function loadCommands(client) {
    // Load Slash Commands
    client.commands = new Map();
    const sCommandsPath = path.join(__dirname, '..', 'sCommands');
    const sCommandFiles = fs.readdirSync(sCommandsPath).filter(file => file.endsWith('.js'));

    for (const file of sCommandFiles) {
        const filePath = path.join(sCommandsPath, file);
        const command = require(filePath);
        if ('data' in command && 'execute' in command) {
            client.commands.set(command.data.name, command);
        } else {
            console.log(`[WARNING] The slash command at ${filePath} is missing a required "data" or "execute" property.`);
        }
    }

    // Load Prefix Commands
    client.prefixCommands = new Map();
    const pCommandsPath = path.join(__dirname, '..', 'pCommands');
    const pCommandFiles = fs.readdirSync(pCommandsPath).filter(file => file.endsWith('.js'));

    for (const file of pCommandFiles) {
        const filePath = path.join(pCommandsPath, file);
        const command = require(filePath);
        if ('name' in command && 'execute' in command) {
            client.prefixCommands.set(command.name, command);
            if (command.aliases && Array.isArray(command.aliases)) {
                command.aliases.forEach(alias => client.prefixCommands.set(alias, command));
            }
        } else {
            console.log(`[WARNING] The prefix command at ${filePath} is missing a required "name" or "execute" property.`);
        }
    }

    console.log(`Successfully loaded ${client.commands.size} slash commands and ${client.prefixCommands.size} prefix commands.`);
}

module.exports = { loadCommands };
