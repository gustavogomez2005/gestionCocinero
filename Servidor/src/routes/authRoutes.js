/**
 * 
 */
import { Router } from 'express';
import passport from '../config/passport.js';
import {
  registrar,
  login,
  solicitarRecuperacion,
  restablecerPassword,
  logout,
  oauthCallback,
} from '../controllers/authController.js';
import { validarRegistro } from '../middlewares/validators.js';
import { verificarToken } from '../middlewares/authMiddleware.js';

const router = Router();

router.post('/registro', validarRegistro, registrar);
router.post('/login', login);
router.post('/olvide-password', solicitarRecuperacion);
router.post('/restablecer-password', restablecerPassword);
router.post('/logout', verificarToken, logout);

// Rutas OAuth (Google, GitHub, Instagram, Twitter, Facebook, LinkedIn)
const proveedores = ['google', 'github', 'instagram', 'twitter', 'facebook', 'linkedin'];
proveedores.forEach((prov) => {
  router.get(`/${prov}`, passport.authenticate(prov, { session: false }));
  router.get(`/${prov}/callback`, passport.authenticate(prov, { session: false }), oauthCallback);
});

export default router;
