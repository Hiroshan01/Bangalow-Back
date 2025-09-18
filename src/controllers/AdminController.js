import { Op } from "sequelize";
import sequelize from "../db/Connection.js";
import Booking from "../model/BookingModel.js";
import BookingRoom from "../model/BookingRoomModel.js";
import Bungalow from "../model/BungalowModel.js";
import Room from "../model/RoomModel.js";
import { isValidMobile } from "../utils/Validators.js";
import { sendBookingApprovedEmail } from "../utils/mailer.js";
import fs from 'fs';

const adminController = {

    async addBungalow(req, res) {
        try {
            const { name, description, address, contact } = req.body;

            if (!name || !address || !contact) {
                return res.status(400).json({ message: 'Name, address and contact are required.' });
            }

            if (!isValidMobile(contact)) {
                return res.status(400).json({ message: 'Invalid mobile number format. Use 0XXXXXXXXX.' });
            }

            const photoPath = req.file.path; // Multer saves the path here

            // 2. Validate required text fields
            if (!name || !address || !contact) {
                // If validation fails, delete the uploaded file to prevent clutter
                fs.unlink(photoPath, (err) => {
                    if (err) console.error('Error deleting file after missing fields:', err);
                });
                return res.status(400).json({ message: 'Name, address, and contact are required.' });
            }

            const newBungalow = await Bungalow.create({
                name,
                description,
                address,
                contact,
                status: 'available',
                photo: photoPath,
            });

            res.status(201).json({
                message: 'Bungalow created successfully.',
                data: newBungalow
            });
        } catch (error) {
            console.error('Error adding bungalow:', error);
             if (req.file && req.file.path) {
                fs.unlink(req.file.path, (err) => {
                    if (err) console.error('Error deleting failed upload:', err);
                });
            }
            res.status(500).json({ message: 'Internal server error.' });
        }
    },

    async updateBungalow(req, res) {
        const { id } = req.params;
        const updates = req.body;

        try {
            const bungalow = await Bungalow.findByPk(id);
            if (!bungalow) {
                return res.status(404).json({ message: 'Bungalow not found.' });
            }

            if (updates.contact && !isValidMobile(updates.contact)) {
                return res.status(400).json({ message: 'Invalid mobile number format. Use 0XXXXXXXXX.' });
            }

            await bungalow.update(updates);

            res.status(200).json({
                message: 'Bungalow updated successfully.',
                data: bungalow
            });
        } catch (error) {
            console.error('Error updating bungalow:', error);
            res.status(500).json({ message: 'Internal server error.' });
        }
    },

    async addRoom(req, res) {
        try {
            const {
                bungalow_id,
                name,
                description,
                price,
                single_bed,
                double_bed,
                super_king_bed,
                person_count,
                ac,
                tv,
                hot,
                view
            } = req.body;

            // 1. Check if a photo was uploaded
            if (!req.file) {
                return res.status(400).json({ message: 'Room photo is required.' });
            }

            let photoPath = req.file.path; // Multer saves the path here

            // --- CRITICAL FIX: Normalize path before saving to DB ---
            // photoPath = photoPath.replace(/\\/g, '/');
            // ---
            if (!bungalow_id || !name || !price || !person_count) {
                // If validation fails, delete the uploaded file
                fs.unlink(photoPath, (err) => { // Use original req.file.path for deletion
                    if (err) console.error('Error deleting file after missing required fields for room:', err);
                });
                return res.status(400).json({ message: 'Bungalow ID, name, price, and person count are required for the room.' });
            }

            const newRoom = await Room.create({
                bungalow_id,
                name,
                description,
                price,
                single_bed,
                double_bed,
                super_king_bed,
                person_count,
                ac: Boolean(ac),       // Convert to boolean
                tv: Boolean(tv),       // Convert to boolean
                hot: Boolean(hot),     // Convert to boolean
                view,
                status: 'available',   // Default status
                photo: photoPath,      // Store the normalized path
            });

            console.log(photoPath);
            res.status(201).json({
                message: 'Room added successfully.',
                data: newRoom
            });
        } catch (error) {
            console.error('Error adding room:', error);
            // If an error occurred, delete the uploaded file to prevent orphans
            if (req.file && req.file.path) {
                fs.unlink(req.file.path, (err) => {
                    if (err) console.error('Error deleting failed room upload:', err);
                });
            }
            res.status(500).json({ message: 'Internal server error.' });
        }
    },

    async updateRoom(req, res) {
        const { id } = req.params;
        const updates = req.body;

        try {
            const room = await Room.findByPk(id);
            if (!room) {
                return res.status(404).json({ message: 'Room not found.' });
            }

            // Convert string booleans (if necessary) to actual booleans
            if (updates.ac !== undefined) updates.ac = Boolean(updates.ac);
            if (updates.tv !== undefined) updates.tv = Boolean(updates.tv);
            if (updates.hot !== undefined) updates.hot = Boolean(updates.hot);

            await room.update(updates);

            res.status(200).json({
                message: 'Room updated successfully.',
                data: room
            });
        } catch (error) {
            console.error('Error updating room:', error);
            res.status(500).json({ message: 'Internal server error.' });
        }
    },

    async updateBooking(req, res) {
        const { id } = req.params;
        const { email, name, mobile, price, from, to, room_ids, status, gov } = req.body;

        const t = await sequelize.transaction();

        try {
            const booking = await Booking.findByPk(id, { transaction: t });
            if (!booking) {
                await t.rollback();
                return res.status(404).json({ message: 'Booking not found.' });
            }

            if (from && new Date(from) < new Date().setHours(0, 0, 0, 0)) {
                await t.rollback();
                return res.status(400).json({ message: 'Cannot book for past dates.' });
            }

            // If from/to/room_ids are changed, check for conflicts
            const updatedFrom = from || booking.from;
            const updatedTo = to || booking.to;
            const updatedRoomIds = room_ids || (
                await BookingRoom.findAll({ where: { booking_id: id }, transaction: t })
            ).map(br => br.room_id);

            const overlappingBookings = await BookingRoom.findAll({
                include: {
                    model: Booking,
                    where: {
                        id: { [Op.ne]: id },
                        [Op.or]: [
                            { from: { [Op.between]: [updatedFrom, updatedTo] } },
                            { to: { [Op.between]: [updatedFrom, updatedTo] } },
                            { from: { [Op.lte]: updatedFrom }, to: { [Op.gte]: updatedTo } }
                        ]
                    }
                },
                where: {
                    room_id: {
                        [Op.in]: updatedRoomIds
                    }
                },
                transaction: t
            });

            if (overlappingBookings.length > 0) {
                await t.rollback();
                return res.status(409).json({ message: 'This room is already reserved. Please check other availability.' });
            }

            await booking.update(
                {
                    email: email ?? booking.email,
                    name: name ?? booking.name,
                    mobile: mobile ?? booking.mobile,
                    price: price ?? booking.price,
                    from: from ?? booking.from,
                    to: to ?? booking.to,
                    status: status ?? booking.status,
                    gov: gov ?? booking.gov
                },
                { transaction: t }
            );

            if (room_ids) {
                await BookingRoom.destroy({ where: { booking_id: id }, transaction: t });

                const bookingRoomData = room_ids.map(room_id => ({
                    booking_id: id,
                    room_id
                }));

                await BookingRoom.bulkCreate(bookingRoomData, { transaction: t });
            }

            await t.commit();

            const updatedBooking = {
                id: booking.id,
                email: booking.email,
                name: booking.name,
                mobile: booking.mobile,
                price: booking.price,
                from: booking.from,
                to: booking.to,
                room_ids: updatedRoomIds,
                status: booking.status
            };

            // Send email if status is updated to "approved"
            if (status === 'approved') {
                try {
                    await sendBookingApprovedEmail(updatedBooking);
                } catch (emailErr) {
                    console.error('Failed to send approval email:', emailErr);
                }
            }

            res.status(200).json({
                message: 'Booking updated successfully.',
                booking: updatedBooking
            });

        } catch (error) {
            await t.rollback();
            console.error('Error updating booking:', error);
            res.status(500).json({ message: 'Internal server error.' });
        }
    },

    async getAllBooking(req, res) {
        try {
            const { page = 1, limit = 10, keyword = '' } = req.query;
            const offset = (page - 1) * limit;

            const whereCondition = keyword
                ? {
                    [Op.or]: [
                        { id: isNaN(Number(keyword)) ? -1 : Number(keyword) },
                        { email: { [Op.like]: `%${keyword}%` } },
                        { name: { [Op.like]: `%${keyword}%` } },
                        { mobile: { [Op.like]: `%${keyword}%` } }
                    ]
                }
                : {};

            const { count, rows: bookings } = await Booking.findAndCountAll({
                where: whereCondition,
                include: [{
                    model: BookingRoom,
                    include: [{
                        model: Room,
                        attributes: ['id', 'name'],
                        include: [{
                            model: Bungalow,
                            attributes: ['name'],
                        }]
                    }]
                }],
                offset: parseInt(offset),
                limit: parseInt(limit),
                order: [['createdAt', 'DESC']]
            });


            const result = bookings.map(booking => {
                const firstRoom = booking.BookingRooms[0]?.Room;
                const bungalowName = firstRoom?.Bungalow?.name || null;

                return {
                    id: booking.id,
                    name: booking.name,
                    email: booking.email,
                    mobile: booking.mobile,
                    price: booking.price,
                    from: booking.from,
                    to: booking.to,
                    status: booking.status,
                    bungalow: bungalowName,
                    bill: booking.bill,
                    gov: booking.gov,
                    rooms: booking.BookingRooms.map(br => ({
                        id: br.Room?.id,
                        name: br.Room?.name
                    }))
                };
            });


            res.status(200).json({
                total: count,
                page: Number(page),
                limit: Number(limit),
                data: result
            });
        } catch (error) {
            console.error('Error fetching bookings:', error);
            res.status(500).json({ message: 'Internal server error' });
        }
    },

    async getAllBungalows(req, res) {
        try {
            const bungalows = await Bungalow.findAll({
                attributes: ['id', 'name']  // Only select id and name
            });
            res.status(200).json(bungalows);
        } catch (error) {
            console.error('Error fetching bungalows:', error);
            res.status(500).json({ message: 'Internal server error' });
        }
    }

}

export default adminController;