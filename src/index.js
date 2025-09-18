import express from 'express';
import userRoutes from './routes/UserRoutes.js';
import adminRoutes from './routes/AdminRoutes.js';
import sequelize from './db/Connection.js';
import dotenv from 'dotenv';
import cors from 'cors';
import './model/associations.js';

import path from 'path'; // NEW: Import path module for directory resolution
import { fileURLToPath } from 'url'; // NEW: For ES Modules to get __dirname
import { dirname } from 'path'; // NEW: For ES Modules to get __dirname

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename); // This correctly gets the directory of the current module

const PORT = process.env.PORT;

const app = express();
app.use(cors());
app.use(express.json());

app.use(express.urlencoded({ extended: true })); // NEW: Add this middleware to parse URL-encoded data
// The 'uploads' folder will be created directly within your 'backend' directory
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use('/api/admin', adminRoutes);
app.use('/api/user', userRoutes);

async function initializeDatabase() {
    try {
        await sequelize.authenticate();
        console.log('Database connection has been established successfully.');
        await sequelize.sync({ alter: true });
        console.log('Database synchronized successfully.');
    } catch (error) {
        console.error('Error during database initialization:', error);
        throw error;
    }
}

await initializeDatabase();

app.listen(PORT, () => {
    console.log(`Server is runing at http://localhost:${PORT}`);
});
