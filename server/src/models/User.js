import { DataTypes } from 'sequelize';
import { sequelize } from '../database/connection.js';

const User = sequelize.define(
  'User',
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    googleId: {
      type: DataTypes.STRING(255),
      allowNull: true,
      unique: true,
      field: 'google_id',
    },
    username: {
      type: DataTypes.STRING(30),
      allowNull: true,
      unique: true,
      validate: {
        len: [6, 30],
        is: /^[a-zA-Z0-9_]+$/,
      },
    },
    email: {
      type: DataTypes.STRING(320),
      allowNull: false,
      unique: true,
      set(value) {
        this.setDataValue('email', value?.trim().toLowerCase());
      },
    },
    password: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    passwordResetSentCount: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
      field: 'password_reset_sent_count',
    },
    passwordResetWindowStartedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: 'password_reset_window_started_at',
    },
    profilePicture: {
      type: DataTypes.TEXT,
      allowNull: false,
      defaultValue: '',
      field: 'profile_picture',
    },
    bio: {
      type: DataTypes.STRING(300),
      allowNull: false,
      defaultValue: '',
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      field: 'is_active',
    },
    isBlocked: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      field: 'is_blocked',
    },
  },
  {
    tableName: 'users',
    timestamps: true,
    underscored: true,
  }
);

export default User;
