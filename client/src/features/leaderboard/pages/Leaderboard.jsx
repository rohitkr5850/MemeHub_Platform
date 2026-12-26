import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import EmojiEventsRoundedIcon from '@mui/icons-material/EmojiEventsRounded';
import ThumbUpAltRoundedIcon from '@mui/icons-material/ThumbUpAltRounded';
import VisibilityRoundedIcon from '@mui/icons-material/VisibilityRounded';
import ImageRoundedIcon from '@mui/icons-material/ImageRounded';
import ChatBubbleOutlineRoundedIcon from '@mui/icons-material/ChatBubbleOutlineRounded';
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded';
import WorkspacePremiumRoundedIcon from '@mui/icons-material/WorkspacePremiumRounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import { Link } from 'react-router-dom';

import { BADGES } from '@/shared/config/constants';
import { getLeaderboard } from '@/features/memes/services/memeService';

const timeFrames = [
  { value: '24h', label: 'Today' },
  { value: 'week', label: 'This week' },
  { value: 'month', label: 'This month' },
  { value: 'all', label: 'All time' },
];

const numberFormat = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
const formatCount = (value) => numberFormat.format(Number(value) || 0);

function CreatorAvatar({ entry }) {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <span className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-full bg-primary-500 text-base font-bold text-white ring-4 ring-base-100">
      {entry.profilePicture && !imageFailed ? (
        <img
          src={entry.profilePicture}
          alt=""
          onError={() => setImageFailed(true)}
          className="h-full w-full object-cover"
          referrerPolicy="no-referrer"
        />
      ) : (
        entry.username?.trim()?.[0]?.toUpperCase() || 'M'
      )}
    </span>
  );
}

function BadgePill({ badgeId }) {
  const badge = BADGES[String(badgeId).toUpperCase()];
  if (!badge) return null;

  let Icon = WorkspacePremiumRoundedIcon;
  if (badge.icon === 'trending-up') Icon = TrendingUpRoundedIcon;
  if (badge.icon === 'message-square') Icon = ChatBubbleOutlineRoundedIcon;
  if (badge.icon === 'image' || badge.icon === 'upload-cloud') Icon = ImageRoundedIcon;

  return (
    <span
      title={badge.description}
      className="inline-flex max-w-full items-center gap-1 rounded-full border border-primary-500/15 bg-primary-500/10 px-2 py-1 text-[11px] font-semibold text-primary-700 dark:text-primary-300"
    >
      <Icon sx={{ fontSize: 14 }} aria-hidden="true" />
      <span className="truncate">{badge.name}</span>
    </span>
  );
}

function CreatorStats({ entry, compact = false }) {
  const stats = [
    { label: 'Upvotes', value: entry.totalUpvotes, Icon: ThumbUpAltRoundedIcon },
    { label: 'Views', value: entry.totalViews, Icon: VisibilityRoundedIcon },
    { label: 'Memes', value: entry.totalMemes, Icon: ImageRoundedIcon },
    { label: 'Comments', value: entry.totalComments, Icon: ChatBubbleOutlineRoundedIcon },
  ];

  return (
    <div className={`grid grid-cols-2 gap-x-3 gap-y-2 ${compact ? 'mt-4 text-xs' : 'mt-4 sm:grid-cols-4 sm:text-sm'}`}>
      {stats.map(({ label, value, Icon }) => (
        <div key={label} className="flex min-w-0 items-center gap-1.5 text-base-content/65">
          <Icon sx={{ fontSize: compact ? 15 : 17 }} className="shrink-0 text-primary-500" aria-hidden="true" />
          <span className="truncate">
            <span className="font-semibold text-base-content">{formatCount(value)}</span>{' '}
            {label.toLowerCase()}
          </span>
        </div>
      ))}
    </div>
  );
}

function FeaturedCreator({ entry }) {
  const rank = Number(entry.rank) || 1;
  const podiumStyle = {
    1: {
      label: '1st place',
      card: 'border-amber-400/40 bg-gradient-to-b from-amber-500/10 via-base-100 to-base-100 shadow-lg shadow-amber-500/10',
      medal: 'bg-gradient-to-br from-amber-200 via-yellow-400 to-amber-600 text-amber-950 shadow-lg shadow-amber-500/35 ring-1 ring-amber-200/70',
      labelColor: 'text-amber-500',
      scoreColor: 'text-amber-500',
    },
    2: {
      label: '2nd place',
      card: 'border-slate-400/40 bg-gradient-to-b from-slate-400/10 via-base-100 to-base-100 shadow-lg shadow-slate-400/10',
      medal: 'bg-gradient-to-br from-slate-100 via-slate-300 to-slate-500 text-slate-800 shadow-lg shadow-slate-400/30 ring-1 ring-slate-100/70',
      labelColor: 'text-slate-400 dark:text-slate-300',
      scoreColor: 'text-slate-500 dark:text-slate-300',
    },
    3: {
      label: '3rd place',
      card: 'border-orange-700/35 bg-gradient-to-b from-orange-700/10 via-base-100 to-base-100 shadow-lg shadow-orange-700/10',
      medal: 'bg-gradient-to-br from-orange-200 via-orange-500 to-amber-800 text-orange-950 shadow-lg shadow-orange-700/30 ring-1 ring-orange-200/60',
      labelColor: 'text-orange-600 dark:text-orange-300',
      scoreColor: 'text-orange-600 dark:text-orange-300',
    },
  }[rank] || {
    label: `Rank ${rank}`,
    card: 'border-base-300/80 bg-base-100',
    medal: 'bg-base-200 text-base-content/70',
    labelColor: 'text-base-content/55',
    scoreColor: 'text-primary-600',
  };

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className={`relative flex h-full min-h-[25rem] flex-col overflow-hidden rounded-3xl border p-5 text-center sm:p-6 ${podiumStyle.card}`}
    >
      <div className="flex items-center justify-between">
        <span role="img" aria-label={podiumStyle.label} className={`relative grid h-12 w-12 place-items-center overflow-hidden rounded-full ${podiumStyle.medal}`}>
          <EmojiEventsRoundedIcon className="relative z-10" sx={{ fontSize: 25 }} aria-hidden="true" />
          <motion.span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-[-20%] left-0 z-20 w-[38%] rotate-[24deg] bg-gradient-to-r from-transparent via-white/75 to-transparent"
            initial={{ x: '-140%' }}
            animate={{ x: '380%' }}
            transition={{ duration: 2.3, repeat: Infinity, repeatDelay: 2.2, ease: 'easeInOut', delay: rank * 0.25 }}
          />
        </span>
        <span className={`rounded-full bg-base-200/80 px-3 py-1 text-xs font-extrabold uppercase tracking-wide ${podiumStyle.labelColor}`}>
          {podiumStyle.label}
        </span>
      </div>

      <div className="mt-5 flex flex-col items-center">
        <div className="mb-3 w-fit rounded-full bg-base-200 p-1">
          <CreatorAvatar entry={entry} />
        </div>
        <h2 className="w-full truncate text-lg font-bold text-base-content">{entry.username}</h2>
        <p className="mt-1 text-xs font-medium text-base-content/55">{rank === 1 ? 'Leading the laughs' : 'Community creator'}</p>
        <div className="mt-3 flex min-h-7 flex-wrap justify-center gap-1.5">
          {entry.badges?.slice(0, 2).map((badgeId) => <BadgePill key={badgeId} badgeId={badgeId} />)}
        </div>
      </div>

      <div className="mt-auto border-t border-base-300/80 pt-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.13em] text-base-content/50">Net score</p>
        <p className={`mt-0.5 text-2xl font-extrabold tracking-tight ${podiumStyle.scoreColor}`}>
          {formatCount(entry.totalScore)}
        </p>
      </div>
    </motion.article>
  );
}

function RankingRow({ entry, index }) {
  const rank = Number(entry.rank) || index + 4;

  return (
    <motion.article
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, delay: Math.min(index * 0.035, 0.25) }}
      className="rounded-2xl border border-base-300/80 bg-base-100 p-4 transition-colors hover:border-primary-500/25 hover:bg-base-200/40 sm:px-5"
    >
      <div className="flex items-center gap-3 sm:gap-4">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-base-200 text-sm font-bold text-base-content/65">
          {rank}
        </span>
        <CreatorAvatar entry={entry} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="max-w-full truncate font-bold text-base-content">{entry.username}</h3>
            {entry.badges?.slice(0, 1).map((badgeId) => <BadgePill key={badgeId} badgeId={badgeId} />)}
          </div>
          <CreatorStats entry={entry} />
        </div>
        <div className="shrink-0 pl-1 text-right">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-base-content/45 sm:text-xs">Score</p>
          <p className="text-lg font-extrabold text-primary-600 sm:text-xl">{formatCount(entry.totalScore)}</p>
        </div>
      </div>
    </motion.article>
  );
}

function LoadingState() {
  return (
    <div aria-label="Loading leaderboard" aria-busy="true" className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <div key={item} className="h-72 animate-pulse rounded-3xl border border-base-300 bg-base-200/70" />
        ))}
      </div>
      {[0, 1].map((item) => (
        <div key={item} className="h-24 animate-pulse rounded-2xl border border-base-300 bg-base-200/70" />
      ))}
    </div>
  );
}

export default function Leaderboard() {
  const [timeFrame, setTimeFrame] = useState('week');
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(false);

    getLeaderboard(timeFrame)
      .then((data) => {
        if (active) setLeaderboard(Array.isArray(data) ? data : []);
      })
      .catch((requestError) => {
        console.error('Failed to fetch leaderboard:', requestError);
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [timeFrame, retryCount]);

  const topCreators = leaderboard.slice(0, 3);
  const remainingCreators = leaderboard.slice(3);
  const selectedPeriod = {
    '24h': 'today',
    week: 'this week',
    month: 'this month',
  }[timeFrame];

  return (
    <div className="w-full space-y-6 pb-8 text-base-content sm:space-y-8">
      <motion.header
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-[2rem] border border-primary-500/15 bg-gradient-to-br from-primary-500/10 via-base-100 to-base-100 px-5 py-7 sm:px-8 sm:py-9"
      >
        <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-16 h-52 w-52 rounded-full bg-primary-500/10 blur-3xl" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-2xl">
            <p className="mb-2 text-xs font-extrabold uppercase tracking-[0.2em] text-primary-600">Community rankings</p>
            <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Leaderboard</h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-base-content/65 sm:text-base">
              {timeFrame === 'all'
                ? 'Creators ranked by the all-time net votes their memes have earned.'
                : `Creators ranked by the net votes their memes earned ${selectedPeriod}.`}
            </p>
          </div>
          <div className="flex w-fit items-center gap-2 rounded-2xl border border-base-300/80 bg-base-100/85 px-3.5 py-2.5 shadow-sm">
            <EmojiEventsRoundedIcon className="text-primary-500" aria-hidden="true" />
            <span className="text-xs font-semibold text-base-content/70">Net votes decide the rank</span>
          </div>
        </div>
      </motion.header>

      <section aria-label="Leaderboard time period" className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex w-full gap-1 overflow-x-auto rounded-2xl border border-base-300 bg-base-200/70 p-1 sm:w-auto">
          {timeFrames.map((frame) => {
            const selected = timeFrame === frame.value;
            return (
              <button
                key={frame.value}
                type="button"
                aria-pressed={selected}
                onClick={() => setTimeFrame(frame.value)}
                className={`min-h-10 shrink-0 rounded-xl px-3.5 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 sm:px-4 ${
                  selected
                    ? 'bg-primary-500 text-white shadow-sm shadow-primary-500/20'
                    : 'text-base-content/65 hover:bg-base-100 hover:text-base-content'
                }`}
              >
                {frame.label}
              </button>
            );
          })}
        </div>
        {!loading && !error && leaderboard.length > 0 && (
          <p className="px-1 text-xs font-medium text-base-content/50">
            Showing {leaderboard.length} creator{leaderboard.length === 1 ? '' : 's'}
          </p>
        )}
      </section>

      {loading ? <LoadingState /> : error ? (
        <section className="rounded-3xl border border-base-300 bg-base-100 px-5 py-12 text-center sm:py-16">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-primary-500/10 text-primary-600">
            <RefreshRoundedIcon fontSize="large" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-xl font-bold">Leaderboard didn’t load</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-base-content/60">
            Something interrupted the request. Check your connection and try again.
          </p>
          <button
            type="button"
            onClick={() => setRetryCount((count) => count + 1)}
            className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary-500 px-4 text-sm font-bold text-white transition hover:bg-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-base-100"
          >
            <RefreshRoundedIcon fontSize="small" aria-hidden="true" /> Try again
          </button>
        </section>
      ) : leaderboard.length === 0 ? (
        <section className="rounded-3xl border border-dashed border-base-300 bg-base-100 px-5 py-12 text-center sm:py-16">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-primary-500/10 text-primary-600">
            <EmojiEventsRoundedIcon fontSize="large" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-xl font-bold">No creators ranked yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-base-content/60">
            Share a meme in this period and start earning votes to make the board.
          </p>
          <Link
            to="/create"
            className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary-500 px-4 text-sm font-bold text-white transition hover:bg-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-base-100"
          >
            Create a meme <ArrowForwardRoundedIcon fontSize="small" aria-hidden="true" />
          </Link>
        </section>
      ) : (
        <>
          <section
            aria-label="Top creators"
            className={`grid items-stretch gap-4 ${topCreators.length === 3 ? 'sm:grid-cols-3' : topCreators.length === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-1'}`}
          >
            {topCreators.map((entry) => (
              <FeaturedCreator
                key={entry.userId}
                entry={entry}
              />
            ))}
          </section>

          {remainingCreators.length > 0 && (
            <section aria-labelledby="more-creators-heading" className="space-y-3">
              <div className="flex items-end justify-between px-1">
                <div>
                  <h2 id="more-creators-heading" className="text-lg font-bold">More creators</h2>
                  <p className="mt-0.5 text-xs text-base-content/55">Keep climbing the board</p>
                </div>
                <TrendingUpRoundedIcon className="text-primary-500" aria-hidden="true" />
              </div>
              <div className="space-y-2.5">
                {remainingCreators.map((entry, index) => (
                  <RankingRow key={entry.userId} entry={entry} index={index} />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
