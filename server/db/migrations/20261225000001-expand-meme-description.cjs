'use strict';

const { DataTypes } = require('sequelize');

module.exports = {
  async up(queryInterface) {
    await queryInterface.changeColumn('memes', 'description', {
      type: DataTypes.TEXT,
      allowNull: false,
    });
  },

  async down(queryInterface) {
    await queryInterface.changeColumn('memes', 'description', {
      type: DataTypes.STRING(500),
      allowNull: false,
      defaultValue: '',
    });
  },
};
