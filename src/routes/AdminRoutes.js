import express from "express";
import multer from 'multer'; // NEW: Import multer
import fs from 'fs'; // NEW: Import fs for creating upload directory
import adminController from "../controllers/AdminController.js"; // Your AdminController

const router = express.Router();

// --- Multer Configuration ---
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const uploadDir = 'uploads/';
        if (!fs.existsSync(uploadDir)){
            fs.mkdirSync(uploadDir, { recursive: true });
        }
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        const ext = file.originalname.split('.').pop();
        cb(null, Date.now() + '-' + Math.round(Math.random() * 1E9) + '.' + ext);
    }
});

const upload = multer({
    storage: storage,
    // limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
    fileFilter: (req, file, cb) => {
        const allowedMimes = ['image/jpeg', 'image/png', 'image/gif'];
        if (allowedMimes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Only image files (JPG, PNG, GIF) are allowed!'), false);
        }
    }
});
// --- End Multer Configuration ---


// Your existing routes. Modify the 'bungalow/add' route:
router.post('/bungalow/add', upload.single('photo'), adminController.addBungalow); // MODIFIED
router.post('/room/add', upload.single('photo'), adminController.addRoom); // MODIFIED

router.put('/bungalow/update/:id', adminController.updateBungalow);
router.put('/room/update/:id', adminController.updateRoom);
router.put('/booking/update/:id', adminController.updateBooking);
router.get('/booking/all', adminController.getAllBooking);
router.get('/bungalow/all', adminController.getAllBungalows);


export default router;