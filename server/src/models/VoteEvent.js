import { DataTypes } from 'sequelize';
import { sequelize } from '../database/connection.js';

const VoteEvent = sequelize.define(
  'VoteEvent',
  {
    id: { type: DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
    memeId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, field: 'meme_id' },
    creatorId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, field: 'creator_id' },
    userId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, field: 'user_id' },
    previousVoteType: { type: DataTypes.ENUM('up', 'down'), allowNull: true, field: 'previous_vote_type' },
    newVoteType: { type: DataTypes.ENUM('up', 'down'), allowNull: true, field: 'new_vote_type' },
    scoreDelta: { type: DataTypes.SMALLINT, allowNull: false, field: 'score_delta' },
    upvoteDelta: { type: DataTypes.SMALLINT, allowNull: false, field: 'upvote_delta' },
    downvoteDelta: { type: DataTypes.SMALLINT, allowNull: false, field: 'downvote_delta' },
    isBackfill: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false, field: 'is_backfill' },
  },
  {
    tableName: 'vote_events',
    timestamps: true,
    updatedAt: false,
    underscored: true,
  }
);

export default VoteEvent;
