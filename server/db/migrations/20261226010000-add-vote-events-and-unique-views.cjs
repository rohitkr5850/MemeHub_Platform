'use strict';

const { DataTypes } = require('sequelize');

module.exports = {
  async up(queryInterface) {
    await queryInterface.addColumn('memes', 'unique_views', {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
    });

    await queryInterface.createTable('vote_events', {
      id: { type: DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      meme_id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'memes', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      creator_id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      user_id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      previous_vote_type: { type: DataTypes.ENUM('up', 'down'), allowNull: true },
      new_vote_type: { type: DataTypes.ENUM('up', 'down'), allowNull: true },
      score_delta: { type: DataTypes.SMALLINT, allowNull: false },
      upvote_delta: { type: DataTypes.SMALLINT, allowNull: false },
      downvote_delta: { type: DataTypes.SMALLINT, allowNull: false },
      created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    });
    await queryInterface.addIndex('vote_events', ['created_at', 'creator_id']);
    await queryInterface.addIndex('vote_events', ['meme_id', 'created_at']);

    await queryInterface.createTable('meme_views', {
      id: { type: DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
      meme_id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'memes', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      creator_id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      viewer_key: { type: DataTypes.STRING(64), allowNull: false },
      created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    });
    await queryInterface.addIndex('meme_views', ['meme_id', 'viewer_key'], { unique: true });
    await queryInterface.addIndex('meme_views', ['created_at', 'creator_id']);

    // Do not seed vote_events from the current vote snapshot. A current vote
    // does not tell us when it last changed, so treating it as new activity
    // would inflate period leaderboards. All-time ranking reads active votes.

    // Repair denormalized vote counters from the authoritative active votes.
    await queryInterface.sequelize.query(
      `UPDATE memes m
       LEFT JOIN (
         SELECT meme_id,
           SUM(vote_type = 'up') AS up_count,
           SUM(vote_type = 'down') AS down_count
         FROM votes GROUP BY meme_id
       ) v ON v.meme_id = m.id
       SET m.upvotes = COALESCE(v.up_count, 0), m.downvotes = COALESCE(v.down_count, 0)`
    );
  },

  async down(queryInterface) {
    await queryInterface.dropTable('meme_views');
    await queryInterface.dropTable('vote_events');
    await queryInterface.removeColumn('memes', 'unique_views');
  },
};
