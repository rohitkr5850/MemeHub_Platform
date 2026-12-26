import { DataTypes } from 'sequelize';
import { sequelize } from '../database/connection.js';

const Vote = sequelize.define(
  'Vote',
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    memeId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      field: 'meme_id',
    },
    userId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      field: 'user_id',
    },
    voteType: {
      type: DataTypes.ENUM('up', 'down'),
      allowNull: false,
      field: 'vote_type',
    },
  },
  {
    tableName: 'votes',
    timestamps: true,
    updatedAt: false,
    underscored: true,
    indexes: [{ unique: true, fields: ['meme_id', 'user_id'] }],
  }
);

export default Vote;
