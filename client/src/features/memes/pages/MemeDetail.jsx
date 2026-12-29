import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import FavoriteBorderRounded from '@mui/icons-material/FavoriteBorderRounded';
import FavoriteRounded from '@mui/icons-material/FavoriteRounded';
import {
  Clock,
  Eye,
  MessageSquare,
  Send,
  Share2,
} from 'lucide-react';

import { useAuth } from '@/features/auth/hooks/useAuth';
import useDoubleTapLike from '@/features/memes/hooks/useDoubleTapLike';
import useMemeView from '@/features/memes/hooks/useMemeView';
import LoadingSpinner from '@/shared/components/ui/LoadingSpinner';
import {
  addComment,
  getMemeById,
  setMemeVote,
} from '@/features/memes/services/memeService';
import { formatDistanceToNow } from '@/shared/utils/dateUtils';

const copyToClipboard = async (text) => {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      // Fall back for browsers that expose Clipboard API without granting access.
    }
  }

  const textArea = document.createElement('textarea');
  textArea.value = text;
  textArea.style.position = 'fixed';
  textArea.style.opacity = '0';
  document.body.appendChild(textArea);
  textArea.select();
  const copied = document.execCommand('copy');
  document.body.removeChild(textArea);
  if (!copied) throw new Error('Clipboard access is unavailable');
};

const Avatar = ({ src, name, size = 'h-10 w-10' }) => (
  <div className={`${size} flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-500 font-semibold text-white`}>
    {src ? (
      <img src={src} alt={name || 'User avatar'} className="h-full w-full object-cover" />
    ) : (
      <span>{name?.charAt(0)?.toUpperCase() || '?'}</span>
    )}
  </div>
);

const MemeDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, updateMemeVote } = useAuth();

  const [meme, setMeme] = useState(null);
  const [loading, setLoading] = useState(true);
  const [comment, setComment] = useState('');
  const [commentMessage, setCommentMessage] = useState(null);
  const [interactionMessage, setInteractionMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isVoting, setIsVoting] = useState(false);
  const [isLiked, setIsLiked] = useState(() => user?.upvotedMemes?.includes(String(id)) ?? false);
  const [optimisticLikeCount, setOptimisticLikeCount] = useState(null);
  const [likeBurstId, setLikeBurstId] = useState(0);
  const commentsListRef = useRef(null);
  const { viewTargetRef, views } = useMemeView({
    memeId: id,
    creatorId: meme?.creator?._id,
    viewerId: user?.id ?? user?._id,
    initialViews: meme?.views,
  });

  useEffect(() => {
    let isActive = true;

    const fetchMeme = async () => {
      try {
        if (!id) return;
        const data = await getMemeById(id);
        if (isActive) setMeme(data);
      } catch {
        if (isActive) navigate('/');
      } finally {
        if (isActive) setLoading(false);
      }
    };

    fetchMeme();
    return () => {
      isActive = false;
    };
  }, [id, navigate]);

  useEffect(() => {
    const commentsList = commentsListRef.current;
    if (!commentsList || !meme?.comments?.length) return;

    commentsList.scrollTo({
      top: commentsList.scrollHeight,
      behavior: 'smooth',
    });
  }, [id, meme?.comments?.length]);

  useEffect(() => {
    if (!likeBurstId) return undefined;
    const timeoutId = window.setTimeout(() => setLikeBurstId(0), 930);
    return () => window.clearTimeout(timeoutId);
  }, [likeBurstId]);

  useEffect(() => {
    setIsLiked(user?.upvotedMemes?.includes(String(id)) ?? false);
  }, [id, user?.upvotedMemes]);

  const refreshMeme = async () => {
    const updated = await getMemeById(id);
    setMeme(updated);
  };

  const handleLike = async () => {
    if (!isAuthenticated) {
      setInteractionMessage('Sign in to vote on memes.');
      return;
    }
    if (isVoting) return;
    setInteractionMessage('');
    const nextLiked = !isLiked;
    const previousVote = user?.upvotedMemes?.includes(String(id))
      ? 'up'
      : user?.downvotedMemes?.includes(String(id))
        ? 'down'
        : 'none';
    const nextVoteType = nextLiked ? 'up' : 'none';

    setIsVoting(true);
    setIsLiked(nextLiked);
    setOptimisticLikeCount(Math.max(0, Number(meme.upvotes || 0) + (nextLiked ? 1 : -1)));
    if (nextLiked) setLikeBurstId((currentId) => currentId + 1);
    updateMemeVote(id, nextVoteType);
    try {
      const response = await setMemeVote(id, nextVoteType);
      if (response?.meme) {
        setMeme((current) => current ? {
          ...current,
          upvotes: response.meme.upvotes,
        } : current);
      }
      setOptimisticLikeCount(null);
    } catch {
      setIsLiked(!nextLiked);
      setOptimisticLikeCount(null);
      updateMemeVote(id, previousVote);
      setInteractionMessage('Could not update your vote. Try again.');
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
    enabled: isAuthenticated,
    onDoubleTap: handleDoubleTapLike,
  });

  const handleShare = async () => {
    setInteractionMessage('');
    const url = window.location.href;
    const title = meme?.title || 'Check out this meme on MemeHub';

    if (navigator.share) {
      try {
        await navigator.share({ title, text: 'Check out this meme on MemeHub.', url });
        return;
      } catch (error) {
        if (error?.name === 'AbortError') return;
      }
    }

    try {
      await copyToClipboard(url);
    } catch {
      setInteractionMessage('Could not copy the link. Please copy it from your browser.');
    }
  };

  const handleCommentSubmit = async (event) => {
    event.preventDefault();

    if (!isAuthenticated) {
      setCommentMessage({ type: 'error', text: 'Sign in to join the conversation.' });
      return;
    }
    if (!comment.trim()) {
      setCommentMessage({ type: 'error', text: 'Write a comment before sending.' });
      return;
    }

    setCommentMessage(null);
    try {
      setIsSubmitting(true);
      await addComment(id, comment.trim());
      await refreshMeme();
      setComment('');
    } catch {
      setCommentMessage({ type: 'error', text: 'Could not add your comment. Try again.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-10">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!meme) {
    return (
      <div className="rounded-3xl border border-base-300 bg-base-100 px-6 py-12 text-center">
        <h2 className="text-xl font-semibold">Meme not found</h2>
        <p className="mt-2 text-gray-500">This meme might have been deleted or doesn’t exist.</p>
      </div>
    );
  }

  const comments = meme.comments || [];
  const commentCount = meme.commentCount ?? comments.length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="grid w-full overflow-hidden rounded-3xl border border-base-300 bg-base-100 shadow-sm lg:h-[min(68vh,700px)] lg:min-h-[500px] lg:grid-cols-[minmax(0,1.08fr)_minmax(360px,0.92fr)]"
    >
      <section className="flex min-h-0 flex-col">
        <div className="border-b border-base-300 px-4 py-4 sm:px-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <Avatar src={meme.creator?.profilePicture} name={meme.creator?.username} />
              <div className="min-w-0">
                <p className="truncate font-semibold">{meme.creator?.username || 'Unknown User'}</p>
                <p className="inline-flex items-center gap-1 text-xs text-gray-500">
                  <Clock size={13} />
                  <time dateTime={meme.createdAt}>{formatDistanceToNow(new Date(meme.createdAt))}</time>
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={handleShare}
                className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-base-300 bg-base-100 px-3 py-2 text-sm font-semibold transition hover:border-primary-500/50 hover:bg-base-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                aria-label="Share meme"
              >
                <Share2 size={17} className="text-primary-500" />
                <span>Share</span>
              </button>
            </div>
          </div>

          <h1 className="mt-3 text-xl font-bold leading-tight sm:text-2xl">{meme.title}</h1>
          {meme.description && <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-gray-500">{meme.description}</p>}
          {meme.tags?.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {meme.tags.map((tag) => (
                <span key={tag} className="rounded-full border border-base-300 bg-base-200 px-2.5 py-1 text-xs font-medium text-gray-500">
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>

        <div ref={viewTargetRef} {...doubleTapLikeHandlers} className="relative flex h-[38vh] min-h-[250px] max-h-[430px] touch-manipulation items-center justify-center overflow-hidden sm:h-[48vh] sm:max-h-[560px] lg:h-auto lg:min-h-0 lg:max-h-none lg:flex-1">
          <img
            src={meme.imageUrl}
            alt={meme.title}
            className="max-h-full max-w-full rounded-2xl object-contain"
            style={{ borderRadius: '24px', clipPath: 'inset(0 round 24px)' }}
          />
          <AnimatePresence>
            {likeBurstId > 0 && (
              <motion.div
                key={likeBurstId}
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-6 z-10 flex justify-center"
                initial={{ opacity: 0, y: 76, scale: 0.6 }}
                animate={{ opacity: [0, 1, 1, 0], y: [76, 12, -120, -170], scale: [0.6, 1.08, 1, 0.95] }}
                transition={{ duration: 0.95, times: [0, 0.16, 0.72, 1], ease: 'easeOut' }}
              >
                <FavoriteRounded sx={{ fontSize: { xs: 72, sm: 88, lg: 104 } }} className="text-[#ff3040] drop-shadow-[0_3px_16px_rgba(0,0,0,0.7)]" />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-base-300 px-4 py-3 sm:px-5 lg:py-4">
          <button
            type="button"
            onClick={handleLike}
            disabled={isVoting}
            aria-pressed={isLiked}
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-xl px-2.5 text-sm font-semibold transition-colors disabled:cursor-default disabled:opacity-60 ${isLiked ? 'text-[#ff3040]' : 'text-base-content/65 hover:bg-[#ff3040]/10 hover:text-[#ff3040]'}`}
            aria-label={`${isLiked ? 'Unlike' : 'Like'} meme, ${optimisticLikeCount ?? meme.upvotes ?? 0} likes`}
            title={isLiked ? 'Unlike meme' : 'Like meme'}
          >
            {isLiked ? <FavoriteRounded fontSize="small" aria-hidden="true" /> : <FavoriteBorderRounded fontSize="small" aria-hidden="true" />}
            <span>{optimisticLikeCount ?? meme.upvotes ?? 0}</span>
          </button>
          <span className="ml-auto inline-flex items-center gap-1.5 text-xs text-gray-500"><Eye size={15} />{views} views</span>
          {interactionMessage && (
            <p className="w-full text-xs text-base-content/65" role="status" aria-live="polite">
              {interactionMessage}
            </p>
          )}
        </div>
      </section>

      <section className="flex min-h-0 flex-col border-t border-base-300 p-4 sm:p-5 lg:h-full lg:border-l lg:border-t-0 lg:pb-0">
        <div className="flex shrink-0 items-center justify-between">
          <div>
            <h3 className="font-bold">Conversation</h3>
            <p className="text-xs text-gray-500">{commentCount} {commentCount === 1 ? 'comment' : 'comments'}</p>
          </div>
          <MessageSquare size={18} className="text-primary-500" />
        </div>

        <div ref={commentsListRef} className="mt-3 flex min-h-[180px] max-h-[45dvh] flex-1 flex-col gap-3 overflow-y-auto overscroll-contain pb-2 pr-1 sm:max-h-[50dvh] lg:max-h-none lg:min-h-0">
          {comments.length === 0 ? (
            <div className="m-auto flex flex-col items-center px-4 py-6 text-center">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-primary-500/10 text-primary-500">
                <MessageSquare size={19} />
              </span>
              <p className="mt-3 text-sm font-semibold">No comments yet</p>
              <p className="mt-1 text-xs text-gray-500">Be the first to join the conversation.</p>
            </div>
          ) : (
            comments.map((item) => (
              <article key={item._id} className="flex shrink-0 gap-2.5 rounded-2xl bg-base-200/60 p-3">
                <Avatar src={item.user?.profilePicture} name={item.user?.username} size="h-8 w-8 text-xs" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <span className="text-sm font-semibold">{item.user?.username || 'Unknown'}</span>
                    <time dateTime={item.createdAt} className="text-[11px] text-gray-500">
                      {formatDistanceToNow(new Date(item.createdAt))}
                    </time>
                  </div>
                  <p className="mt-1 break-words text-sm leading-relaxed text-gray-500">{item.text}</p>
                </div>
              </article>
            ))
          )}
        </div>

        <form onSubmit={handleCommentSubmit} className="-mx-4 shrink-0 border-t border-base-300 px-4 pb-4 pt-1.5 sm:-mx-5 sm:px-5 lg:-mx-5 lg:px-5">
          {commentMessage && (
            <p className="mb-2 text-xs font-medium text-red-600" role="alert">
              {commentMessage.text}
            </p>
          )}
          <div className="flex items-center gap-2">
            <div className="relative min-w-0 flex-1">
              <input
                type="text"
                value={comment}
                onChange={(event) => {
                  setComment(event.target.value);
                  setCommentMessage(null);
                }}
                placeholder={isAuthenticated ? 'Add to the conversation…' : 'Log in to join the conversation'}
                maxLength={140}
                className="w-full rounded-xl border border-base-300 bg-base-200 py-3 pl-3.5 pr-14 text-sm outline-none transition placeholder:text-gray-500 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
                aria-label="Write a comment"
              />
              <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[11px] text-gray-500">
                {comment.length}/140
              </span>
            </div>
            <button
              type="submit"
              disabled={isSubmitting || !comment.trim()}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary-500 px-3.5 text-sm font-semibold text-white transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? <LoadingSpinner size="sm" color="text-white" /> : <><Send size={16} /><span className="hidden sm:inline">Send</span></>}
            </button>
          </div>
        </form>
      </section>
    </motion.div>
  );
};

export default MemeDetail;
