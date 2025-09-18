import express from "express";
import userController from "../controllers/UserController.js";

const router = express.Router();

router.get('/bangalow', userController.getBangalow);
router.get('/bangalow/room/:id', userController.getBangalowRoom);
router.get('/room/details/:id', userController.getRoomDetails);
router.post('/check/available/room/:id', userController.checkRoomAvailability);
router.post('/booking/add', userController.addBooking);
router.post('/bungalow/available-rooms', userController.searchAvailableRooms);


export default router;