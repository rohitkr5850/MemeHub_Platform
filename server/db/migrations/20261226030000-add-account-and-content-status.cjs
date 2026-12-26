'use strict';

const { DataTypes } = require('sequelize');

module.exports = {
  async up(queryInterface) {
    await queryInterface.addColumn('users', 'is_active', {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    });
    await queryInterface.addColumn('users', 'is_blocked', {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    });
    await queryInterface.addColumn('memes', 'is_active', {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    });
    await queryInterface.addColumn('comments', 'is_active', {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    });

    await queryInterface.addIndex('users', ['is_active', 'is_blocked'], { name: 'users_account_status_idx' });
    await queryInterface.addIndex('memes', ['is_active', 'created_at'], { name: 'memes_active_created_idx' });
    await queryInterface.addIndex('comments', ['meme_id', 'is_active', 'created_at'], { name: 'comments_meme_active_created_idx' });
  },

  async down(queryInterface) {
    await queryInterface.removeIndex('comments', 'comments_meme_active_created_idx');
    await queryInterface.removeIndex('memes', 'memes_active_created_idx');
    await queryInterface.removeIndex('users', 'users_account_status_idx');
    await queryInterface.removeColumn('comments', 'is_active');
    await queryInterface.removeColumn('memes', 'is_active');
    await queryInterface.removeColumn('users', 'is_blocked');
    await queryInterface.removeColumn('users', 'is_active');
  },
};
