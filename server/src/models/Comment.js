import { DataTypes } from 'sequelize';
import { sequelize } from '../database/connection.js';

const Comment = sequelize.define(
  'Comment',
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
    text: {
      type: DataTypes.STRING(140),
      allowNull: false,
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      field: 'is_active',
    },
  },
  {
    tableName: 'comments',
    timestamps: true,
    updatedAt: false,
    underscored: true,
  }
);

export default Comment;
