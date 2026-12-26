'use strict';

const { DataTypes } = require('sequelize');

module.exports = {
  async up(queryInterface) {
    await queryInterface.addColumn('vote_events', 'is_backfill', {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    });

    // Preserve a baseline for votes that existed before vote_events began
    // tracking changes. Their original creation time is the only historical
    // timestamp available. Events already tracked are deliberately skipped.
    await queryInterface.sequelize.query(
      `INSERT INTO vote_events
        (meme_id, creator_id, user_id, previous_vote_type, new_vote_type,
         score_delta, upvote_delta, downvote_delta, created_at, is_backfill)
       SELECT v.meme_id, m.creator_id, v.user_id, NULL, v.vote_type,
         CASE WHEN v.vote_type = 'up' THEN 1 ELSE -1 END,
         CASE WHEN v.vote_type = 'up' THEN 1 ELSE 0 END,
         CASE WHEN v.vote_type = 'down' THEN 1 ELSE 0 END,
         v.created_at, TRUE
       FROM votes v
       INNER JOIN memes m ON m.id = v.meme_id
       WHERE NOT EXISTS (
         SELECT 1
         FROM vote_events ve
         WHERE ve.meme_id = v.meme_id AND ve.user_id = v.user_id
       )`
    );
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query('DELETE FROM vote_events WHERE is_backfill = TRUE');
    await queryInterface.removeColumn('vote_events', 'is_backfill');
  },
};
