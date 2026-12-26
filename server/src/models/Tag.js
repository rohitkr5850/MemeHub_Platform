import { DataTypes } from 'sequelize';
import { sequelize } from '../database/connection.js';

const Tag = sequelize.define(
  'Tag',
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING(32),
      allowNull: false,
      unique: true,
      set(value) {
        this.setDataValue('name', value?.trim().toLowerCase());
      },
    },
  },
  {
    tableName: 'tags',
    timestamps: false,
    underscored: true,
  }
);

export default Tag;
