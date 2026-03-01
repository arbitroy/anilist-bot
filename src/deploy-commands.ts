import 'dotenv/config';
import { REST, Routes } from 'discord.js';
import { animeCommand } from './commands/anime';
import { newsCommand } from './commands/news';

const { DISCORD_TOKEN, APP_ID, GUILD_ID } = process.env;

if (!DISCORD_TOKEN || !APP_ID) {
    console.error('❌ Missing DISCORD_TOKEN or APP_ID in .env');
    process.exit(1);
}

const commands = [animeCommand, newsCommand].map((cmd) => cmd.data.toJSON());
const rest = new REST().setToken(DISCORD_TOKEN);

async function deployCommands() {
    try {
        console.log(`🔄 Registering ${commands.length} slash commands...`);

        if (GUILD_ID) {
            // Guild commands update instantly — best for dev/testing
            await rest.put(Routes.applicationGuildCommands(APP_ID!, GUILD_ID), {
                body: commands,
            });
            console.log(`✅ Registered commands to guild ${GUILD_ID} (instant update)`);
        } else {
            // Global commands take up to 1 hour to propagate
            await rest.put(Routes.applicationCommands(APP_ID!), {
                body: commands,
            });
            console.log('✅ Registered global commands (may take up to 1 hour to appear)');
        }
    } catch (error) {
        console.error('❌ Failed to register commands:', error);
        process.exit(1);
    }
}

deployCommands();