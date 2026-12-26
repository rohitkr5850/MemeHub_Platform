import { DataTypes } from 'sequelize';
import { sequelize } from '../database/connection.js';

const UserBadge = sequelize.define(
  'UserBadge',
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    userId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      field: 'user_id',
    },
    badge: {
      type: DataTypes.ENUM(
        'first_upload',
        'viral_post',
        'comment_king',
        'prolific_creator',
        'weekly_winner'
      ),
      allowNull: false,
    },
  },
  {
    tableName: 'user_badges',
    timestamps: true,
    updatedAt: false,
    underscored: true,
    indexes: [{ unique: true, fields: ['user_id', 'badge'] }],
  }
);

export default UserBadge;
