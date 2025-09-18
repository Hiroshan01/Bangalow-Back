import { DataTypes } from 'sequelize';
import sequelize from '../db/Connection.js';

const Booking = sequelize.define('Booking', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    email: {
        type: DataTypes.STRING,
        allowNull: false,
    },
    name: {
        type: DataTypes.STRING,
        allowNull: false,
    },
    nic: {
        type: DataTypes.STRING,
        allowNull: false,
    },
    mobile: {
        type: DataTypes.STRING,
        allowNull: false,
    },
    from: {
        type: DataTypes.DATEONLY,
        allowNull: false,
    },
    to: {
        type: DataTypes.DATEONLY,
        allowNull: false,
    },
    guest: {
        type: DataTypes.STRING,
        allowNull: false,
    },
    bill: {
        type: DataTypes.DOUBLE,
        allowNull: false,
    },
    gov: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
    },
    status: {
        type: DataTypes.STRING,
        allowNull: false,
    }
}, {
    tableName: 'Booking',
    timestamps: true,
});

export default Booking; 