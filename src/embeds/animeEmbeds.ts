import { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { AnimeDTO, AnimeSearchResponse, NewsItem } from '../types/api';

// AniList brand blue
const ANILIST_COLOR = 0x02A9FF;
const ERROR_COLOR = 0xFF4444;
const SUCCESS_COLOR = 0x44FF88;

// Strip HTML tags from AniList descriptions
function cleanDescription(desc: string | null, maxLength = 300): string {
    if (!desc) return '*No description available.*';
    const cleaned = desc
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<i>(.*?)<\/i>/gi, '*$1*')
        .replace(/<b>(.*?)<\/b>/gi, '**$1**')
        .replace(/<[^>]*>/g, '')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .trim();

    return cleaned.length > maxLength
        ? cleaned.substring(0, maxLength) + '...'
        : cleaned;
}

function formatStatus(status: string | null): string {
    const map: Record<string, string> = {
        RELEASING: '🟢 Airing',
        FINISHED: '✅ Finished',
        NOT_YET_RELEASED: '🔜 Upcoming',
        CANCELLED: '❌ Cancelled',
        HIATUS: '⏸️ Hiatus',
    };
    return status ? (map[status] ?? status) : 'Unknown';
}

function formatScore(score: number | null): string {
    if (!score) return 'N/A';
    const stars = Math.round(score / 20); // convert 0-100 to 0-5
    return `${'⭐'.repeat(stars)} ${score}/100`;
}

function formatSeason(season: string | null, year: number | null): string {
    if (!season && !year) return 'N/A';
    const s = season ? season.charAt(0) + season.slice(1).toLowerCase() : '';
    return [s, year].filter(Boolean).join(' ');
}

// ─── Single Anime Detail Embed ───────────────────────────────────────────────

export function buildAnimeEmbed(anime: AnimeDTO): EmbedBuilder {
    const title = anime.english ?? anime.romaji ?? 'Unknown Title';
    const embed = new EmbedBuilder()
        .setColor(ANILIST_COLOR)
        .setTitle(title)
        .setURL(`https://anilist.co/anime/${anime.id}`)
        .setDescription(cleanDescription(anime.description))
        .setThumbnail(anime.coverImage)
        .addFields(
            {
                name: '📊 Score',
                value: formatScore(anime.averageScore),
                inline: true,
            },
            {
                name: '📺 Status',
                value: formatStatus(anime.status),
                inline: true,
            },
            {
                name: '🎬 Episodes',
                value: anime.episodes ? String(anime.episodes) : '?',
                inline: true,
            },
            {
                name: '📅 Season',
                value: formatSeason(anime.season, anime.seasonYear),
                inline: true,
            },
            {
                name: '🎭 Format',
                value: anime.format ?? 'N/A',
                inline: true,
            },
            {
                name: '👥 Popularity',
                value: anime.popularity ? `#${anime.popularity.toLocaleString()}` : 'N/A',
                inline: true,
            }
        );

    if (anime.genres.length > 0) {
        embed.addFields({
            name: '🏷️ Genres',
            value: anime.genres.join(', '),
            inline: false,
        });
    }

    if (anime.studios.length > 0) {
        embed.addFields({
            name: '🏢 Studios',
            value: anime.studios.join(', '),
            inline: false,
        });
    }

    if (anime.bannerImage) {
        embed.setImage(anime.bannerImage);
    }

    embed.setFooter({ text: 'Powered by AniList • Data may be delayed' });
    embed.setTimestamp();

    return embed;
}

// ─── Compact Card for Lists (Trending / Search Results) ──────────────────────

export function buildAnimeListEmbeds(
    response: AnimeSearchResponse,
    title: string,
    emoji: string
): EmbedBuilder[] {
    const embeds: EmbedBuilder[] = [];

    const header = new EmbedBuilder()
        .setColor(ANILIST_COLOR)
        .setTitle(`${emoji} ${title}`)
        .setDescription(
            response.media
                .map((anime, i) => {
                    const name = anime.english ?? anime.romaji ?? 'Unknown';
                    const score = anime.averageScore ? `⭐ ${anime.averageScore}` : 'No score';
                    const status = formatStatus(anime.status);
                    const eps = anime.episodes ? `${anime.episodes} eps` : '? eps';
                    return `**${i + 1}.** [${name}](https://anilist.co/anime/${anime.id})\n` +
                        `${score} • ${status} • ${eps}`;
                })
                .join('\n\n')
        )
        .setFooter({
            text: response.totalResults
                ? `${response.totalResults.toLocaleString()} total results`
                : 'Powered by AniList',
        })
        .setTimestamp();

    embeds.push(header);
    return embeds;
}

// ─── Airing Anime Embed ───────────────────────────────────────────────────────

export interface AiringAnimeWithEpisode extends AnimeDTO {
    nextEpisode?: number;
    airingAt?: number;
}

export function buildAiringEmbed(animes: AiringAnimeWithEpisode[]): EmbedBuilder {
    return new EmbedBuilder()
        .setColor(ANILIST_COLOR)
        .setTitle('📡 Currently Airing Anime')
        .setDescription(
            animes
                .map((anime, i) => {
                    const name = anime.english ?? anime.romaji ?? 'Unknown';
                    const nextEp = anime.nextEpisode ? `EP ${anime.nextEpisode}` : 'Next EP';
                    const timeStr = anime.airingAt
                        ? `<t:${anime.airingAt}:R>`
                        : 'Unknown time';
                    return `**${i + 1}.** [${name}](https://anilist.co/anime/${anime.id})\n` +
                        `${nextEp} airs ${timeStr}`;
                })
                .join('\n\n')
        )
        .setFooter({ text: 'Times shown in your local timezone • Powered by AniList' })
        .setTimestamp();
}

// ─── News Embed ───────────────────────────────────────────────────────────────

export function buildNewsEmbed(news: NewsItem[], source: string): EmbedBuilder {
    const isReddit = source === 'reddit';
    const emoji = isReddit ? '💬' : '📰';
    const color = isReddit ? 0xFF4500 : 0x00AAFF;

    const items = news.slice(0, 8);

    return new EmbedBuilder()
        .setColor(color)
        .setTitle(`${emoji} ${isReddit ? 'r/anime' : 'Anime News Network'} — Latest`)
        .setDescription(
            items
                .map((item, i) => {
                    const url = item.link ?? item.url ?? '';
                    const meta = isReddit
                        ? `👍 ${item.upvotes ?? 0} • 💬 ${item.comments ?? 0} comments`
                        : item.pubDate
                            ? new Date(item.pubDate).toLocaleDateString()
                            : '';
                    return `**${i + 1}.** [${item.title}](${url})\n${meta}`;
                })
                .join('\n\n')
        )
        .setFooter({ text: `Source: ${source === 'reddit' ? 'Reddit r/anime' : 'Anime News Network'}` })
        .setTimestamp();
}

// ─── Compare Embed ────────────────────────────────────────────────────────────

export function buildCompareEmbed(a: AnimeDTO, b: AnimeDTO): EmbedBuilder {
    const nameA = a.english ?? a.romaji ?? 'Anime A';
    const nameB = b.english ?? b.romaji ?? 'Anime B';

    function winner(valA: number | null, valB: number | null): string {
        if (!valA && !valB) return '➖';
        if (!valA) return '🏆 B';
        if (!valB) return '🏆 A';
        if (valA > valB) return '🏆 A';
        if (valB > valA) return '🏆 B';
        return '🤝 Tie';
    }

    return new EmbedBuilder()
        .setColor(ANILIST_COLOR)
        .setTitle(`⚔️ ${nameA} vs ${nameB}`)
        .setThumbnail(a.coverImage)
        .setImage(b.coverImage)
        .addFields(
            { name: '\u200B', value: `**[${nameA}](https://anilist.co/anime/${a.id})**`, inline: true },
            { name: '\u200B', value: '**vs**', inline: true },
            { name: '\u200B', value: `**[${nameB}](https://anilist.co/anime/${b.id})**`, inline: true },

            {
                name: '⭐ Score',
                value: `${a.averageScore ?? 'N/A'}`,
                inline: true,
            },
            { name: winner(a.averageScore, b.averageScore), value: '\u200B', inline: true },
            { name: '\u200B', value: `${b.averageScore ?? 'N/A'}`, inline: true },

            {
                name: '👥 Popularity',
                value: `#${a.popularity?.toLocaleString() ?? 'N/A'}`,
                inline: true,
            },
            {
                name: winner(
                    b.popularity ? 1 / b.popularity : null,
                    a.popularity ? 1 / a.popularity : null
                ),
                value: '\u200B',
                inline: true,
            },
            {
                name: '\u200B',
                value: `#${b.popularity?.toLocaleString() ?? 'N/A'}`,
                inline: true,
            },

            {
                name: '🎬 Episodes',
                value: `${a.episodes ?? '?'}`,
                inline: true,
            },
            { name: '\u200B', value: '\u200B', inline: true },
            { name: '\u200B', value: `${b.episodes ?? '?'}`, inline: true },

            {
                name: '🏷️ Genres',
                value: a.genres.join(', ') || 'N/A',
                inline: true,
            },
            { name: '\u200B', value: '\u200B', inline: true },
            { name: '\u200B', value: b.genres.join(', ') || 'N/A', inline: true }
        )
        .setFooter({ text: 'Powered by AniList' });
}

// ─── Error Embed ──────────────────────────────────────────────────────────────

export function buildErrorEmbed(message: string): EmbedBuilder {
    return new EmbedBuilder()
        .setColor(ERROR_COLOR)
        .setTitle('❌ Something went wrong')
        .setDescription(message)
        .setFooter({ text: 'Please try again later' });
}

// ─── Pagination Buttons ───────────────────────────────────────────────────────

export function buildPaginationRow(
    currentPage: number,
    hasMore: boolean,
    customIdPrefix: string
): ActionRowBuilder<ButtonBuilder> {
    return new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
            .setCustomId(`${customIdPrefix}_prev_${currentPage}`)
            .setLabel('◀ Previous')
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(currentPage <= 1),
        new ButtonBuilder()
            .setCustomId(`${customIdPrefix}_page_${currentPage}`)
            .setLabel(`Page ${currentPage}`)
            .setStyle(ButtonStyle.Primary)
            .setDisabled(true),
        new ButtonBuilder()
            .setCustomId(`${customIdPrefix}_next_${currentPage}`)
            .setLabel('Next ▶')
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(!hasMore)
    );
}