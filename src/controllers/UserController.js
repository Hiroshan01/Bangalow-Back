import { Op } from "sequelize";
import sequelize from "../db/Connection.js";
import Booking from "../model/BookingModel.js";
import BookingRoom from "../model/BookingRoomModel.js";
import Bungalow from "../model/BungalowModel.js";
import Room from "../model/RoomModel.js";
import { sendPendingAdminEmail, sendPendingUserEmail } from "../utils/mailer.js";

const userController = {

    async getBangalow(req, res) {
        try {
            const bungalows = await Bungalow.findAll();
            res.status(200).json(bungalows);
        } catch (error) {
            console.error('Error fetching bungalows:', error);
            res.status(500).json({ message: 'Internal server error' });
        }
    },

    async getBangalowRoom(req, res) {
        try {
            const { id } = req.params;

            const bungalow = await Bungalow.findByPk(id, {
                include: [{ model: Room }]
            });

            if (!bungalow) {
                return res.status(404).json({ message: 'Bungalow not found' });
            }

            res.status(200).json(bungalow);
        } catch (error) {
            console.error('Error fetching bungalow with rooms:', error);
            res.status(500).json({ message: 'Internal server error' });
        }
    },

    async getRoomDetails(req, res) {
        try {
            const { id } = req.params;

            const room = await Room.findByPk(id);

            if (!room) {
                return res.status(404).json({ message: 'Bungalow not found' });
            }

            res.status(200).json(room);
        } catch (error) {
            console.error('Error fetching bungalow with rooms:', error);
            res.status(500).json({ message: 'Internal server error' });
        }
    },

    async checkRoomAvailability(req, res) {
        const { id } = req.params;
        const { from, to } = req.body;

        if (!from || !to) {
            return res.status(400).json({ message: 'From and to dates are required.' });
        }

        try {
            const overlappingBooking = await BookingRoom.findOne({
                where: { room_id: id },
                include: {
                    model: Booking,
                    where: {
                        status: { [Op.ne]: 'cancel' },
                        [Op.or]: [
                            { from: { [Op.between]: [from, to] } },
                            { to: { [Op.between]: [from, to] } },
                            { from: { [Op.lte]: from }, to: { [Op.gte]: to } }
                        ]
                    }
                }
            });

            const available = !overlappingBooking;

            res.status(200).json({ available });
        } catch (error) {
            console.error('Error checking room availability:', error);
            res.status(500).json({ message: 'Internal server error.' });
        }
    },

    async addBooking(req, res) {
        const { email, name, nic, mobile, from, to, guest, room_ids } = req.body;

        const today = new Date();
        const fromDate = new Date(from);
        // const toDate = new Date(to);

        if (fromDate < today.setHours(0, 0, 0, 0)) {
            return res.status(400).json({ message: 'Cannot book for past dates.' });
        }

        const t = await sequelize.transaction();

        try {
            const overlappingBookings = await BookingRoom.findAll({
                include: {
                    model: Booking,
                    where: {
                        status: { [Op.ne]: 'cancel' },
                        [Op.or]: [
                            { from: { [Op.between]: [from, to] } },
                            { to: { [Op.between]: [from, to] } },
                            { from: { [Op.lte]: from }, to: { [Op.gte]: to } }
                        ]
                    }
                },
                where: {
                    room_id: {
                        [Op.in]: room_ids
                    }
                },
                transaction: t
            });

            if (overlappingBookings.length > 0) {
                await t.rollback();
                return res.status(409).json({ message: 'This room is already reserved. Please check other availability.' });
            }

            //Bill calculate
            const fromDateOnly = new Date(from).setHours(0, 0, 0, 0);
            const toDateOnly = new Date(to).setHours(0, 0, 0, 0);
            let dayCount = Math.floor((toDateOnly - fromDateOnly) / (1000 * 60 * 60 * 24));
            if (dayCount < 1) dayCount = 1; // fallback protection

            const rooms = await Room.findAll({
                where: { id: { [Op.in]: room_ids } },
                attributes: ['id', 'price']
            });

            let bill = 0;
            for (const room of rooms) {
                bill += room.price * dayCount;
            }


            const newBooking = await Booking.create(
                {
                    email,
                    name,
                    nic,
                    mobile,
                    from,
                    to,
                    guest,
                    bill,
                    status: 'pending'
                },
                { transaction: t }
            );

            const bookingRoomData = room_ids.map(room_id => ({
                booking_id: newBooking.id,
                room_id
            }));

            await BookingRoom.bulkCreate(bookingRoomData, { transaction: t });

            await t.commit();

            // 🔔 Send Emails
            await sendPendingUserEmail(newBooking);      // to user
            await sendPendingAdminEmail(newBooking);     // to admin

            res.status(201).json({
                message: 'Booking created successfully.',
                booking: {
                    id: newBooking.id,
                    name,
                    nic,
                    email,
                    mobile,
                    from,
                    to,
                    guest,
                    room_ids,
                    bill,
                    status: newBooking.status
                }
            });
        } catch (error) {
            await t.rollback();
            console.error(error);
            res.status(500).json({ message: 'Internal server error.' });
        }
    },

    async searchAvailableRooms(req, res) {
        const { bungalow_id, from, to } = req.body;

        try {
            // 1. Find all rooms in the bungalow
            const rooms = await Room.findAll({ where: { bungalow_id } });

            // 2. Find bookings that overlap with the requested dates
            const bookedRooms = await BookingRoom.findAll({
                include: {
                    model: Booking,
                    where: {
                        status: { [Op.ne]: 'pending' },
                        [Op.or]: [
                            { from: { [Op.between]: [from, to] } },
                            { to: { [Op.between]: [from, to] } },
                            { from: { [Op.lte]: from }, to: { [Op.gte]: to } }
                        ]
                    }
                },
                where: {
                    room_id: { [Op.in]: rooms.map(r => r.id) }
                }
            });

            // 3. Get IDs of booked rooms
            const bookedRoomIds = [...new Set(bookedRooms.map(br => br.room_id))];

            // 4. Filter out booked rooms
            const availableRooms = rooms.filter(room => !bookedRoomIds.includes(room.id));

            res.status(200).json({ availableRooms });

        } catch (error) {
            console.error('Error:', error);
            res.status(500).json({
                message: 'Server error',
                error: error.message
            });
        }
    }



}

export default userController;