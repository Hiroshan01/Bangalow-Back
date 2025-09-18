import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

export const sendBookingApprovedEmail = async (booking) => {
    const mailOptions = {
        from: `"Holiday Bungalows Booking" <${process.env.EMAIL_USER}>`,
        to: booking.email,
        subject: 'Thank you for the payment. Your reservation has been approved. SLLDC Bangalow.',
        text: `Hello Thank you for the payment ${booking.name},\n\nYour booking from ${booking.from} to ${booking.to} has been approved. SLLDC Bangalow.\n\nThank you!`
    };

    await transporter.sendMail(mailOptions);
};

export const sendPendingUserEmail = async (booking) => {
    const mailOptions = {
        from: '"Holiday Bungalows Booking" <no-reply@holidaybungalows.com>',
        to: booking.email,
        subject: 'Your Booking is Pending',
        text: `Hello ${booking.name},${booking.bungalow},${booking.room}\n\nYour booking from ${booking.from} to ${booking.to} is currently pending until you make the payment within two hours. We will send you the details from Email. Reservations are approved after payment. Cash payments are accepted on weekdays from 9:00 AM to 4:00 PM.\n\nThank you!`
    };

    await transporter.sendMail(mailOptions);
};

export const sendPendingAdminEmail = async (booking) => {
    const mailOptions = {
        from: '"Hotel Booking" <no-reply@hotel.com>',
        to: process.env.ADMIN_EMAIL, // add this to your .env file
        subject: 'New Pending Booking',
        text: `A new booking has been made by ${booking.name} (${booking.email}) from ${booking.from} to ${booking.to}.\nStatus: Pending`
    };

    await transporter.sendMail(mailOptions);
};
