'use strict';

const { DataTypes } = require('sequelize');

module.exports = {
  async up(queryInterface) {
    await queryInterface.changeColumn('users', 'username', {
      type: DataTypes.STRING(30),
      allowNull: true,
    });
    await queryInterface.changeColumn('users', 'bio', {
      type: DataTypes.STRING(300),
      allowNull: false,
      defaultValue: '',
    });
  },

  async down(queryInterface) {
    await queryInterface.changeColumn('users', 'username', {
      type: DataTypes.STRING(20),
      allowNull: true,
    });
    await queryInterface.changeColumn('users', 'bio', {
      type: DataTypes.STRING(160),
      allowNull: false,
      defaultValue: '',
    });
  },
};
