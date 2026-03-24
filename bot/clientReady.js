const { ActivityType } = require('discord.js');

module.exports = {
    name: 'clientReady',
    once: true,
    execute(client) {
        console.log(`Pathram Online: ${client.user.tag}`);
        client.user.setActivity('Kerala News', { type: ActivityType.Watching });
    },
};
