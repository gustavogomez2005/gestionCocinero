/**
 * Middleware de Protección JWT
 */
import jwt from 'jsonwebtoken';
import pool from '../config/db.js';

export const verificarToken = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ ok: false, mensaje: 'Acceso denegado. Token requerido.' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const [revocado] = await pool.query('SELECT id FROM tokens_revocados WHERE token = ?', [token]);
    if (revocado.length > 0) {
      return res.status(401).json({ ok: false, mensaje: 'Sesión cerrada. Inicie sesión nuevamente.' });
    }

    req.usuario = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ ok: false, mensaje: 'Token inválido o expirado.' });
  }
};
