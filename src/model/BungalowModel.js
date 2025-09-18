import { DataTypes } from 'sequelize';
import sequelize from '../db/Connection.js';

const Bungalow = sequelize.define('Bungalow', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    name: {
        type: DataTypes.STRING,
        allowNull: false,
    },
    description: {
        type: DataTypes.TEXT,
        allowNull: true,
    },
    address: {
        type: DataTypes.STRING,
        allowNull: false,
    },
    contact: {
        type: DataTypes.STRING,
        allowNull: false,
    },
    status: {
        type: DataTypes.STRING,
        allowNull: false,
    },
    photo: {
        type: DataTypes.STRING, // This will store the file path or URL of the photo
        allowNull: true, // Set to false if photo is required
    }
}, {
    tableName: 'Bungalow',
    timestamps: true,
});

export default Bungalow; 