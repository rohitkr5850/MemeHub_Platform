import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import AccessTimeRounded from "@mui/icons-material/AccessTimeRounded";
import BookmarkBorderRounded from "@mui/icons-material/BookmarkBorderRounded";
import BookmarkRounded from "@mui/icons-material/BookmarkRounded";
import ChatBubbleOutlineRounded from "@mui/icons-material/ChatBubbleOutlineRounded";
import FavoriteBorderRounded from "@mui/icons-material/FavoriteBorderRounded";
import FavoriteRounded from "@mui/icons-material/FavoriteRounded";
import ImageNotSupportedRounded from "@mui/icons-material/ImageNotSupportedRounded";
import ShareRounded from "@mui/icons-material/ShareRounded";
import VisibilityRounded from "@mui/icons-material/VisibilityRounded";

import { useAuth } from "@/features/auth/hooks/useAuth";
import useDoubleTapLike from "@/features/memes/hooks/useDoubleTapLike";
import useMemeView from "@/features/memes/hooks/useMemeView";
import { useToast } from "@/shared/hooks/useToast";
import { setMemeVote } from "@/features/memes/services/memeService";
import { formatDistanceToNow } from "@/shared/utils/dateUtils";

async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      // Fall back for browsers that expose the API without clipboard permission.
    }
  }

  const input = document.createElement("textarea");
  input.value = text;
  input.setAttribute("readonly", "");
  input.style.position = "fixed";
  input.style.opacity = "0";
  document.body.appendChild(input);
  input.select();
  const copied = document.execCommand("copy");
  document.body.removeChild(input);
  if (!copied) throw new Error("Clipboard access is unavailable");
}

const MemeCard = ({ meme, onVote, isSaved = false, onToggleSave, onPublicAction, compact = false, fitViewport = false }) => {
  const { user, isAuthenticated, updateMemeVote } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [isVoting, setIsVoting] = useState(false);
  const [isLiked, setIsLiked] = useState(() => user?.upvotedMemes?.includes(String(meme._id)) ?? false);
  const [optimisticLikeCount, setOptimisticLikeCount] = useState(null);
  const [imageFailed, setImageFailed] = useState(false);
  const [likeBurstId, setLikeBurstId] = useState(0);

  const creator = meme.creator || {};
  const username = creator.username || "MemeHub creator";
  const tags = Array.isArray(meme.tags) ? meme.tags : [];
  const createdAt = new Date(meme.createdAt);
  const timeLabel = Number.isNaN(createdAt.getTime()) ? "Recently" : formatDistanceToNow(createdAt);
  const likeCount = Number(meme.upvotes) || 0;
  const commentCount = Number(meme.commentCount ?? meme.comments?.length) || 0;
  const { viewTargetRef, views: viewCount } = useMemeView({
    memeId: meme._id,
    creatorId: creator._id,
    viewerId: user?.id ?? user?._id,
    initialViews: meme.views,
  });

  useEffect(() => {
    setIsLiked(user?.upvotedMemes?.includes(String(meme._id)) ?? false);
  }, [meme._id, user?.upvotedMemes]);

  useEffect(() => {
    if (!likeBurstId) return undefined;
    const timeoutId = window.setTimeout(() => setLikeBurstId(0), 930);
    return () => window.clearTimeout(timeoutId);
  }, [likeBurstId]);

  const handleLike = async () => {
    if (!isAuthenticated || isVoting) return;

    const nextLiked = !isLiked;
    const previousVote = user?.upvotedMemes?.includes(String(meme._id))
      ? "up"
      : user?.downvotedMemes?.includes(String(meme._id))
        ? "down"
        : "none";
    const nextVote = nextLiked ? "up" : "none";
    setIsVoting(true);
    setIsLiked(nextLiked);
    setOptimisticLikeCount(Math.max(0, likeCount + (nextLiked ? 1 : -1)));
    if (nextLiked) setLikeBurstId((currentId) => currentId + 1);
    updateMemeVote(meme._id, nextVote);
    try {
      const response = await setMemeVote(meme._id, nextVote);
      if (response?.meme) onVote?.(response.meme);
      setOptimisticLikeCount(null);
    } catch {
      setIsLiked(!nextLiked);
      setOptimisticLikeCount(null);
      updateMemeVote(meme._id, previousVote);
    } finally {
      setIsVoting(false);
    }
  };

  const handleDoubleTapLike = () => {
    if (!isAuthenticated || isVoting) return;
    if (isLiked) {
      setLikeBurstId((currentId) => currentId + 1);
      return;
    }
    void handleLike();
  };

  const doubleTapLikeHandlers = useDoubleTapLike({
    enabled: isAuthenticated && !onPublicAction,
    onDoubleTap: handleDoubleTapLike,
    onSingleTap: () => navigate(`/meme/${meme._id}`),
  });

  const handleShare = async () => {
    const url = new URL(`/meme/${meme._id}`, window.location.origin).toString();
    if (navigator.share) {
      try {
        await navigator.share({ title: meme.title, text: "Check out this meme on MemeHub.", url });
        return;
      } catch (error) {
        if (error?.name === "AbortError") return;
      }
    }

    try {
      await copyText(url);
      showToast("Meme link copied", "success");
    } catch {
      showToast("Could not copy the meme link", "error");
    }
  };

  return (
    <article
      onClickCapture={onPublicAction ? (event) => {
        event.preventDefault();
        event.stopPropagation();
        onPublicAction();
      } : undefined}
      className={`overflow-hidden rounded-3xl border border-base-300 bg-base-100 shadow-sm transition-colors duration-150 hover:border-primary-500/35 ${onPublicAction ? "cursor-pointer" : ""} ${compact || fitViewport ? "h-full min-h-0" : ""} ${fitViewport ? "flex flex-col" : ""}`}
    >
      <header className={`flex shrink-0 items-center justify-between gap-3 ${compact ? "px-3.5 pt-3.5" : "px-4 pt-4 sm:px-5 sm:pt-5"} ${fitViewport ? "pb-3" : ""}`}>
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full bg-primary-500 text-sm font-bold text-white">
            {creator.profilePicture ? (
              <img src={creator.profilePicture} alt="" className="h-full w-full object-cover" loading="lazy" />
            ) : username.charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-base-content">{username}</p>
            <p className="inline-flex items-center gap-1 text-xs text-base-content/50">
              <AccessTimeRounded fontSize="inherit" aria-hidden="true" />
              <time dateTime={meme.createdAt}>{timeLabel}</time>
            </p>
          </div>
        </div>
        {onToggleSave && (
          <button
            type="button"
            onClick={onToggleSave}
            className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl transition-colors hover:bg-base-200 ${isSaved ? "text-primary-500" : "text-base-content/50 hover:text-base-content"}`}
            aria-label={isSaved ? `Remove ${meme.title} from saved memes` : `Save ${meme.title}`}
            aria-pressed={isSaved}
            title={isSaved ? "Remove from saved" : "Save meme"}
          >
            {isSaved ? <BookmarkRounded fontSize="small" aria-hidden="true" /> : <BookmarkBorderRounded fontSize="small" aria-hidden="true" />}
          </button>
        )}
      </header>

      <Link to={`/meme/${meme._id}`} className={`group/meme focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500 ${fitViewport ? "flex min-h-0 flex-1 flex-col" : "block"}`}>
        {fitViewport ? (
          <>
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-5 gap-y-2 px-4 pb-3 pt-1 sm:px-5">
              <h2 className="line-clamp-2 min-w-0 flex-1 font-display text-lg font-bold leading-tight text-base-content transition-colors group-hover/meme:text-primary-600 sm:text-xl lg:text-2xl">
                {meme.title || "Untitled meme"}
              </h2>
              {meme.description && (
                <p className="hidden max-w-xl truncate text-sm text-base-content/60 xl:block">
                  {meme.description}
                </p>
              )}
              {tags.length > 0 && (
                <div className="flex shrink-0 flex-wrap gap-1.5">
                  {tags.slice(0, 3).map((tag) => (
                    <span key={tag} className="rounded-lg bg-base-200 px-2.5 py-1 text-xs font-semibold text-base-content/65">#{tag}</span>
                  ))}
                </div>
              )}
            </div>

            <div ref={viewTargetRef} {...doubleTapLikeHandlers} className="relative mx-3 mb-3 flex min-h-0 flex-1 touch-manipulation items-center justify-center overflow-hidden rounded-2xl bg-base-200 sm:mx-5">
              {imageFailed ? (
                <div className="flex flex-col items-center gap-2 text-base-content/45" role="img" aria-label={`${meme.title}: image unavailable`}>
                  <ImageNotSupportedRounded fontSize="large" aria-hidden="true" />
                  <span className="text-xs font-medium">Image unavailable</span>
                </div>
              ) : (
                <img
                  src={meme.imageUrl}
                  alt={meme.title || "Meme"}
                  className="h-full w-full object-contain"
                  loading="lazy"
                  decoding="async"
                  onError={() => setImageFailed(true)}
                />
              )}
              <AnimatePresence>
                {likeBurstId > 0 && (
                  <motion.div
                    key={likeBurstId}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-6 z-10 flex justify-center"
                    initial={{ opacity: 0, y: 76, scale: 0.6 }}
                    animate={{ opacity: [0, 1, 1, 0], y: [76, 12, -120, -170], scale: [0.6, 1.08, 1, 0.95] }}
                    transition={{ duration: 0.95, times: [0, 0.16, 0.72, 1], ease: "easeOut" }}
                  >
                    <FavoriteRounded sx={{ fontSize: { xs: 72, sm: 88, lg: 104 } }} className="text-[#ff3040] drop-shadow-[0_3px_16px_rgba(0,0,0,0.7)]" />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </>
        ) : (
          <>
            <div className={`${compact ? "px-3.5 pb-3 pt-3" : "px-4 pb-4 pt-3 sm:px-5"}`}>
              <h2 className={`line-clamp-2 font-display font-bold leading-snug text-base-content transition-colors group-hover/meme:text-primary-600 ${compact ? "text-base" : "text-lg sm:text-xl"}`}>
                {meme.title || "Untitled meme"}
              </h2>
              {meme.description && (
                <p className={`mt-1.5 line-clamp-2 text-sm leading-relaxed text-base-content/60 ${compact ? "" : "sm:text-[15px]"}`}>
                  {meme.description}
                </p>
              )}
            </div>

            <div ref={viewTargetRef} {...doubleTapLikeHandlers} className={`relative flex touch-manipulation items-center justify-center overflow-hidden bg-base-200 ${compact ? "aspect-[4/3]" : "aspect-[16/10] max-h-[min(62vw,620px)]"}`}>
              {imageFailed ? (
                <div className="flex flex-col items-center gap-2 text-base-content/45" role="img" aria-label={`${meme.title}: image unavailable`}>
                  <ImageNotSupportedRounded fontSize="large" aria-hidden="true" />
                  <span className="text-xs font-medium">Image unavailable</span>
                </div>
              ) : (
                <img
                  src={meme.imageUrl}
                  alt={meme.title || "Meme"}
                  className="h-full w-full object-contain"
                  loading="lazy"
                  decoding="async"
                  onError={() => setImageFailed(true)}
                />
              )}
              <AnimatePresence>
                {likeBurstId > 0 && (
                  <motion.div
                    key={likeBurstId}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-6 z-10 flex justify-center"
                    initial={{ opacity: 0, y: 76, scale: 0.6 }}
                    animate={{ opacity: [0, 1, 1, 0], y: [76, 12, -120, -170], scale: [0.6, 1.08, 1, 0.95] }}
                    transition={{ duration: 0.95, times: [0, 0.16, 0.72, 1], ease: "easeOut" }}
                  >
                    <FavoriteRounded sx={{ fontSize: { xs: 72, sm: 88, lg: 104 } }} className="text-[#ff3040] drop-shadow-[0_3px_16px_rgba(0,0,0,0.7)]" />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {tags.length > 0 && (
              <div className={`flex flex-wrap gap-1.5 ${compact ? "px-3.5 pt-3" : "px-4 pt-3 sm:px-5"}`}>
                {tags.slice(0, 3).map((tag) => (
                  <span key={tag} className="rounded-lg bg-base-200 px-2.5 py-1 text-xs font-semibold text-base-content/65">#{tag}</span>
                ))}
              </div>
            )}
          </>
        )}
      </Link>

      <footer className={`flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-base-300 ${compact ? "mx-3.5 mt-3 px-0 py-3" : fitViewport ? "mx-0 mt-0 px-4 py-2.5 sm:px-5" : "mx-4 mt-4 px-0 py-3.5 sm:mx-5"}`}>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleLike}
            disabled={(!isAuthenticated && !onPublicAction) || isVoting}
            aria-pressed={isLiked}
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-xl px-2.5 text-sm font-semibold transition-colors disabled:cursor-default ${isLiked ? "text-[#ff3040]" : "text-base-content/65 hover:bg-[#ff3040]/10 hover:text-[#ff3040]"}`}
            aria-label={isLiked ? `Unlike meme. ${optimisticLikeCount ?? likeCount} likes` : isAuthenticated ? `Like meme. ${optimisticLikeCount ?? likeCount} likes` : "Log in to like this meme"}
            title={isLiked ? "Unlike meme" : isAuthenticated ? "Like meme" : "Log in to like"}
          >
            {isLiked ? <FavoriteRounded fontSize="small" aria-hidden="true" /> : <FavoriteBorderRounded fontSize="small" aria-hidden="true" />}
            <span>{optimisticLikeCount ?? likeCount}</span>
          </button>
          <Link
            to={`/meme/${meme._id}`}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl px-2.5 text-sm font-medium text-base-content/55 transition-colors hover:bg-base-200 hover:text-base-content"
            aria-label={`${commentCount} comments`}
            title="Open comments"
          >
            <ChatBubbleOutlineRounded fontSize="small" aria-hidden="true" />
            <span>{commentCount}</span>
          </Link>
        </div>

        <div className="flex items-center gap-1">
          <span className="inline-flex min-h-9 items-center gap-1.5 px-2 text-xs font-medium text-base-content/50" title={`${viewCount} views`}>
            <VisibilityRounded fontSize="small" aria-hidden="true" />
            <span>{viewCount}</span>
          </span>
          <button
            type="button"
            onClick={handleShare}
            className="grid h-9 w-9 place-items-center rounded-xl text-base-content/55 transition-colors hover:bg-base-200 hover:text-base-content"
            aria-label={`Share ${meme.title}`}
            title="Share meme"
          >
            <ShareRounded fontSize="small" aria-hidden="true" />
          </button>
        </div>
      </footer>
    </article>
  );
};

export default MemeCard;
