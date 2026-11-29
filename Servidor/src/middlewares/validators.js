/**
 * Reglas estrictas para garantizar que los campos alfabéticos
 *  admitan únicamente letras, puntos y espacios simples
 *  entre palabras (REGEX_ALFABETICO), 
 * y que los numéricos acepten exclusivamente cifras válidas.
 */
import { body, param, query, validationResult } from 'express-validator';

// Solo letras (con acentos/ñ), puntos y un espacio en blanco entre palabras
const REGEX_ALFABETICO = /^[A-Za-zÁÉÍÓÚáéíóúÑñÜü.]+(?: [A-Za-zÁÉÍÓÚáéíóúÑñÜü.]+)*$/;
const REGEX_SOLO_NUMEROS = /^[0-9]+$/;


export const manejarErroresValidacion = (req, res, next) => {
  const errores = validationResult(req);
  if (!errores.isEmpty()) {
    return res.status(400).json({ ok: false, errores: errores.array() });
  }
  next();
};


export const validarRegistro = [
  body('username')
    .trim()
    .notEmpty().withMessage('El nombre de usuario es obligatorio')
    .isLength({ min: 3, max: 50 }),
  body('email')
    .trim()
    .normalizeEmail()
    .isEmail().withMessage('Debe proporcionar un correo electrónico válido'),
  body('telefono')
    .trim()
    .matches(REGEX_SOLO_NUMEROS).withMessage('El teléfono debe contener solo números')
    .isLength({ min: 7, max: 15 }),
  body('password')
    .isLength({ min: 8 }).withMessage('La contraseña debe tener al menos 8 caracteres'),
  manejarErroresValidacion,
];

export const validarReceta = [
  body('nombre_plato')
    .trim()
    .matches(REGEX_ALFABETICO)
    .withMessage('El nombre del plato solo admite letras, puntos y espacios entre palabras'),
  body('tipo_plato')
    .trim()
    .matches(REGEX_ALFABETICO)
    .withMessage('El tipo de plato solo admite letras, puntos y espacios entre palabras'),
  body('ingrediente_principal')
    .trim()
    .matches(REGEX_ALFABETICO)
    .withMessage('El ingrediente principal solo admite letras, puntos y espacios entre palabras'),
  body('fuente.titulo_fuente')
    .trim()
    .matches(REGEX_ALFABETICO)
    .withMessage('El título de la fuente solo admite letras, puntos y espacios entre palabras'),
  body('fuente.ubicacion_fisica')
    .trim()
    .matches(REGEX_ALFABETICO)
    .withMessage('La ubicación física solo admite letras, puntos y espacios entre palabras'),
  body('tiempo_total_min')
    .isInt({ min: 1 }).withMessage('El tiempo total debe ser un número entero positivo'),
  body('precio')
    .isFloat({ min: 0 }).withMessage('El precio debe ser un valor numérico válido'),
  body('pasos')
    .isArray({ min: 1 }).withMessage('Debe incluir al menos un paso de elaboración'),
  body('pasos.*.numero_paso')
    .isInt({ min: 1 }).withMessage('El número de paso debe ser numérico'),
  body('pasos.*.operacion')
    .trim()
    .matches(REGEX_ALFABETICO)
    .withMessage('La operación solo admite letras, puntos y espacios entre palabras'),
  body('pasos.*.tiempo_previsto_min')
    .isInt({ min: 1 }).withMessage('El tiempo del paso debe ser numérico'),
  body('pasos.*.ingredientes.*.nombre')
    .optional()
    .trim()
    .matches(REGEX_ALFABETICO)
    .withMessage('El ingrediente del paso solo admite letras, puntos y espacios'),
  body('pasos.*.ingredientes.*.cantidad')
    .optional()
    .isFloat({ gt: 0 }).withMessage('La cantidad debe ser numérica'),
  body('pasos.*.ingredientes.*.unidad_medida')
    .optional()
    .trim()
    .matches(REGEX_ALFABETICO)
    .withMessage('La unidad de medida solo admite letras, puntos y espacios'),
  body('pasos.*.utensilios.*')
    .optional()
    .trim()
    .matches(REGEX_ALFABETICO)
    .withMessage('El utensilio solo admite letras, puntos y espacios'),
  manejarErroresValidacion,
];



// Validación para GET /api/recetas/:numero_clave
export const validarParametroClave = [
  param('numero_clave')
    .isInt({ min: 1 })
    .withMessage('El número clave de la receta debe ser un entero positivo'),
  manejarErroresValidacion,
];

// Validación para filtros en GET /api/recetas
export const validarFiltrosRecetas = [
  query('tipo_plato')
    .optional()
    .trim()
    .matches(REGEX_ALFABETICO)
    .withMessage('El filtro tipo_plato solo admite letras, puntos y espacios'),
  query('ingrediente_principal')
    .optional()
    .trim()
    .matches(REGEX_ALFABETICO)
    .withMessage('El filtro ingrediente_principal solo admite letras, puntos y espacios'),
  query('tiempo_max')
    .optional()
    .isInt({ min: 1 })
    .withMessage('El tiempo máximo de preparación debe ser un número entero positivo en minutos'),
  manejarErroresValidacion,
];
