
const configuredApiUrl = import.meta.env.VITE_API_URL?.trim();

export const API_URL = (configuredApiUrl || "http://localhost:5001").replace(/\/+$/, "");

// Meme Categories
export const MEME_CATEGORIES = [
  'funny',
  'gaming',
  'animals',
  'reaction',
  'technology',
  'sports',
  'movies',
  'music',
  'politics',
  'relatable',
];

// Badges
export const BADGES = {
  FIRST_UPLOAD: {
    name: 'First Upload',
    description: 'Successfully uploaded your first meme',
    icon: 'upload-cloud'
  },
  VIRAL_POST: {
    name: 'Viral Sensation',
    description: 'One of your memes got over a hundred upvotes',
    icon: 'trending-up'
  },
  COMMENT_KING: {
    name: 'Comment King',
    description: 'Received 50 comments on your memes',
    icon: 'message-square'
  },
  PROLIFIC_CREATOR: {
    name: 'Prolific Creator',
    description: 'Created 10 or more memes',
    icon: 'image'
  },
  WEEKLY_WINNER: {
    name: 'Weekly Winner',
    description: 'Had the top meme of the week',
    icon: 'award'
  }
};
