import { DataTypes } from 'sequelize';
import { sequelize } from '../database/connection.js';

const MemeTag = sequelize.define(
  'MemeTag',
  {
    memeId: {
      type: DataTypes.INTEGER.UNSIGNED,
      primaryKey: true,
      field: 'meme_id',
    },
    tagId: {
      type: DataTypes.INTEGER.UNSIGNED,
      primaryKey: true,
      field: 'tag_id',
    },
  },
  {
    tableName: 'meme_tags',
    timestamps: false,
    underscored: true,
  }
);

export default MemeTag;
