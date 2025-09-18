import Booking from './BookingModel.js';
import BookingRoom from './BookingRoomModel.js';
import Bungalow from './BungalowModel.js';
import Room from './RoomModel.js';

Bungalow.hasMany(Room, { foreignKey: 'bungalow_id' });
Room.belongsTo(Bungalow, { foreignKey: 'bungalow_id' });

Booking.hasMany(BookingRoom, { foreignKey: 'booking_id' });
BookingRoom.belongsTo(Booking, { foreignKey: 'booking_id' });

Room.hasMany(BookingRoom, { foreignKey: 'room_id' });
BookingRoom.belongsTo(Room, { foreignKey: 'room_id' });

export { Bungalow, Room, Booking, BookingRoom };
