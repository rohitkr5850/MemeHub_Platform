import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  AddRounded,
  ArrowForwardRounded,
  BarChartRounded,
  CalendarMonthRounded,
  ChatBubbleOutlineRounded,
  DeleteOutlineRounded,
  EditRounded,
  EmojiEventsRounded,
  ImageOutlined,
  OpenInNewRounded,
  ThumbUpAltRounded,
  TrendingUpRounded,
  VisibilityOutlined,
} from "@mui/icons-material";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { useAuth } from "@/features/auth/hooks/useAuth";
import { useToast } from "@/shared/hooks/useToast";
import { deleteMeme, getUserMemes, getUserStats } from "@/features/memes/services/memeService";
import LoadingSpinner from "@/shared/components/ui/LoadingSpinner";
import { BADGES } from "@/shared/config/constants";
import { formatDistanceToNow } from "@/shared/utils/dateUtils";

const PAGE_SIZE = 8;
const numberFormat = new Intl.NumberFormat("en-US");
const formatNumber = (value) => numberFormat.format(Number(value) || 0);

const formatChartDate = (value) => {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(date);
};

function StatCard({ icon: Icon, label, value, caption, iconClass, loading }) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-base-300 bg-base-100 p-4 shadow-sm sm:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-base-content/60">{label}</p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums sm:text-3xl">
            {loading ? <span className="inline-block h-8 w-16 animate-pulse rounded-lg bg-base-200" /> : value}
          </p>
        </div>
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${iconClass}`}>
          <Icon fontSize="small" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-3 text-xs text-base-content/50">{caption}</p>
    </motion.article>
  );
}

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-base-300 bg-base-100 px-3 py-2.5 shadow-lg">
      <p className="mb-2 text-xs font-semibold text-base-content/60">{formatChartDate(label)}</p>
      {payload.map((entry) => (
        <p key={entry.dataKey} className="flex items-center gap-2 text-sm font-semibold">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.color }} />
          {entry.name}: {formatNumber(entry.value)}
        </p>
      ))}
    </div>
  );
}

function CreatorMemeRow({ meme, onDelete }) {
  const tags = Array.isArray(meme.tags) ? meme.tags.slice(0, 3) : [];
  const createdAt = new Date(meme.createdAt);
  const timeLabel = Number.isNaN(createdAt.getTime()) ? "Recently" : formatDistanceToNow(createdAt);
  const score = (Number(meme.upvotes) || 0) - (Number(meme.downvotes) || 0);

  return (
    <div className="flex min-w-0 items-center gap-2 rounded-2xl border border-base-300 bg-base-100 p-2.5 sm:gap-3 sm:p-3">
      <img
        src={meme.imageUrl}
        alt=""
        className="h-16 w-16 shrink-0 rounded-xl bg-base-200 object-cover sm:h-20 sm:w-20"
        loading="lazy"
      />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <h3 className="max-w-full truncate text-sm font-bold text-base-content sm:text-base">
            {meme.title}
          </h3>
          <span className="text-xs text-base-content/45">{timeLabel}</span>
        </div>
        {meme.description && <p className="mt-1 line-clamp-1 text-xs text-base-content/55">{meme.description}</p>}
        {tags.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {tags.map((tag) => (
              <span key={tag} className="rounded-md bg-base-200 px-2 py-0.5 text-[11px] font-medium text-base-content/60">#{tag}</span>
            ))}
          </div>
        )}
      </div>
      <div className="hidden shrink-0 items-center gap-4 text-sm font-semibold text-base-content/55 sm:flex">
        <span className="inline-flex items-center gap-1.5" title="Net votes"><ThumbUpAltRounded fontSize="small" />{formatNumber(score)}</span>
        <span className="inline-flex items-center gap-1.5" title="Views"><VisibilityOutlined fontSize="small" />{formatNumber(meme.views)}</span>
        <span className="inline-flex items-center gap-1.5" title="Comments"><ChatBubbleOutlineRounded fontSize="small" />{formatNumber(meme.commentCount)}</span>
      </div>
      <Link
        to={`/meme/${meme._id}`}
        className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-base-content/55 transition hover:bg-primary-500/10 hover:text-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
        aria-label={`Open ${meme.title}`}
        title="Open meme"
      >
        <OpenInNewRounded fontSize="medium" aria-hidden="true" />
      </Link>
      <button
        type="button"
        onClick={() => onDelete(meme)}
        className="grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-xl text-base-content/55 transition-colors duration-150 hover:bg-red-500 hover:text-white"
        aria-label={`Delete ${meme.title}`}
        title="Delete meme"
      >
        <DeleteOutlineRounded fontSize="medium" aria-hidden="true" />
      </button>
    </div>
  );
}

const Dashboard = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [stats, setStats] = useState(null);
  const [timeline, setTimeline] = useState([]);
  const [topMeme, setTopMeme] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState("");
  const [statsRefresh, setStatsRefresh] = useState(0);

  const [memes, setMemes] = useState([]);
  const [sort, setSort] = useState("new");
  const [memesLoading, setMemesLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [memesError, setMemesError] = useState("");
  const [memesRefresh, setMemesRefresh] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [memeToDelete, setMemeToDelete] = useState(null);
  const [isDeletingMeme, setIsDeletingMeme] = useState(false);
  const memeRequestId = useRef(0);

  useEffect(() => {
    const userId = user?._id;
    if (!userId) {
      setStatsLoading(false);
      return undefined;
    }

    let active = true;
    setStatsLoading(true);
    setStatsError("");
    getUserStats(userId)
      .then((data) => {
        if (!active) return;
        setStats(data?.stats || {});
        setTimeline(Array.isArray(data?.timeline) ? data.timeline : []);
        setTopMeme(data?.topMeme || null);
      })
      .catch((error) => {
        if (!active) return;
        console.error("Failed to fetch creator stats:", error);
        setStatsError("We couldn't load your creator stats.");
      })
      .finally(() => {
        if (active) setStatsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user?._id, statsRefresh]);

  useEffect(() => {
    const userId = user?._id;
    if (!userId) {
      setMemesLoading(false);
      return undefined;
    }

    const requestId = ++memeRequestId.current;
    setMemesLoading(true);
    setLoadingMore(false);
    setMemesError("");
    getUserMemes(userId, 1, PAGE_SIZE, sort)
      .then((data) => {
        if (requestId !== memeRequestId.current) return;
        const nextMemes = Array.isArray(data?.memes) ? data.memes : [];
        setMemes(nextMemes);
        setPage(1);
        setHasMore(Boolean(data?.hasMore && nextMemes.length > 0));
      })
      .catch((error) => {
        if (requestId !== memeRequestId.current) return;
        console.error("Failed to fetch creator memes:", error);
        setMemesError("We couldn't load your memes.");
      })
      .finally(() => {
        if (requestId === memeRequestId.current) setMemesLoading(false);
      });

    return () => {
      if (requestId === memeRequestId.current) memeRequestId.current += 1;
    };
  }, [user?._id, sort, memesRefresh]);

  useEffect(() => {
    if (!memeToDelete) return undefined;

    const previousOverflow = document.body.style.overflow;
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !isDeletingMeme) setMemeToDelete(null);
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [memeToDelete, isDeletingMeme]);

  const loadMoreMemes = async () => {
    if (loadingMore || !hasMore || !user?._id) return;
    const requestId = ++memeRequestId.current;
    const nextPage = page + 1;
    setLoadingMore(true);
    setMemesError("");
    try {
      const data = await getUserMemes(user._id, nextPage, PAGE_SIZE, sort);
      if (requestId !== memeRequestId.current) return;
      const nextMemes = Array.isArray(data?.memes) ? data.memes : [];
      setMemes((current) => [...current, ...nextMemes]);
      setPage(nextPage);
      setHasMore(Boolean(data?.hasMore && nextMemes.length > 0));
    } catch (error) {
      if (requestId === memeRequestId.current) {
        console.error("Failed to load more creator memes:", error);
        setMemesError("Couldn't load more memes. Try again.");
      }
    } finally {
      if (requestId === memeRequestId.current) setLoadingMore(false);
    }
  };

  const confirmDeleteMeme = async () => {
    if (!memeToDelete || isDeletingMeme) return;

    const target = memeToDelete;
    setIsDeletingMeme(true);
    try {
      await deleteMeme(target._id);
      memeRequestId.current += 1;
      setLoadingMore(false);
      setMemes((current) => current.filter((meme) => meme._id !== target._id));
      setStatsRefresh((value) => value + 1);
      showToast("Meme deleted", "success");
      setMemeToDelete(null);
    } catch {
      showToast("Could not delete this meme. Try again.", "error");
    } finally {
      setIsDeletingMeme(false);
    }
  };

  const badges = (user?.badges || [])
    .map((badge) => ({ id: badge, details: BADGES[String(badge).toUpperCase()] }))
    .filter((badge) => badge.details);

  const metricCards = [
    { label: "Memes posted", value: stats?.totalMemes, caption: "Your uploads", icon: ImageOutlined, iconClass: "bg-primary-500/10 text-primary-600" },
    { label: "Net upvotes", value: stats?.totalScore, caption: `${formatNumber(stats?.totalUpvotes)} upvotes received`, icon: ThumbUpAltRounded, iconClass: "bg-success/10 text-success" },
    { label: "Total views", value: stats?.totalViews, caption: "Across all your memes", icon: VisibilityOutlined, iconClass: "bg-info/10 text-info" },
    { label: "Comments", value: stats?.totalComments, caption: "Community replies", icon: ChatBubbleOutlineRounded, iconClass: "bg-warning/10 text-warning" },
  ];

  return (
    <div className="w-full space-y-6 pb-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-primary-600">Creator studio</p>
          <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">Dashboard</h1>
          <p className="mt-2 text-sm text-base-content/60 sm:text-base">Your MemeHub activity, all in one place.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/profile" className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-base-300 bg-base-100 px-3.5 text-sm font-semibold text-base-content transition hover:border-primary-500/40 hover:text-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
            <EditRounded fontSize="small" aria-hidden="true" /> Edit profile
          </Link>
          <Link to="/create" className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-primary-500 px-4 text-sm font-bold text-white shadow-sm shadow-primary-500/20 transition hover:bg-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-base-100">
            <AddRounded fontSize="small" aria-hidden="true" /> Create meme
          </Link>
        </div>
      </header>

      <section className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-primary-500 via-primary-600 to-primary-700 p-5 text-white shadow-lg shadow-primary-500/15 sm:p-7">
        <div aria-hidden="true" className="absolute -right-20 -top-24 -z-10 h-72 w-72 rounded-full border border-white/15" />
        <div aria-hidden="true" className="absolute -bottom-32 right-1/4 -z-10 h-64 w-64 rounded-full border border-white/10" />
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-2xl border border-white/25 bg-white/15 text-2xl font-bold shadow-md sm:h-20 sm:w-20 sm:rounded-3xl">
              {user?.profilePicture ? (
                <img src={user.profilePicture} alt={user.username || "Profile"} className="h-full w-full object-cover" />
              ) : (
                user?.username?.charAt(0)?.toUpperCase() || "M"
              )}
            </div>
            <div className="min-w-0">
              <h2 className="truncate font-display text-2xl font-bold sm:text-3xl">{user?.username || "Creator"}</h2>
              <p className="mt-1 line-clamp-2 max-w-2xl text-sm leading-5 text-white/80">{user?.bio || "Your next great meme starts here."}</p>
            </div>
          </div>
          {badges.length > 0 && (
            <div className="flex flex-wrap gap-2 sm:max-w-sm sm:justify-end">
              {badges.map(({ id, details }) => (
                <span key={id} title={details.description} className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-white/20 bg-white/15 px-3 text-xs font-semibold text-white">
                  <EmojiEventsRounded fontSize="inherit" aria-hidden="true" /> {details.name}
                </span>
              ))}
            </div>
          )}
        </div>
      </section>

      {statsError && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-error/25 bg-error/5 px-4 py-3 text-sm">
          <span>{statsError}</span>
          <button type="button" onClick={() => setStatsRefresh((value) => value + 1)} className="font-bold text-error underline-offset-4 hover:underline">Try again</button>
        </div>
      )}

      <section aria-label="Creator statistics" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4 sm:gap-4">
        {metricCards.map((card) => (
          <StatCard key={card.label} {...card} value={formatNumber(card.value)} loading={statsLoading} />
        ))}
      </section>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(280px,0.8fr)]">
        <section className="min-w-0 rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm sm:p-6">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <BarChartRounded className="text-primary-600" aria-hidden="true" />
                <h2 className="text-lg font-bold sm:text-xl">Performance over time</h2>
              </div>
              <p className="mt-1 text-xs text-base-content/55 sm:text-sm">Views and upvotes by upload day</p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-base-200 px-2.5 py-1.5 text-xs font-semibold text-base-content/60">
              <CalendarMonthRounded fontSize="small" aria-hidden="true" /> All time
            </span>
          </div>

          {statsLoading ? (
            <div className="flex h-64 items-center justify-center"><LoadingSpinner size="md" /></div>
          ) : timeline.length > 0 ? (
            <div className="h-64 w-full sm:h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={timeline} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid stroke="rgba(127,127,127,0.18)" strokeDasharray="4 4" vertical={false} />
                  <XAxis dataKey="date" tickFormatter={formatChartDate} tick={{ fontSize: 11, fill: "#929292" }} tickLine={false} axisLine={false} minTickGap={20} />
                  <YAxis yAxisId="views" tick={{ fontSize: 11, fill: "#929292" }} tickLine={false} axisLine={false} allowDecimals={false} width={38} />
                  <YAxis yAxisId="upvotes" orientation="right" tick={{ fontSize: 11, fill: "#929292" }} tickLine={false} axisLine={false} allowDecimals={false} width={32} />
                  <Tooltip content={<ChartTooltip />} cursor={{ stroke: "rgba(127,127,127,0.25)", strokeDasharray: "4 4" }} />
                  <Line yAxisId="views" type="monotone" dataKey="views" name="Views" stroke="#f97316" strokeWidth={3} dot={false} activeDot={{ r: 5, strokeWidth: 0 }} />
                  <Line yAxisId="upvotes" type="monotone" dataKey="upvotes" name="Upvotes" stroke="#22c55e" strokeWidth={2.5} dot={false} activeDot={{ r: 4, strokeWidth: 0 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex h-64 flex-col items-center justify-center rounded-2xl bg-base-200/50 px-5 text-center">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-primary-500/10 text-primary-600"><TrendingUpRounded aria-hidden="true" /></span>
              <p className="mt-3 text-sm font-bold">Your activity will show up here</p>
              <p className="mt-1 max-w-xs text-xs leading-5 text-base-content/55">Upload a meme and watch its views and upvotes build over time.</p>
            </div>
          )}
          {!statsLoading && timeline.length > 0 && (
            <div className="mt-3 flex items-center justify-center gap-5 text-xs font-semibold text-base-content/60">
              <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-primary-500" /> Views</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-success" /> Upvotes</span>
            </div>
          )}
        </section>

        <section className="overflow-hidden rounded-3xl border border-base-300 bg-base-100 shadow-sm">
          <div className="flex items-center justify-between border-b border-base-300 p-4 sm:p-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-base-content/45">Your highlight</p>
              <h2 className="mt-1 text-lg font-bold">Top performer</h2>
            </div>
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-warning/10 text-warning"><EmojiEventsRounded aria-hidden="true" /></span>
          </div>
          {topMeme ? (
            <Link to={`/meme/${topMeme._id}`} className="group block p-4 sm:p-5">
              <div className="relative overflow-hidden rounded-2xl bg-base-200">
                <img src={topMeme.imageUrl} alt={topMeme.title} className="h-44 w-full object-cover" loading="lazy" />
                <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-base-100/90 px-2.5 py-1 text-xs font-bold text-base-content shadow-sm">
                  <TrendingUpRounded fontSize="inherit" aria-hidden="true" /> {formatNumber(topMeme.upvotes)} upvotes
                </span>
              </div>
              <h3 className="mt-3 line-clamp-2 font-bold transition group-hover:text-primary-600">{topMeme.title}</h3>
              <div className="mt-3 flex items-center justify-between text-xs text-base-content/55">
                <span>{formatNumber(topMeme.views)} views</span>
                <span className="inline-flex items-center gap-1 font-semibold text-primary-600">View meme <ArrowForwardRounded fontSize="inherit" /></span>
              </div>
            </Link>
          ) : (
            <div className="flex min-h-64 flex-col items-center justify-center px-5 py-8 text-center">
              <ImageOutlined className="text-base-content/30" fontSize="large" aria-hidden="true" />
              <p className="mt-3 text-sm font-bold">No top meme yet</p>
              <p className="mt-1 max-w-xs text-xs leading-5 text-base-content/55">Your most upvoted meme will appear here once you start posting.</p>
              <Link to="/create" className="mt-4 inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-primary-500 px-3 text-xs font-bold text-white hover:bg-primary-600">
                <AddRounded fontSize="small" aria-hidden="true" /> Make a meme
              </Link>
            </div>
          )}
          {!statsLoading && stats?.averageScore !== undefined && (
            <div className="mx-4 mb-4 flex items-center justify-between rounded-xl bg-base-200/70 px-3 py-2.5 text-xs sm:mx-5 sm:mb-5">
              <span className="text-base-content/60">Average net score per meme</span>
              <span className="font-bold tabular-nums">{Number(stats.averageScore).toFixed(1)}</span>
            </div>
          )}
        </section>
      </div>

      <section className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm sm:p-6">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <ImageOutlined className="text-primary-600" aria-hidden="true" />
              <h2 className="text-lg font-bold sm:text-xl">Your memes</h2>
            </div>
            <p className="mt-1 text-xs text-base-content/55 sm:text-sm">Manage your uploads and see how they’re doing.</p>
          </div>
          <div className="inline-flex w-fit rounded-xl border border-base-300 bg-base-200/60 p-1" role="group" aria-label="Sort your memes">
            <button type="button" onClick={() => setSort("new")} aria-pressed={sort === "new"} className={`min-h-8 rounded-lg px-3 text-xs font-bold transition ${sort === "new" ? "bg-base-100 text-primary-600 shadow-sm" : "text-base-content/60 hover:text-base-content"}`}>
              Newest
            </button>
            <button type="button" onClick={() => setSort("top")} aria-pressed={sort === "top"} className={`min-h-8 rounded-lg px-3 text-xs font-bold transition ${sort === "top" ? "bg-base-100 text-primary-600 shadow-sm" : "text-base-content/60 hover:text-base-content"}`}>
              Top
            </button>
          </div>
        </div>

        {memesError && (
          <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-error/25 bg-error/5 px-4 py-3 text-sm">
            <span>{memesError}</span>
            <button type="button" onClick={() => setMemesRefresh((value) => value + 1)} className="font-bold text-error underline-offset-4 hover:underline">Reload memes</button>
          </div>
        )}

        {memesLoading ? (
          <div className="flex justify-center py-12"><LoadingSpinner size="md" /></div>
        ) : memes.length === 0 ? (
          <div className="flex flex-col items-center rounded-2xl bg-base-200/50 px-5 py-10 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-primary-500/10 text-primary-600"><ImageOutlined fontSize="large" aria-hidden="true" /></span>
            <h3 className="mt-4 text-base font-bold">Your meme gallery is ready</h3>
            <p className="mt-1 max-w-sm text-sm leading-6 text-base-content/55">Share your first meme and it’ll show up here with its stats.</p>
            <Link to="/create" className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-xl bg-primary-500 px-4 text-sm font-bold text-white transition hover:bg-primary-600">
              <AddRounded fontSize="small" aria-hidden="true" /> Create your first meme
            </Link>
          </div>
        ) : (
          <div className="space-y-2.5">
            {memes.map((meme) => <CreatorMemeRow key={meme._id} meme={meme} onDelete={setMemeToDelete} />)}
          </div>
        )}

        {!memesLoading && hasMore && (
          <div className="mt-4 flex justify-center">
            <button type="button" onClick={loadMoreMemes} disabled={loadingMore} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-base-300 px-4 text-sm font-bold transition hover:border-primary-500/40 hover:text-primary-600 disabled:cursor-wait disabled:opacity-60">
              {loadingMore ? <LoadingSpinner size="sm" /> : null}
              {loadingMore ? "Loading…" : "Load more memes"}
            </button>
          </div>
        )}
      </section>

      {memeToDelete && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isDeletingMeme) setMemeToDelete(null);
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-meme-title"
            aria-describedby="delete-meme-description"
            className="w-full max-w-md rounded-3xl border border-base-300 bg-base-100 p-5 shadow-2xl sm:p-6"
          >
            <div className="flex items-start gap-4">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-error/10 text-error">
                <DeleteOutlineRounded aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 id="delete-meme-title" className="text-lg font-bold">Delete this meme?</h2>
                <p id="delete-meme-description" className="mt-1 text-sm leading-6 text-base-content/60">
                  “{memeToDelete.title}” will be permanently removed. This can’t be undone.
                </p>
              </div>
            </div>
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setMemeToDelete(null)}
                disabled={isDeletingMeme}
                className="inline-flex min-h-11 items-center justify-center rounded-xl border border-base-300 px-4 text-sm font-semibold transition hover:bg-base-200 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteMeme}
                disabled={isDeletingMeme}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-accent-500 px-4 text-sm font-bold text-white transition-colors duration-150 hover:bg-accent-700 hover:shadow-lg hover:shadow-accent-500/25 disabled:cursor-wait disabled:opacity-60"
              >
                {isDeletingMeme ? <LoadingSpinner size="sm" color="text-white" /> : <DeleteOutlineRounded fontSize="small" aria-hidden="true" />}
                {isDeletingMeme ? "Deleting…" : "Delete meme"}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
