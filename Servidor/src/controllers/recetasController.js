/**
 * Controlador Transaccional de Recetas
 * Registra atómicamente la fuente documental con su ubicación física, 
 * el plato con su número clave, los pasos, 
 * los ingredientes por paso y los utensilios especiales.
 */
import pool from '../config/db.js';

const obtenerOCrearCatalogo = async (conn, tabla, nombre) => {
  const [rows] = await conn.query(`SELECT id FROM ${tabla} WHERE nombre = ?`, [nombre]);
  if (rows.length > 0) return rows[0].id;
  const [res] = await conn.query(`INSERT INTO ${tabla} (nombre) VALUES (?)`, [nombre]);
  return res.insertId;
};


export const crearReceta = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const {
      nombre_plato,
      tipo_plato,
      ingrediente_principal,
      fuente,
      tiempo_total_min,
      precio,
      comentario_personal,
      pasos,
    } = req.body;

    // 1. Insertar fuente documental y ubicación física
    const [resFuente] = await conn.query(
      'INSERT INTO fuentes_documentales (titulo_fuente, tipo_fuente, ubicacion_fisica, observaciones) VALUES (?, ?, ?, ?)',
      [fuente.titulo_fuente, fuente.tipo_fuente, fuente.ubicacion_fisica, fuente.observaciones || null]
    );

    // 2. Resolver catálogos
    const tipoPlatoId = await obtenerOCrearCatalogo(conn, 'tipos_plato', tipo_plato);
    const ingPrincipalId = await obtenerOCrearCatalogo(conn, 'ingredientes', ingrediente_principal);

    // 3. Crear receta (genera numero_clave único)
    const [resReceta] = await conn.query(
      `INSERT INTO recetas 
       (nombre_plato, tipo_plato_id, ingrediente_principal_id, fuente_id, tiempo_total_min, precio, comentario_personal)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [nombre_plato, tipoPlatoId, ingPrincipalId, resFuente.insertId, tiempo_total_min, precio, comentario_personal || null]
    );
    const numeroClave = resReceta.insertId;

    // 4. Insertar pasos, sus ingredientes y sus utensilios
    for (const paso of pasos) {
      const [resPaso] = await conn.query(
        'INSERT INTO pasos_receta (receta_clave, numero_paso, operacion, tiempo_previsto_min, comentario_opcional) VALUES (?, ?, ?, ?, ?)',
        [numeroClave, paso.numero_paso, paso.operacion, paso.tiempo_previsto_min, paso.comentario_opcional || null]
      );
      const pasoId = resPaso.insertId;

      if (Array.isArray(paso.ingredientes)) {
        for (const ing of paso.ingredientes) {
          const ingId = await obtenerOCrearCatalogo(conn, 'ingredientes', ing.nombre);
          await conn.query(
            'INSERT INTO paso_ingredientes (paso_id, ingrediente_id, cantidad, unidad_medida) VALUES (?, ?, ?, ?)',
            [pasoId, ingId, ing.cantidad, ing.unidad_medida]
          );
        }
      }

      if (Array.isArray(paso.utensilios)) {
        for (const utNombre of paso.utensilios) {
          const utId = await obtenerOCrearCatalogo(conn, 'utensilios', utNombre);
          await conn.query(
            'INSERT INTO paso_utensilios (paso_id, utensilios_id) VALUES (?, ?)',
            [pasoId, utId]
          );
        }
      }
    }

    await conn.commit();
    res.status(201).json({
      ok: true,
      mensaje: 'Receta registrada correctamente',
      numero_clave: numeroClave,
      nombre_plato,
    });
  } catch (error) {
    await conn.rollback();
    res.status(400).json({ ok: false, mensaje: 'Error al guardar la receta', detalle: error.message });
  } finally {
    conn.release();
  }
};
/*
export const obtenerRecetas = async (req, res) => {
  try {
    const [recetas] = await pool.query(`
      SELECT r.numero_clave, r.nombre_plato, tp.nombre AS tipo_plato,
             ip.nombre AS ingrediente_principal, r.tiempo_total_min, r.precio,
             r.comentario_personal, f.titulo_fuente, f.tipo_fuente, f.ubicacion_fisica
      FROM recetas r
      JOIN tipos_plato tp ON r.tipo_plato_id = tp.id
      JOIN ingredientes ip ON r.ingrediente_principal_id = ip.id
      JOIN fuentes_documentales f ON r.fuente_id = f.id
      ORDER BY r.nombre_plato ASC, r.numero_clave ASC
    `);
    res.json({ ok: true, total: recetas.length, recetas });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
};
*/
/**
 * 
 * @param {Actualiza obtenerRecetas para construir filtros dinámicos
 *  parametrizados y añade obtenerRecetaPorClave para ensamblar
 *  la receta completa (fuente física, pasos ordenados, 
 * ingredientes con cantidades 
 * y utensilios especiales por paso).} req 
 * @param {*} res 
 */
// GET /api/recetas?tipo_plato=Carne&ingrediente_principal=Pollo&tiempo_max=45
export const obtenerRecetas = async (req, res) => {
  try {
    const { tipo_plato, ingrediente_principal, tiempo_max } = req.query;

    const condiciones = [];
    const valores = [];

    if (tipo_plato) {
      condiciones.push('tp.nombre LIKE ?');
      valores.push(`%${tipo_plato}%`);
    }

    if (ingrediente_principal) {
      condiciones.push('ip.nombre LIKE ?');
      valores.push(`%${ingrediente_principal}%`);
    }

    if (tiempo_max) {
      condiciones.push('r.tiempo_total_min <= ?');
      valores.push(Number(tiempo_max));
    }

    const whereClause = condiciones.length > 0 ? `WHERE ${condiciones.join(' AND ')}` : '';

    const [recetas] = await pool.query(
      `SELECT 
         r.numero_clave,
         r.nombre_plato,
         tp.nombre AS tipo_plato,
         ip.nombre AS ingrediente_principal,
         r.tiempo_total_min,
         r.precio,
         r.comentario_personal,
         f.titulo_fuente,
         f.tipo_fuente,
         f.ubicacion_fisica
       FROM recetas r
       JOIN tipos_plato tp ON r.tipo_plato_id = tp.id
       JOIN ingredientes ip ON r.ingrediente_principal_id = ip.id
       JOIN fuentes_documentales f ON r.fuente_id = f.id
       ${whereClause}
       ORDER BY r.nombre_plato ASC, r.numero_clave ASC`,
      valores
    );

    res.json({
      ok: true,
      filtros_aplicados: {
        tipo_plato: tipo_plato || null,
        ingrediente_principal: ingrediente_principal || null,
        tiempo_max: tiempo_max ? Number(tiempo_max) : null,
      },
      total: recetas.length,
      recetas,
    });
  } catch (error) {
    res.status(500).json({ ok: false, mensaje: 'Error al consultar recetas', error: error.message });
  }
};

// GET /api/recetas/:numero_clave
export const obtenerRecetaPorClave = async (req, res) => {
  const { numero_clave } = req.params;

  try {
    // 1. Obtener cabecera de la receta y su fuente documental
    const [recetasRows] = await pool.query(
      `SELECT 
         r.numero_clave,
         r.nombre_plato,
         tp.nombre AS tipo_plato,
         ip.nombre AS ingrediente_principal,
         r.tiempo_total_min,
         r.precio,
         r.comentario_personal,
         r.creado_en,
         f.id AS fuente_id,
         f.titulo_fuente,
         f.tipo_fuente,
         f.ubicacion_fisica,
         f.observaciones AS fuente_observaciones
       FROM recetas r
       JOIN tipos_plato tp ON r.tipo_plato_id = tp.id
       JOIN ingredientes ip ON r.ingrediente_principal_id = ip.id
       JOIN fuentes_documentales f ON r.fuente_id = f.id
       WHERE r.numero_clave = ?
       LIMIT 1`,
      [numero_clave]
    );

    if (recetasRows.length === 0) {
      return res.status(404).json({
        ok: false,
        mensaje: `No existe ninguna receta con el número clave ${numero_clave}.`,
      });
    }

    const cabecera = recetasRows[0];

    // 2. Obtener pasos ordenados de elaboración
    const [pasosRows] = await pool.query(
      `SELECT id, numero_paso, operacion, tiempo_previsto_min, comentario_opcional
       FROM pasos_receta
       WHERE receta_clave = ?
       ORDER BY numero_paso ASC`,
      [numero_clave]
    );

    // 3. Obtener ingredientes y utensilios asociados a los pasos de esta receta
    const [ingredientesRows] = await pool.query(
      `SELECT pi.paso_id, i.nombre, pi.cantidad, pi.unidad_medida
       FROM paso_ingredientes pi
       JOIN pasos_receta pr ON pi.paso_id = pr.id
       JOIN ingredientes i ON pi.ingrediente_id = i.id
       WHERE pr.receta_clave = ?`,
      [numero_clave]
    );

    const [utensiliosRows] = await pool.query(
      `SELECT pu.paso_id, u.nombre
       FROM paso_utensilios pu
       JOIN pasos_receta pr ON pu.paso_id = pr.id
       JOIN utensilios u ON pu.utensilio_id = u.id
       WHERE pr.receta_clave = ?`,
      [numero_clave]
    );

    // 4. Ensamblar estructura completa por paso
    const pasosCompletos = pasosRows.map((paso) => {
      const ingredientes = ingredientesRows
        .filter((ing) => ing.paso_id === paso.id)
        .map(({ nombre, cantidad, unidad_medida }) => ({
          nombre,
          cantidad: Number(cantidad),
          unidad_medida,
        }));

      const utensilios = utensiliosRows
        .filter((ut) => ut.paso_id === paso.id)
        .map((ut) => ut.nombre);

      return {
        numero_paso: paso.numero_paso,
        operacion: paso.operacion,
        tiempo_previsto_min: paso.tiempo_previsto_min,
        comentario_opcional: paso.comentario_opcional,
        ingredientes,
        utensilios: utensilios.length > 0 ? utensilios : ['Ninguno'],
      };
    });

    res.json({
      ok: true,
      receta: {
        numero_clave: cabecera.numero_clave,
        nombre_plato: cabecera.nombre_plato,
        tipo_plato: cabecera.tipo_plato,
        ingrediente_principal: cabecera.ingrediente_principal,
        tiempo_total_min: cabecera.tiempo_total_min,
        precio: Number(cabecera.precio),
        comentario_personal: cabecera.comentario_personal,
        fuente: {
          titulo_fuente: cabecera.titulo_fuente,
          tipo_fuente: cabecera.tipo_fuente,
          ubicacion_fisica: cabecera.ubicacion_fisica,
          observaciones: cabecera.fuente_observaciones,
        },
        pasos: pasosCompletos,
      },
    });
  } catch (error) {
    res.status(500).json({ ok: false, mensaje: 'Error al obtener el detalle de la receta', error: error.message });
  }
};


/**
 * Agrega actualizarReceta y eliminarReceta 
 * reutilizando el helper obtenerOCrearCatalogo 
 * dentro de una transacción explícita 
 * (beginTransaction, commit, rollback): 
 */
// PUT /api/recetas/:numero_clave
export const actualizarReceta = async (req, res) => {
  const { numero_clave } = req.params;
  const {
    nombre_plato,
    tipo_plato,
    ingrediente_principal,
    fuente,
    tiempo_total_min,
    precio,
    comentario_personal,
    pasos,
  } = req.body;

  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    // 1. Verificar existencia y bloquear fila de la receta
    const [recetaActual] = await conn.query(
      'SELECT fuente_id FROM recetas WHERE numero_clave = ? FOR UPDATE',
      [numero_clave]
    );

    if (recetaActual.length === 0) {
      await conn.rollback();
      return res.status(404).json({
        ok: false,
        mensaje: `No existe ninguna receta con el número clave ${numero_clave}.`,
      });
    }

    const fuenteId = recetaActual[0].fuente_id;

    // 2. Actualizar la fuente documental y su ubicación física
    await conn.query(
      `UPDATE fuentes_documentales 
       SET titulo_fuente = ?, tipo_fuente = ?, ubicacion_fisica = ?, observaciones = ?
       WHERE id = ?`,
      [
        fuente.titulo_fuente,
        fuente.tipo_fuente,
        fuente.ubicacion_fisica,
        fuente.observaciones || null,
        fuenteId,
      ]
    );

    // 3. Resolver catálogos normalizados
    const tipoPlatoId = await obtenerOCrearCatalogo(conn, 'tipos_plato', tipo_plato);
    const ingPrincipalId = await obtenerOCrearCatalogo(conn, 'ingredientes', ingrediente_principal);

    // 4. Actualizar datos principales de la receta
    await conn.query(
      `UPDATE recetas 
       SET nombre_plato = ?, tipo_plato_id = ?, ingrediente_principal_id = ?,
           tiempo_total_min = ?, precio = ?, comentario_personal = ?
       WHERE numero_clave = ?`,
      [
        nombre_plato,
        tipoPlatoId,
        ingPrincipalId,
        tiempo_total_min,
        precio,
        comentario_personal || null,
        numero_clave,
      ]
    );

    // 5. Reemplazar pasos (ON DELETE CASCADE limpia paso_ingredientes y paso_utensilios)
    await conn.query('DELETE FROM pasos_receta WHERE receta_clave = ?', [numero_clave]);

    for (const paso of pasos) {
      const [resPaso] = await conn.query(
        `INSERT INTO pasos_receta 
         (receta_clave, numero_paso, operacion, tiempo_previsto_min, comentario_opcional)
         VALUES (?, ?, ?, ?, ?)`,
        [
          numero_clave,
          paso.numero_paso,
          paso.operacion,
          paso.tiempo_previsto_min,
          paso.comentario_opcional || null,
        ]
      );
      const pasoId = resPaso.insertId;

      if (Array.isArray(paso.ingredientes)) {
        for (const ing of paso.ingredientes) {
          const ingId = await obtenerOCrearCatalogo(conn, 'ingredientes', ing.nombre);
          await conn.query(
            'INSERT INTO paso_ingredientes (paso_id, ingrediente_id, cantidad, unidad_medida) VALUES (?, ?, ?, ?)',
            [pasoId, ingId, ing.cantidad, ing.unidad_medida]
          );
        }
      }

      if (Array.isArray(paso.utensilios)) {
        for (const utNombre of paso.utensilios) {
          const utId = await obtenerOCrearCatalogo(conn, 'utensilios', utNombre);
          await conn.query(
            'INSERT INTO paso_utensilios (paso_id, utensilios_id) VALUES (?, ?)',
            [pasoId, utId]
          );
        }
      }
    }

    await conn.commit();

    res.json({
      ok: true,
      mensaje: 'Receta actualizada correctamente',
      numero_clave: Number(numero_clave),
      nombre_plato,
    });
  } catch (error) {
    await conn.rollback();
    res.status(400).json({
      ok: false,
      mensaje: 'Error al actualizar la receta; se revirtieron los cambios',
      detalle: error.message,
    });
  } finally {
    conn.release();
  }
};

// DELETE /api/recetas/:numero_clave
export const eliminarReceta = async (req, res) => {
  const { numero_clave } = req.params;
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    // 1. Verificar existencia y obtener fuente asociada
    const [recetaRows] = await conn.query(
      'SELECT numero_clave, nombre_plato, fuente_id FROM recetas WHERE numero_clave = ? FOR UPDATE',
      [numero_clave]
    );

    if (recetaRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({
        ok: false,
        mensaje: `No existe ninguna receta con el número clave ${numero_clave}.`,
      });
    }

    const { nombre_plato, fuente_id } = recetaRows[0];

    // 2. Eliminar receta (elimina en cascada pasos_receta, paso_ingredientes y paso_utensilios)
    await conn.query('DELETE FROM recetas WHERE numero_clave = ?', [numero_clave]);

    // 3. Eliminar fuente documental solo si ninguna otra receta la referencia
    const [usoFuente] = await conn.query(
      'SELECT COUNT(*) AS total FROM recetas WHERE fuente_id = ?',
      [fuente_id]
    );

    if (usoFuente[0].total === 0) {
      await conn.query('DELETE FROM fuentes_documentales WHERE id = ?', [fuente_id]);
    }

    await conn.commit();

    res.json({
      ok: true,
      mensaje: `Receta "${nombre_plato}" (clave ${numero_clave}) eliminada correctamente`,
    });
  } catch (error) {
    await conn.rollback();
    res.status(500).json({
      ok: false,
      mensaje: 'Error al eliminar la receta; se revirtieron los cambios',
      detalle: error.message,
    });
  } finally {
    conn.release();
  }
};