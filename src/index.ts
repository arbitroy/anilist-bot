import 'dotenv/config';
import {
    Client,
    GatewayIntentBits,
    Collection,
    Events,
    ChatInputCommandInteraction,
    ButtonInteraction,
    Interaction,
} from 'discord.js';
import { Command } from './types/command';
import { animeCommand } from './commands/anime';
import { newsCommand } from './commands/news';

// ─── Validate Environment ─────────────────────────────────────────────────────

const { DISCORD_TOKEN } = process.env;

if (!DISCORD_TOKEN) {
    console.error('❌ Missing DISCORD_TOKEN in .env');
    process.exit(1);
}

// ─── Setup Client ─────────────────────────────────────────────────────────────

const client = new Client({
    intents: [GatewayIntentBits.Guilds],
});

// Store commands in a Collection for fast lookup
const commands = new Collection<string, Command>();

const allCommands: Command[] = [animeCommand, newsCommand];

for (const command of allCommands) {
    commands.set(command.data.name, command);
}

// ─── Events ───────────────────────────────────────────────────────────────────

client.once(Events.ClientReady, (readyClient) => {
    console.log(`✅ Bot is online as ${readyClient.user.tag}`);
    console.log(`📋 Loaded ${commands.size} commands: ${[...commands.keys()].join(', ')}`);

    // Set bot activity
    readyClient.user.setActivity('anime 🍜', { type: 3 }); // Type 3 = Watching
});

client.on(Events.InteractionCreate, async (interaction: Interaction) => {
    // ── Slash Commands ──
    if (interaction.isChatInputCommand()) {
        const command = commands.get(interaction.commandName);

        if (!command) {
            console.warn(`Unknown command: ${interaction.commandName}`);
            return;
        }

        try {
            await command.execute(interaction as ChatInputCommandInteraction);
        } catch (error) {
            console.error(`[Command Error] /${interaction.commandName}:`, error);

            const errorMessage = { content: '❌ An error occurred while running this command.', ephemeral: true };

            if (interaction.replied || interaction.deferred) {
                await interaction.followUp(errorMessage);
            } else {
                await interaction.reply(errorMessage);
            }
        }
        return;
    }

    // ── Button Interactions ──
    if (interaction.isButton()) {
        // Route button to the command that owns it
        // Button custom IDs follow the pattern: {commandPrefix}_{action}_{page}
        const buttonInteraction = interaction as ButtonInteraction;
        const customId = buttonInteraction.customId;

        // Find which command handles this button
        for (const command of commands.values()) {
            if (command.handleButton) {
                // Check if the button belongs to this command's known prefixes
                const commandName = command.data.name;
                if (
                    customId.startsWith('trending') ||
                    customId.startsWith('airing') ||
                    customId.startsWith('search_')
                ) {
                    if (commandName === 'anime') {
                        try {
                            await command.handleButton(buttonInteraction);
                        } catch (error) {
                            console.error(`[Button Error] ${customId}:`, error);
                        }
                        return;
                    }
                }
            }
        }
    }
});

// ─── Error Handling ───────────────────────────────────────────────────────────

client.on(Events.Error, (error) => {
    console.error('Discord client error:', error);
});

process.on('unhandledRejection', (error) => {
    console.error('Unhandled promise rejection:', error);
});

// ─── Login ────────────────────────────────────────────────────────────────────

client.login(DISCORD_TOKEN);