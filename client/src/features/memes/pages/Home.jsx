import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useInView } from "react-intersection-observer";
import {
  AddRounded,
  ArrowForwardRounded,
  AccessTimeRounded,
  BookmarkBorderRounded,
  BookmarkRounded,
  CloseRounded,
  FilterListRounded,
  KeyboardArrowUpRounded,
  SearchRounded,
  TrendingUpRounded,
  WhatshotRounded,
} from "@mui/icons-material";

import MemeCard from "@/features/memes/components/MemeCard";
import BrandMark from "@/shared/components/ui/BrandMark";
import LoadingSpinner from "@/shared/components/ui/LoadingSpinner";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useToast } from "@/shared/hooks/useToast";
import { getMemes, getTrendingTags, TIME_FRAMES } from "@/features/memes/services/memeService";

const PAGE_SIZE = 12;
const SCROLL_TOP_THRESHOLD = 520;

const sortOptions = [
  { value: "new", label: "Newest", icon: AccessTimeRounded },
  { value: "top", label: "Top", icon: TrendingUpRounded },
  { value: "hot", label: "Trending", icon: WhatshotRounded },
];

const readSavedIds = () => {
  try {
    const saved = JSON.parse(localStorage.getItem("savedMemes") || "[]");
    return Array.isArray(saved) ? [...new Set(saved.filter((id) => typeof id === "string"))] : [];
  } catch {
    return [];
  }
};

function MemeCardSkeleton({ compact = false }) {
  return (
    <div aria-hidden="true" className="overflow-hidden rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
      <div className="flex items-center gap-3">
        <span className="h-10 w-10 animate-pulse rounded-full bg-base-200" />
        <span className="space-y-2">
          <span className="block h-3 w-28 animate-pulse rounded bg-base-200" />
          <span className="block h-2.5 w-16 animate-pulse rounded bg-base-200" />
        </span>
      </div>
      <div className="mt-4 h-5 w-3/4 animate-pulse rounded bg-base-200" />
      <div className={`mt-4 animate-pulse rounded-2xl bg-base-200 ${compact ? "aspect-[4/3]" : "aspect-[16/10]"}`} />
      <div className="mt-4 flex shrink-0 gap-2">
        <span className="h-6 w-20 animate-pulse rounded-lg bg-base-200" />
        <span className="h-6 w-16 animate-pulse rounded-lg bg-base-200" />
      </div>
      <div className="mt-4 h-9 shrink-0 animate-pulse rounded-xl bg-base-200" />
    </div>
  );
}

const Home = () => {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [memes, setMemes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [feedError, setFeedError] = useState("");
  const [hasMore, setHasMore] = useState(false);

  const [sort, setSort] = useState("new");
  const [timeFrame, setTimeFrame] = useState("all");
  const [selectedTag, setSelectedTag] = useState(undefined);
  const [trendingTags, setTrendingTags] = useState([]);
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const [savedMemes, setSavedMemes] = useState(readSavedIds);
  const [savedRevision, setSavedRevision] = useState(0);
  const [showSaved, setShowSaved] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [showAuthPrompt, setShowAuthPrompt] = useState(false);

  const searchInputRef = useRef(null);
  const authPromptLoginRef = useRef(null);
  const savedMemesRef = useRef(savedMemes);
  const feedRequestIdRef = useRef(0);
  const nextPageRef = useRef(1);
  const loadMoreControllerRef = useRef(null);
  const loadMoreInFlightRef = useRef(false);
  const { ref: loadMoreRef, inView } = useInView({ threshold: 0.25, rootMargin: "320px 0px", triggerOnce: false });
  savedMemesRef.current = savedMemes;

  useEffect(() => {
    if (!showAuthPrompt) return undefined;
    const previouslyFocused = document.activeElement;
    const previousBodyOverflow = document.body.style.overflow;
    const previousBodyOverscroll = document.body.style.overscrollBehavior;
    const previousRootOverflow = document.documentElement.style.overflow;
    const previousRootOverscroll = document.documentElement.style.overscrollBehavior;
    document.body.style.overflow = "hidden";
    document.body.style.overscrollBehavior = "none";
    document.documentElement.style.overflow = "hidden";
    document.documentElement.style.overscrollBehavior = "none";
    const focusFrame = window.requestAnimationFrame(() => authPromptLoginRef.current?.focus());
    const handleDialogKeyDown = (event) => {
      if (event.key === "Escape") setShowAuthPrompt(false);
    };
    document.addEventListener("keydown", handleDialogKeyDown);
    return () => {
      window.cancelAnimationFrame(focusFrame);
      document.removeEventListener("keydown", handleDialogKeyDown);
      document.body.style.overflow = previousBodyOverflow;
      document.body.style.overscrollBehavior = previousBodyOverscroll;
      document.documentElement.style.overflow = previousRootOverflow;
      document.documentElement.style.overscrollBehavior = previousRootOverscroll;
      previouslyFocused?.focus?.();
    };
  }, [showAuthPrompt]);

  useEffect(() => {
    const requestId = ++feedRequestIdRef.current;
    const controller = new AbortController();
    loadMoreControllerRef.current?.abort();
    loadMoreControllerRef.current = null;
    loadMoreInFlightRef.current = false;
    nextPageRef.current = 1;
    setLoading(true);
    setLoadingMore(false);
    setFeedError("");
    setHasMore(false);

    const loadFeed = async () => {
      const savedIds = showSaved ? savedMemesRef.current : undefined;
      if (showSaved && savedIds.length === 0) {
        setMemes([]);
        setLoading(false);
        return;
      }

      try {
        const response = await getMemes(
          1,
          PAGE_SIZE,
          sort,
          timeFrame,
          selectedTag,
          searchQuery,
          savedIds,
          { signal: controller.signal },
        );
        if (controller.signal.aborted || requestId !== feedRequestIdRef.current) return;

        const firstPage = Array.isArray(response?.memes) ? response.memes : [];
        setMemes(firstPage);
        setHasMore(Boolean(response?.hasMore && firstPage.length > 0));
        nextPageRef.current = 2;
      } catch (error) {
        if (!controller.signal.aborted && requestId === feedRequestIdRef.current) {
          console.error("Failed to load memes:", error);
          setFeedError("The feed couldn’t load right now.");
        }
      } finally {
        if (!controller.signal.aborted && requestId === feedRequestIdRef.current) setLoading(false);
      }
    };

    loadFeed();
    return () => {
      controller.abort();
      loadMoreControllerRef.current?.abort();
    };
  }, [sort, timeFrame, selectedTag, searchQuery, showSaved, savedRevision]);

  useEffect(() => {
    if (!isAuthenticated) {
      setTrendingTags([]);
      return undefined;
    }

    const controller = new AbortController();
    getTrendingTags(8, { signal: controller.signal })
      .then((tags) => {
        if (!controller.signal.aborted) setTrendingTags(Array.isArray(tags) ? tags : []);
      })
      .catch((error) => {
        if (!controller.signal.aborted) console.error("Failed to load trending tags:", error);
      });
    return () => controller.abort();
  }, [isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated) return;
    setSearchInput("");
    setSearchQuery("");
    setSelectedTag(undefined);
    setTimeFrame("all");
    setSort("new");
    setShowSaved(false);
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) return undefined;
    const timer = window.setTimeout(() => {
      setSearchQuery(searchInput.trim().slice(0, 100));
    }, 350);
    return () => window.clearTimeout(timer);
  }, [isAuthenticated, searchInput]);

  const loadMoreMemes = useCallback(async () => {
    if (loading || loadMoreInFlightRef.current || !hasMore) return false;

    const requestId = feedRequestIdRef.current;
    const controller = new AbortController();
    loadMoreControllerRef.current?.abort();
    loadMoreControllerRef.current = controller;
    loadMoreInFlightRef.current = true;
    setLoadingMore(true);
    setFeedError("");

    try {
      const response = await getMemes(
        nextPageRef.current,
        PAGE_SIZE,
        sort,
        timeFrame,
        selectedTag,
        searchQuery,
        showSaved ? savedMemesRef.current : undefined,
        { signal: controller.signal },
      );
      if (controller.signal.aborted || requestId !== feedRequestIdRef.current) return;

      const nextPage = Array.isArray(response?.memes) ? response.memes : [];
      setMemes((current) => {
        const visibleIds = new Set(current.map((meme) => meme._id));
        return [...current, ...nextPage.filter((meme) => !visibleIds.has(meme._id))];
      });
      setHasMore(Boolean(response?.hasMore && nextPage.length > 0));
      nextPageRef.current += 1;
      return nextPage.length > 0;
    } catch (error) {
      if (!controller.signal.aborted && requestId === feedRequestIdRef.current) {
        console.error("Failed to load more memes:", error);
        setFeedError("Couldn’t load more memes. Try again.");
      }
      return false;
    } finally {
      if (requestId === feedRequestIdRef.current) {
        loadMoreInFlightRef.current = false;
        setLoadingMore(false);
      }
      if (loadMoreControllerRef.current === controller) loadMoreControllerRef.current = null;
    }
  }, [hasMore, loading, searchQuery, selectedTag, showSaved, sort, timeFrame]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      const target = event.target;
      const typing = target instanceof HTMLElement && (
        target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)
      );
      if (event.key === "/" && isAuthenticated && !typing) {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated || !inView || !hasMore || loading || loadingMore) return undefined;
    const timer = window.setTimeout(() => {
      void loadMoreMemes();
    }, 220);
    return () => window.clearTimeout(timer);
  }, [hasMore, inView, isAuthenticated, loadMoreMemes, loading, loadingMore]);

  useEffect(() => {
    const updateScrollAction = () => setShowScrollTop(window.scrollY > SCROLL_TOP_THRESHOLD);
    updateScrollAction();
    window.addEventListener("scroll", updateScrollAction, { passive: true });
    return () => window.removeEventListener("scroll", updateScrollAction);
  }, []);

  const clearFilters = () => {
    setSearchInput("");
    setSearchQuery("");
    setSelectedTag(undefined);
    setTimeFrame("all");
    setSort("new");
    setShowSaved(false);
  };

  const toggleSaveMeme = (memeId) => {
    const wasSaved = savedMemes.includes(memeId);
    const updated = wasSaved
      ? savedMemes.filter((id) => id !== memeId)
      : [...savedMemes, memeId];
    setSavedMemes(updated);
    try {
      localStorage.setItem("savedMemes", JSON.stringify(updated));
    } catch {
      showToast("Saved for this session only", "info");
    }
    if (wasSaved) showToast("Removed from saved", "info");
    else showToast("Meme saved", "success");
    if (showSaved) setSavedRevision((revision) => revision + 1);
  };

  const updateVotedMeme = (updatedMeme) => {
    if (!updatedMeme?._id) return;
    setMemes((current) => current.map((meme) => (meme._id === updatedMeme._id ? { ...meme, ...updatedMeme } : meme)));
  };

  const activeFilters = [
    selectedTag ? `#${selectedTag}` : null,
    sort !== "new" && timeFrame !== "all" ? TIME_FRAMES.find((frame) => frame.value === timeFrame)?.label : null,
    showSaved ? "Saved memes" : null,
  ].filter(Boolean);

  const emptyMessage = showSaved
    ? "Save a few memes and they’ll be waiting here."
    : searchQuery
      ? `No memes matched “${searchQuery}”.`
      : selectedTag
        ? `Nothing is tagged #${selectedTag} yet.`
        : "The feed is ready for its first laugh.";

  const displayedMemes = isAuthenticated ? memes : memes.slice(0, 8);

  return (
    <div className={`mx-auto w-full space-y-6 pb-10 sm:space-y-7 ${!isAuthenticated ? "pt-5 sm:pt-8" : ""}`}>

      {isAuthenticated && (
        <section aria-label="Meme feed controls" className="shrink-0 rounded-3xl border border-base-300 bg-base-100 p-2.5 shadow-sm sm:p-3">
          <div className="flex">
            <label className="relative min-w-0 flex-1">
              <SearchRounded fontSize="small" aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-base-content/45" />
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Search memes, creators, or tags"
                aria-label="Search memes, creators, or tags"
                value={searchInput}
                maxLength={100}
                onChange={(event) => setSearchInput(event.target.value)}
                className="h-10 w-full rounded-xl border border-base-300 bg-base-100 pl-10 pr-10 text-sm text-base-content outline-none placeholder:text-base-content/45 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/15"
                autoComplete="off"
              />
              {searchInput && (
                <button type="button" onClick={() => { setSearchInput(""); setSearchQuery(""); }} className="absolute right-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-lg text-base-content/55 transition-colors hover:bg-base-200 hover:text-base-content" aria-label="Clear search">
                  <CloseRounded fontSize="small" aria-hidden="true" />
                </button>
              )}
            </label>
          </div>

          <div className="mt-2 flex flex-col gap-2 border-t border-base-300 pt-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Sort memes">
              {sortOptions.map(({ value, label, icon: Icon }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => {
                    setSort(value);
                    if (value === "new") setTimeFrame("all");
                  }}
                  aria-pressed={sort === value}
                  className={`inline-flex min-h-8 items-center gap-1.5 rounded-xl px-2.5 text-sm font-semibold transition-colors ${sort === value ? "bg-primary-500 text-white" : "text-base-content/65 hover:bg-base-200 hover:text-base-content"}`}
                >
                  <Icon fontSize="small" aria-hidden="true" /> {label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowSaved((visible) => !visible)}
                aria-pressed={showSaved}
                className={`inline-flex min-h-8 items-center gap-1.5 rounded-xl px-2.5 text-sm font-semibold transition-colors ${showSaved ? "bg-primary-500/10 text-primary-600" : "text-base-content/65 hover:bg-base-200 hover:text-base-content"}`}
              >
                {showSaved ? <BookmarkRounded fontSize="small" aria-hidden="true" /> : <BookmarkBorderRounded fontSize="small" aria-hidden="true" />}
                {showSaved ? "Saved" : "Saved memes"}
                {savedMemes.length > 0 && <span className="rounded-full bg-base-300 px-1.5 py-0.5 text-[11px] leading-none">{savedMemes.length}</span>}
              </button>
            </div>
          </div>

          {(sort !== "new" || selectedTag || trendingTags.length > 0) && (
            <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-base-300 pt-2">
              {sort !== "new" && (
                <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by time period">
                  <span className="mr-1 text-xs font-semibold text-base-content/50">Period</span>
                  {TIME_FRAMES.map((frame) => (
                    <button key={frame.value} type="button" onClick={() => setTimeFrame(frame.value)} aria-pressed={timeFrame === frame.value} className={`min-h-8 rounded-lg px-2.5 text-xs font-semibold transition-colors ${timeFrame === frame.value ? "bg-base-300 text-base-content" : "text-base-content/60 hover:bg-base-200"}`}>
                      {frame.label}
                    </button>
                  ))}
                </div>
              )}
              {trendingTags.length > 0 && (
                <div className="scrollbar-hidden flex min-w-0 flex-1 flex-nowrap items-center gap-1.5 overflow-x-auto" role="group" aria-label="Trending tags">
                  <span className="mr-1 inline-flex items-center gap-1 text-xs font-semibold text-base-content/50"><FilterListRounded fontSize="small" aria-hidden="true" /> Tags</span>
                  {trendingTags.map((tag) => (
                    <button key={tag.tag} type="button" onClick={() => setSelectedTag((current) => current === tag.tag ? undefined : tag.tag)} aria-pressed={selectedTag === tag.tag} className={`min-h-7 shrink-0 rounded-lg px-2 text-xs font-semibold transition-colors ${selectedTag === tag.tag ? "bg-primary-500 text-white" : "bg-base-200 text-base-content/65 hover:bg-base-300"}`}>
                      #{tag.tag} <span className="opacity-65">{tag.count}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      )}

      <section aria-labelledby="feed-heading">
        <h2 id="feed-heading" className="sr-only">{showSaved ? "Your saved memes" : "Meme feed"}</h2>
        {loading && memes.length > 0 && (
          <p role="status" className="mb-3 inline-flex items-center gap-2 text-xs font-medium text-base-content/50">
            <LoadingSpinner size="sm" /> Updating feed
          </p>
        )}

        {activeFilters.length > 0 && (
          <div className="mb-4 flex flex-wrap items-center gap-2" aria-label="Active filters">
            {activeFilters.map((filter) => <span key={filter} className="inline-flex min-h-7 items-center rounded-lg border border-base-300 bg-base-100 px-2.5 text-xs font-semibold text-base-content/65">{filter}</span>)}
            <button type="button" onClick={clearFilters} className="inline-flex min-h-7 items-center gap-1 rounded-lg px-2 text-xs font-bold text-primary-600 transition-colors hover:bg-primary-500/10">
              Clear filters <CloseRounded fontSize="inherit" aria-hidden="true" />
            </button>
          </div>
        )}

        {feedError && (
          <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-error/25 bg-error/5 px-4 py-3 text-sm">
            <span>{feedError}</span>
            <button type="button" onClick={() => setSavedRevision((revision) => revision + 1)} className="rounded-lg px-3 py-1.5 font-bold text-error transition-colors hover:bg-error/10">Try again</button>
          </div>
        )}

        {loading && memes.length === 0 ? (
          <div className="grid items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }, (_, item) => <MemeCardSkeleton key={item} compact />)}
          </div>
        ) : memes.length === 0 ? (
          <div className="flex min-h-72 flex-col items-center justify-center rounded-3xl border border-dashed border-base-300 bg-base-100 px-5 py-10 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-primary-500/10 text-primary-600"><SearchRounded fontSize="large" aria-hidden="true" /></span>
            <h3 className="mt-4 text-lg font-bold">No memes found</h3>
            <p className="mt-1 max-w-sm text-sm leading-6 text-base-content/55">{emptyMessage}</p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {(showSaved || searchQuery || selectedTag) && <button type="button" onClick={clearFilters} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-base-300 px-4 text-sm font-semibold transition-colors hover:bg-base-200">Browse the full feed</button>}
              {isAuthenticated && <Link to="/create" className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-primary-500 px-4 text-sm font-bold text-white transition-colors hover:bg-primary-600"><AddRounded fontSize="small" aria-hidden="true" /> Make a meme</Link>}
              {!isAuthenticated && <Link to="/register" className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-primary-500 px-4 text-sm font-bold text-white transition-colors hover:bg-primary-600">Be the first to post <ArrowForwardRounded fontSize="small" aria-hidden="true" /></Link>}
            </div>
          </div>
        ) : (
          <>
            <div className="grid items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {displayedMemes.map((meme) => (
                <MemeCard
                  key={meme._id}
                  meme={meme}
                  onVote={updateVotedMeme}
                  isSaved={isAuthenticated && savedMemes.includes(meme._id)}
                  onToggleSave={isAuthenticated ? () => toggleSaveMeme(meme._id) : undefined}
                  onPublicAction={!isAuthenticated ? () => setShowAuthPrompt(true) : undefined}
                  compact
                />
              ))}
              {!isAuthenticated && (
                <button
                  key="public-see-more"
                  type="button"
                  onClick={() => setShowAuthPrompt(true)}
                  className="group flex min-h-56 flex-col items-center justify-center rounded-3xl border border-dashed border-primary-500/45 bg-base-100 px-5 py-8 text-center shadow-sm transition-colors hover:border-primary-500 hover:bg-primary-500/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                >
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-primary-500/10 text-primary-600 transition-colors group-hover:bg-primary-500 group-hover:text-white">
                    <ArrowForwardRounded aria-hidden="true" />
                  </span>
                  <span className="mt-3 font-display text-lg font-bold text-base-content">See more</span>
                  <span className="mt-1 text-sm text-base-content/55">Log in or sign up to keep exploring</span>
                </button>
              )}
            </div>
            {isAuthenticated && hasMore && (
              <div ref={loadMoreRef} className="flex justify-center py-7">
                <button type="button" onClick={loadMoreMemes} disabled={loadingMore} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-base-300 bg-base-100 px-5 text-sm font-bold text-base-content transition-colors hover:border-primary-500/40 hover:bg-base-200 disabled:cursor-wait disabled:opacity-60">
                  {loadingMore ? <LoadingSpinner size="sm" /> : null}
                  {loadingMore ? "Loading memes…" : "Load more memes"}
                </button>
              </div>
            )}
            {isAuthenticated && !hasMore && memes.length > 0 && !loading && (
              <p className="py-8 text-center text-sm text-base-content/45">You’re all caught up. Come back for the next laugh.</p>
            )}
          </>
        )}
      </section>

      {isAuthenticated && memes.length >= PAGE_SIZE && showScrollTop && (
        <motion.button
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 14 }}
          className="fixed bottom-6 right-6 z-40 grid h-12 w-12 place-items-center rounded-full bg-primary-500 text-white shadow-lg shadow-primary-500/25 transition-colors hover:bg-primary-600"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="Back to top"
          title="Back to top"
        >
          <KeyboardArrowUpRounded fontSize="medium" aria-hidden="true" />
        </motion.button>
      )}

      {showAuthPrompt && !isAuthenticated && (
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setShowAuthPrompt(false);
            }}
          >
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              role="dialog"
              aria-modal="true"
              aria-labelledby="public-feed-prompt-title"
              aria-describedby="public-feed-prompt-description"
              className="relative w-full max-w-md rounded-3xl border border-base-300 bg-base-100 p-6 shadow-2xl sm:p-7"
            >
              <button
                type="button"
                onClick={() => setShowAuthPrompt(false)}
                aria-label="Close sign in prompt"
                className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-xl text-base-content/55 transition-colors hover:bg-base-200 hover:text-base-content focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
              >
                <CloseRounded fontSize="small" aria-hidden="true" />
              </button>
              <div className="flex justify-center">
                <BrandMark className="h-12 w-12 rounded-2xl" iconSize={26} />
              </div>
              <h2 id="public-feed-prompt-title" className="mt-4 pr-8 font-display text-2xl font-bold text-base-content">Keep the laughs coming</h2>
              <p id="public-feed-prompt-description" className="mt-2 text-sm leading-6 text-base-content/60">
                Log in or create a free account to see more memes and join the conversation.
              </p>
              <div className="mt-6 grid gap-2 sm:grid-cols-2">
                <Link
                  ref={authPromptLoginRef}
                  to="/login"
                  className="inline-flex min-h-11 items-center justify-center rounded-xl border border-base-300 px-4 text-sm font-bold text-base-content transition-colors hover:bg-base-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  className="inline-flex min-h-11 items-center justify-center rounded-xl bg-primary-500 px-4 text-sm font-bold text-white transition-colors hover:bg-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2"
                >
                  Sign up
                </Link>
              </div>
            </motion.div>
          </div>,
          document.body,
        )
      )}
    </div>
  );
};

export default Home;
