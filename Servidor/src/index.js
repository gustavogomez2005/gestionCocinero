// src/app.js
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import passport from './config/passport.js';
import authRoutes from './routes/authRoutes.js';
import recetasRoutes from './routes/recetasRoutes.js';

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(passport.initialize());

app.use('/api/auth', authRoutes);
app.use('/api/recetas', recetasRoutes);

export default app;
