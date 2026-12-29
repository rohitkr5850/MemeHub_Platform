const asPlain = (record) => (record?.get ? record.get({ plain: true }) : record);

function resolveMediaUrl(value) {
  if (typeof value !== 'string' || !value) return value;
  try {
    const url = new URL(value);
    if (!['localhost', '127.0.0.1', '0.0.0.0'].includes(url.hostname) || !url.pathname.startsWith('/uploads/')) {
      return value;
    }
    const publicBase = (process.env.SERVER_URL || process.env.RENDER_EXTERNAL_URL || '').replace(/\/+$/, '');
    return publicBase ? `${publicBase}${url.pathname}${url.search}${url.hash}` : value;
  } catch {
    return value;
  }
}

export function toUser(record, extras = {}) {
  if (!record) return null;
  const user = asPlain(record);
  const badges = extras.badges ?? user.userBadges?.map((entry) => entry.badge) ?? [];
  const upvotedMemes = extras.upvotedMemes ?? user.votes?.filter((vote) => vote.voteType === 'up').map((vote) => String(vote.memeId)) ?? [];
  const downvotedMemes = extras.downvotedMemes ?? user.votes?.filter((vote) => vote.voteType === 'down').map((vote) => String(vote.memeId)) ?? [];

  const {
    password,
    passwordResetSentCount,
    passwordResetWindowStartedAt,
    userBadges,
    votes,
    ...publicUser
  } = user;
  delete publicUser.isBlocked;
  return {
    ...publicUser,
    _id: String(user.id),
    profilePicture: resolveMediaUrl(user.profilePicture ?? ''),
    badges,
    upvotedMemes,
    downvotedMemes,
  };
}

export function toMeme(record) {
  if (!record) return null;
  const meme = asPlain(record);
  const { creatorId, tags = [], comments = [], uniqueViews, views, ...rest } = meme;
  return {
    ...rest,
    imageUrl: resolveMediaUrl(meme.imageUrl),
    // `views` is the public field; the legacy per-request counter is no longer used.
    views: Number(uniqueViews ?? views ?? 0),
    _id: String(meme.id),
    creator: meme.creator ? toUser(meme.creator, { badges: [] }) : String(creatorId),
    tags: tags.map((tag) => (typeof tag === 'string' ? tag : tag.name)),
    comments: comments.map((entry) => ({
      _id: String(entry.id),
      text: entry.text,
      createdAt: entry.createdAt,
      user: entry.user ? toUser(entry.user, { badges: [] }) : String(entry.userId),
    })),
    commentCount: meme.commentCount ?? comments.length,
  };
}
