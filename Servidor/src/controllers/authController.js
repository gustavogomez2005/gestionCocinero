/**
 * Autenticación Flexible, Bloqueo y Recuperación
 */
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import pool from '../config/db.js';

const generarJWT = (usuario) =>
  jwt.sign(
    { id: usuario.id, username: usuario.username, email: usuario.email },
    process.env.JWT_SECRET,
    { expiresIn: '8h' }
  );

// 1. Registro con verificación de duplicados (usuario, email, teléfono)
export const registrar = async (req, res) => {
  const { username, email, telefono, password } = req.body;
  try {
    const [duplicados] = await pool.query(
      'SELECT username, email, telefono FROM usuarios WHERE username = ? OR email = ? OR telefono = ?',
      [username, email, telefono]
    );

    if (duplicados.length > 0) {
      return res.status(409).json({
        ok: false,
        mensaje: 'El nombre de usuario, correo electrónico o teléfono ya están registrados.',
      });
    }

    const salt = await bcrypt.genSalt(12);
    const password_hash = await bcrypt.hash(password, salt);

    const [result] = await pool.query(
      'INSERT INTO usuarios (username, email, telefono, password_hash) VALUES (?, ?, ?, ?)',
      [username, email, telefono, password_hash]
    );

    res.status(201).json({
      ok: true,
      mensaje: 'Cocinero registrado exitosamente',
      usuarioId: result.insertId,
    });
  } catch (error) {
    res.status(500).json({ ok: false, mensaje: 'Error al registrar usuario', error: error.message });
  }
};

// 2. Inicio de sesión flexible (username, email o teléfono) + Bloqueo tras 3 intentos fallidos
export const login = async (req, res) => {
  const { identificador, password } = req.body;

  if (!identificador || !password) {
    return res.status(400).json({ ok: false, mensaje: 'Debe ingresar identificador y contraseña.' });
  }

  try {
    const [rows] = await pool.query(
      'SELECT * FROM usuarios WHERE username = ? OR email = ? OR telefono = ? LIMIT 1',
      [identificador.trim(), identificador.trim().toLowerCase(), identificador.trim()]
    );

    if (rows.length === 0) {
      return res.status(401).json({ ok: false, mensaje: 'Credenciales inválidas.' });
    }

    const usuario = rows[0];

    if (usuario.bloqueado) {
      return res.status(403).json({
        ok: false,
        mensaje: 'Cuenta bloqueada por superar 3 intentos fallidos. Use "¿Te olvidaste la contraseña?" para restablecerla.',
      });
    }

    const passwordValida = await bcrypt.compare(password, usuario.password_hash || '');

    if (!passwordValida) {
      const nuevosIntentos = usuario.intentos_fallidos + 1;
      const bloquear = nuevosIntentos >= 3;

      await pool.query(
        'UPDATE usuarios SET intentos_fallidos = ?, bloqueado = ? WHERE id = ?',
        [nuevosIntentos, bloquear, usuario.id]
      );

      return res.status(401).json({
        ok: false,
        mensaje: bloquear
          ? 'Cuenta bloqueada tras 3 intentos fallidos.'
          : `Contraseña incorrecta. Intento ${nuevosIntentos} de 3.`,
      });
    }

    // Reiniciar contador tras inicio exitoso
    await pool.query('UPDATE usuarios SET intentos_fallidos = 0 WHERE id = ?', [usuario.id]);

    const token = generarJWT(usuario);
    res.json({ ok: true, token, usuario: { id: usuario.id, username: usuario.username } });
  } catch (error) {
    res.status(500).json({ ok: false, mensaje: 'Error en el servidor', error: error.message });
  }
};

// 3. ¿Te olvidaste la contraseña? (Generación de token de recuperación)
export const solicitarRecuperacion = async (req, res) => {
  const { identificador } = req.body;
  try {
    const [rows] = await pool.query(
      'SELECT id, email FROM usuarios WHERE username = ? OR email = ? OR telefono = ? LIMIT 1',
      [identificador, identificador, identificador]
    );

    if (rows.length === 0) {
      return res.status(404).json({ ok: false, mensaje: 'No se encontró cuenta asociada.' });
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    const expira = new Date(Date.now() + 3600000); // 1 hora

    await pool.query(
      'UPDATE usuarios SET reset_token = ?, reset_token_expira = ? WHERE id = ?',
      [resetToken, expira, rows[0].id]
    );

    // En producción se envía por correo; se retorna token para pruebas de API
    res.json({
      ok: true,
      mensaje: 'Token de recuperación generado.',
      resetToken,
    });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
};

// 4. Restablecer contraseña y desbloquear cuenta
export const restablecerPassword = async (req, res) => {
  const { resetToken, nuevaPassword } = req.body;
  try {
    const [rows] = await pool.query(
      'SELECT id FROM usuarios WHERE reset_token = ? AND reset_token_expira > NOW() LIMIT 1',
      [resetToken]
    );

    if (rows.length === 0) {
      return res.status(400).json({ ok: false, mensaje: 'Token inválido o expirado.' });
    }

    const salt = await bcrypt.genSalt(12);
    const hash = await bcrypt.hash(nuevaPassword, salt);

    await pool.query(
      'UPDATE usuarios SET password_hash = ?, reset_token = NULL, reset_token_expira = NULL, intentos_fallidos = 0, bloqueado = FALSE WHERE id = ?',
      [hash, rows[0].id]
    );

    res.json({ ok: true, mensaje: 'Contraseña actualizada y cuenta desbloqueada.' });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
};

// 5. Cierre de sesión (Revocación de JWT)
export const logout = async (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(400).json({ ok: false, mensaje: 'Token no proporcionado.' });

    const decoded = jwt.decode(token);
    const expiraEn = new Date(decoded.exp * 1000);

    await pool.query('INSERT INTO tokens_revocados (token, expira_en) VALUES (?, ?)', [token, expiraEn]);
    res.json({ ok: true, mensaje: 'Sesión cerrada correctamente.' });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
};

// 6. Callback unificado para OAuth (Google, GitHub, Instagram, Twitter, Facebook, LinkedIn)
export const oauthCallback = (req, res) => {
  const token = generarJWT(req.user);
  res.json({ ok: true, mensaje: `Autenticado con ${req.user.oauth_provider}`, token });
};
