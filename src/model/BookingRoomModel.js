import { DataTypes } from 'sequelize';
import sequelize from '../db/Connection.js';

const BookingRoom = sequelize.define('BookingRoom', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    booking_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
    room_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
    }
}, {
    tableName: 'BookingRoom',
    timestamps: true,
});

export default BookingRoom; 