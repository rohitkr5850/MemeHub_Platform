import { DataTypes } from 'sequelize';
import { sequelize } from '../database/connection.js';

const MemeView = sequelize.define(
  'MemeView',
  {
    id: { type: DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
    memeId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, field: 'meme_id' },
    creatorId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, field: 'creator_id' },
    viewerKey: { type: DataTypes.STRING(64), allowNull: false, field: 'viewer_key' },
  },
  {
    tableName: 'meme_views',
    timestamps: true,
    updatedAt: false,
    underscored: true,
    indexes: [{ unique: true, fields: ['meme_id', 'viewer_key'] }],
  }
);

export default MemeView;
