import { SlashCommandBuilder, ChatInputCommandInteraction } from 'discord.js';
import { Command } from '../types/command';
import { api } from '../utils/apiClient';
import { buildNewsEmbed, buildErrorEmbed } from '../embeds/animeEmbeds';

export const newsCommand: Command = {
    data: new SlashCommandBuilder()
        .setName('news')
        .setDescription('Get the latest anime news')
        .addSubcommand((sub) =>
            sub.setName('ann').setDescription('Latest news from Anime News Network')
        )
        .addSubcommand((sub) =>
            sub.setName('reddit').setDescription('Latest posts from r/anime')
        )
        .addSubcommand((sub) =>
            sub.setName('all').setDescription('Combined news from ANN and Reddit')
        ),

    async execute(interaction: ChatInputCommandInteraction): Promise<void> {
        const subcommand = interaction.options.getSubcommand();
        await interaction.deferReply();

        try {
            switch (subcommand) {
                case 'ann': {
                    const news = await api.getANNNews();
                    if (!news.length) {
                        await interaction.editReply({
                            embeds: [buildErrorEmbed('No ANN news found at this time.')],
                        });
                        return;
                    }
                    await interaction.editReply({ embeds: [buildNewsEmbed(news, 'ann')] });
                    break;
                }

                case 'reddit': {
                    const news = await api.getRedditNews();
                    if (!news.length) {
                        await interaction.editReply({
                            embeds: [buildErrorEmbed('No Reddit posts found at this time.')],
                        });
                        return;
                    }
                    await interaction.editReply({ embeds: [buildNewsEmbed(news, 'reddit')] });
                    break;
                }

                case 'all': {
                    const [ann, reddit] = await Promise.all([
                        api.getANNNews(),
                        api.getRedditNews(),
                    ]);

                    const embeds = [];
                    if (ann.length) embeds.push(buildNewsEmbed(ann, 'ann'));
                    if (reddit.length) embeds.push(buildNewsEmbed(reddit, 'reddit'));

                    if (!embeds.length) {
                        await interaction.editReply({
                            embeds: [buildErrorEmbed('No news found at this time.')],
                        });
                        return;
                    }

                    // Discord allows up to 10 embeds per message
                    await interaction.editReply({ embeds });
                    break;
                }
            }
        } catch (error) {
            console.error(`[/news ${subcommand}] Error:`, error);
            await interaction.editReply({
                embeds: [buildErrorEmbed('Failed to fetch news. Is your API running?')],
            });
        }
    },
};