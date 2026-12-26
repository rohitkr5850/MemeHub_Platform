import User from './User.js';
import Meme from './Meme.js';
import Comment from './Comment.js';
import Tag from './Tag.js';
import MemeTag from './MemeTag.js';
import Vote from './Vote.js';
import VoteEvent from './VoteEvent.js';
import MemeView from './MemeView.js';
import UserBadge from './UserBadge.js';
import PasswordResetToken from './PasswordResetToken.js';

User.hasMany(Meme, { as: 'memes', foreignKey: 'creatorId' });
Meme.belongsTo(User, { as: 'creator', foreignKey: 'creatorId' });

Meme.hasMany(Comment, {
  as: 'comments',
  foreignKey: 'memeId',
  onDelete: 'CASCADE',
});
Comment.belongsTo(Meme, { as: 'meme', foreignKey: 'memeId' });
User.hasMany(Comment, { as: 'comments', foreignKey: 'userId' });
Comment.belongsTo(User, { as: 'user', foreignKey: 'userId' });

Meme.belongsToMany(Tag, {
  as: 'tags',
  through: MemeTag,
  foreignKey: 'memeId',
  otherKey: 'tagId',
});
Tag.belongsToMany(Meme, {
  as: 'memes',
  through: MemeTag,
  foreignKey: 'tagId',
  otherKey: 'memeId',
});

User.hasMany(Vote, { as: 'votes', foreignKey: 'userId' });
Meme.hasMany(Vote, { as: 'votes', foreignKey: 'memeId' });
Vote.belongsTo(User, { as: 'user', foreignKey: 'userId' });
Vote.belongsTo(Meme, { as: 'meme', foreignKey: 'memeId' });

User.hasMany(UserBadge, {
  as: 'userBadges',
  foreignKey: 'userId',
  onDelete: 'CASCADE',
});
UserBadge.belongsTo(User, { as: 'user', foreignKey: 'userId' });
User.hasMany(PasswordResetToken, { as: 'passwordResetTokens', foreignKey: 'userId', onDelete: 'CASCADE' });
PasswordResetToken.belongsTo(User, { as: 'user', foreignKey: 'userId' });

export { User, Meme, Comment, Tag, MemeTag, Vote, VoteEvent, MemeView, UserBadge, PasswordResetToken };
