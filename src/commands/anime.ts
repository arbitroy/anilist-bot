import {
    SlashCommandBuilder,
    ChatInputCommandInteraction,
    ButtonInteraction,
} from 'discord.js';
import { Command } from '../types/command';
import { api } from '../utils/apiClient';
import {
    buildAnimeEmbed,
    buildAnimeListEmbeds,
    buildAiringEmbed,
    buildCompareEmbed,
    buildErrorEmbed,
    buildPaginationRow,
    AiringAnimeWithEpisode,
} from '../embeds/animeEmbeds';
import { AnimeDTO } from '../types/api';

export const animeCommand: Command = {
    data: new SlashCommandBuilder()
        .setName('anime')
        .setDescription('Browse and search anime via AniList')

        // /anime search [query] [page]
        .addSubcommand((sub) =>
            sub
                .setName('search')
                .setDescription('Search for an anime by title')
                .addStringOption((opt) =>
                    opt
                        .setName('query')
                        .setDescription('Anime title to search for')
                        .setRequired(true)
                )
                .addIntegerOption((opt) =>
                    opt
                        .setName('page')
                        .setDescription('Page number (default: 1)')
                        .setMinValue(1)
                )
        )

        // /anime info [id]
        .addSubcommand((sub) =>
            sub
                .setName('info')
                .setDescription('Get detailed info for an anime by its AniList ID')
                .addIntegerOption((opt) =>
                    opt
                        .setName('id')
                        .setDescription('AniList anime ID')
                        .setRequired(true)
                        .setMinValue(1)
                )
        )

        // /anime trending [page]
        .addSubcommand((sub) =>
            sub
                .setName('trending')
                .setDescription('Show currently trending anime')
                .addIntegerOption((opt) =>
                    opt
                        .setName('page')
                        .setDescription('Page number (default: 1)')
                        .setMinValue(1)
                )
        )

        // /anime airing [page]
        .addSubcommand((sub) =>
            sub
                .setName('airing')
                .setDescription('Show currently airing anime with next episode times')
                .addIntegerOption((opt) =>
                    opt
                        .setName('page')
                        .setDescription('Page number (default: 1)')
                        .setMinValue(1)
                )
        )

        // /anime random
        .addSubcommand((sub) =>
            sub
                .setName('random')
                .setDescription('Show a random anime from the trending list')
        )

        // /anime compare [title1] [title2]
        .addSubcommand((sub) =>
            sub
                .setName('compare')
                .setDescription('Compare two anime side by side')
                .addStringOption((opt) =>
                    opt
                        .setName('first')
                        .setDescription('First anime title')
                        .setRequired(true)
                )
                .addStringOption((opt) =>
                    opt
                        .setName('second')
                        .setDescription('Second anime title')
                        .setRequired(true)
                )
        ),

    async execute(interaction: ChatInputCommandInteraction): Promise<void> {
        const subcommand = interaction.options.getSubcommand();

        // Defer reply so we have time to fetch data
        await interaction.deferReply();

        try {
            switch (subcommand) {
                case 'search': {
                    const query = interaction.options.getString('query', true);
                    const page = interaction.options.getInteger('page') ?? 1;

                    const result = await api.searchAnime(query, page);

                    if (!result.media || result.media.length === 0) {
                        await interaction.editReply({
                            embeds: [buildErrorEmbed(`No anime found for **"${query}"**. Try a different title.`)],
                        });
                        return;
                    }

                    const [embed] = buildAnimeListEmbeds(result, `Search: "${query}"`, '🔍');
                    const hasMore = result.media.length === 10;

                    await interaction.editReply({
                        embeds: [embed],
                        components: [buildPaginationRow(page, hasMore, `search_${encodeURIComponent(query)}`)],
                    });
                    break;
                }

                case 'info': {
                    const id = interaction.options.getInteger('id', true);
                    const anime = await api.getAnimeById(id);
                    await interaction.editReply({ embeds: [buildAnimeEmbed(anime)] });
                    break;
                }

                case 'trending': {
                    const page = interaction.options.getInteger('page') ?? 1;
                    const result = await api.getTrendingAnime(page);

                    if (!result.media || result.media.length === 0) {
                        await interaction.editReply({
                            embeds: [buildErrorEmbed('Could not fetch trending anime. Try again later.')],
                        });
                        return;
                    }

                    const [embed] = buildAnimeListEmbeds(result, 'Trending Anime', '🔥');
                    const hasMore = result.media.length === 10;

                    await interaction.editReply({
                        embeds: [embed],
                        components: [buildPaginationRow(page, hasMore, 'trending')],
                    });
                    break;
                }

                case 'airing': {
                    const page = interaction.options.getInteger('page') ?? 1;
                    const result = await api.getAiringAnime(page);

                    if (!result.media || result.media.length === 0) {
                        await interaction.editReply({
                            embeds: [buildErrorEmbed('Could not fetch airing anime.')],
                        });
                        return;
                    }

                    // Map airing data — nextAiringEpisode fields come through as extra props
                    const airingAnimes: AiringAnimeWithEpisode[] = result.media.map((anime: AnimeDTO & {
                        nextAiringEpisode?: { episode: number; airingAt: number };
                    }) => ({
                        ...anime,
                        nextEpisode: anime.nextAiringEpisode?.episode,
                        airingAt: anime.nextAiringEpisode?.airingAt,
                    }));

                    const embed = buildAiringEmbed(airingAnimes);
                    const hasMore = result.media.length === 10;

                    await interaction.editReply({
                        embeds: [embed],
                        components: [buildPaginationRow(page, hasMore, 'airing')],
                    });
                    break;
                }

                case 'random': {
                    const result = await api.getTrendingAnime(1);

                    if (!result.media || result.media.length === 0) {
                        await interaction.editReply({
                            embeds: [buildErrorEmbed('Could not fetch anime for random selection.')],
                        });
                        return;
                    }

                    const randomAnime = result.media[Math.floor(Math.random() * result.media.length)];
                    const detailed = await api.getAnimeById(randomAnime.id);

                    await interaction.editReply({ embeds: [buildAnimeEmbed(detailed)] });
                    break;
                }

                case 'compare': {
                    const firstTitle = interaction.options.getString('first', true);
                    const secondTitle = interaction.options.getString('second', true);

                    const [resultA, resultB] = await Promise.all([
                        api.searchAnime(firstTitle, 1),
                        api.searchAnime(secondTitle, 1),
                    ]);

                    const animeA = resultA.media?.[0];
                    const animeB = resultB.media?.[0];

                    if (!animeA) {
                        await interaction.editReply({
                            embeds: [buildErrorEmbed(`Could not find an anime matching **"${firstTitle}"**.`)],
                        });
                        return;
                    }
                    if (!animeB) {
                        await interaction.editReply({
                            embeds: [buildErrorEmbed(`Could not find an anime matching **"${secondTitle}"**.`)],
                        });
                        return;
                    }

                    // Fetch full details for both
                    const [detailedA, detailedB] = await Promise.all([
                        api.getAnimeById(animeA.id),
                        api.getAnimeById(animeB.id),
                    ]);

                    await interaction.editReply({ embeds: [buildCompareEmbed(detailedA, detailedB)] });
                    break;
                }

                default:
                    await interaction.editReply({
                        embeds: [buildErrorEmbed('Unknown subcommand.')],
                    });
            }
        } catch (error) {
            console.error(`[/anime ${subcommand}] Error:`, error);
            const message =
                error instanceof Error ? error.message : 'An unexpected error occurred.';

            if (interaction.deferred) {
                await interaction.editReply({
                    embeds: [buildErrorEmbed(`Failed to fetch data: ${message}`)],
                });
            }
        }
    },

    // Handle pagination button clicks
    async handleButton(interaction: ButtonInteraction): Promise<void> {
        const [prefix, action, currentPageStr] = interaction.customId.split('_');
        const currentPage = parseInt(currentPageStr, 10);

        const newPage = action === 'next' ? currentPage + 1 : currentPage - 1;

        await interaction.deferUpdate();

        try {
            if (prefix === 'trending') {
                const result = await api.getTrendingAnime(newPage);
                const [embed] = buildAnimeListEmbeds(result, 'Trending Anime', '🔥');
                await interaction.editReply({
                    embeds: [embed],
                    components: [buildPaginationRow(newPage, result.media.length === 10, 'trending')],
                });
            } else if (prefix === 'airing') {
                const result = await api.getAiringAnime(newPage);
                const airingAnimes: AiringAnimeWithEpisode[] = result.media.map((anime: AnimeDTO & {
                    nextAiringEpisode?: { episode: number; airingAt: number };
                }) => ({
                    ...anime,
                    nextEpisode: anime.nextAiringEpisode?.episode,
                    airingAt: anime.nextAiringEpisode?.airingAt,
                }));
                await interaction.editReply({
                    embeds: [buildAiringEmbed(airingAnimes)],
                    components: [buildPaginationRow(newPage, result.media.length === 10, 'airing')],
                });
            } else if (prefix === 'search') {
                // prefix format: search_{encodedQuery}
                const query = decodeURIComponent(
                    interaction.customId.split(`search_`)[1].split(`_${action}`)[0]
                );
                const result = await api.searchAnime(query, newPage);
                const [embed] = buildAnimeListEmbeds(result, `Search: "${query}"`, '🔍');
                await interaction.editReply({
                    embeds: [embed],
                    components: [
                        buildPaginationRow(
                            newPage,
                            result.media.length === 10,
                            `search_${encodeURIComponent(query)}`
                        ),
                    ],
                });
            }
        } catch (error) {
            console.error('[Button Handler] Error:', error);
        }
    },
};