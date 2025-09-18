import { DataTypes } from 'sequelize';
import sequelize from '../db/Connection.js';
import Bungalow from './BungalowModel.js';

const Room = sequelize.define('Room', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    bungalow_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: Bungalow,
            key: 'id'
        },
    },
    name: {
        type: DataTypes.STRING,
        allowNull: false,
    },
    description: {
        type: DataTypes.TEXT,
        allowNull: true,
    },
    price: {
        type: DataTypes.FLOAT,
        allowNull: false,
    },
    single_bed: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
    double_bed: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
    super_king_bed: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
    person_count: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
    ac: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
    },
    tv: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
    },
    hot: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
    },
    view: {
        type: DataTypes.STRING,
        allowNull: true,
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
    tableName: 'Room',
    timestamps: true,
});

export default Room; 