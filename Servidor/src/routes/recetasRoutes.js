import { Router } from 'express';
import { 
    crearReceta, 
    obtenerRecetas,
    obtenerRecetaPorClave,
    actualizarReceta,
    eliminarReceta } from '../controllers/recetasController.js';
import { 
    validarReceta, 
    validarFiltrosRecetas, 
    validarParametroClave } from '../middlewares/validators.js';
import { verificarToken } from '../middlewares/authMiddleware.js';

const router = Router();

router.get('/', verificarToken, validarFiltrosRecetas, obtenerRecetas);
router.get('/:numero_clave', verificarToken, validarParametroClave, obtenerRecetaPorClave);
router.post('/', verificarToken, validarReceta, crearReceta);
router.put('/:numero_clave', verificarToken, validarParametroClave, validarReceta, actualizarReceta);
router.delete('/:numero_clave', verificarToken, validarParametroClave, eliminarReceta);

export default router;

/**
 * Ejemplos de uso
 * Filtrar platos de carne con pollo que se preparen en 45 minutos o menos:
 * GET /api/recetas?tipo_plato=Carne&ingrediente_principal=Pollo&tiempo_max=45
Authorization: Bearer <tu_token_jwt>
 * Consultar la elaboración paso a paso de la receta clave 12:
 * GET /api/recetas/12
Authorization: Bearer <tu_token_jwt>
 */