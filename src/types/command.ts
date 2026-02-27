import {
    SlashCommandBuilder,
    SlashCommandSubcommandsOnlyBuilder,
    ChatInputCommandInteraction,
    ButtonInteraction,
} from 'discord.js';

export interface Command {
    data:
    | SlashCommandBuilder
    | SlashCommandSubcommandsOnlyBuilder
    | Omit<SlashCommandBuilder, 'addSubcommand' | 'addSubcommandGroup'>;
    execute(interaction: ChatInputCommandInteraction): Promise<void>;
    // Optional: handle button interactions for this command's buttons
    handleButton?(interaction: ButtonInteraction): Promise<void>;
}