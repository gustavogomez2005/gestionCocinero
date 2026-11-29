/**
 * Formulario Dinámico y Vista Detallada de Recetas
* Permite crear o editar recetas con múltiples pasos,
*  ingredientes y utensilios especiales
 */
import { useState, useEffect } from 'react';
import Swal from 'sweetalert2';
import api from '../services/api';

const pasoVacio = (numero) => ({
  numero_paso: numero,
  operacion: '',
  tiempo_previsto_min: 5,
  comentario_opcional: '',
  ingredientes: [{ nombre: '', cantidad: 1, unidad_medida: 'gramos' }],
  utensilios: [''],
});

export default function RecetaFormModal({ recetaEditar, onClose, onGuardado }) {
  const [form, setForm] = useState({
    nombre_plato: '',
    tipo_plato: '',
    ingrediente_principal: '',
    tiempo_total_min: 30,
    precio: 0,
    comentario_personal: '',
    fuente: {
      titulo_fuente: '',
      tipo_fuente: 'Libro',
      ubicacion_fisica: '',
      observaciones: '',
    },
    pasos: [pasoVacio(1)],
  });

  useEffect(() => {
    if (recetaEditar) {
      setForm({
        ...recetaEditar,
        pasos: recetaEditar.pasos.map((p) => ({
          ...p,
          utensilios: p.utensilios[0] === 'Ninguno' ? [''] : p.utensilios,
        })),
      });
    }
  }, [recetaEditar]);

  const actualizarPaso = (idx, campo, valor) => {
    const nuevosPasos = [...form.pasos];
    nuevosPasos[idx][campo] = valor;
    setForm({ ...form, pasos: nuevosPasos });
  };

  const agregarPaso = () => {
    setForm({ ...form, pasos: [...form.pasos, pasoVacio(form.pasos.length + 1)] });
  };

  const agregarIngrediente = (pasoIdx) => {
    const nuevosPasos = [...form.pasos];
    nuevosPasos[pasoIdx].ingredientes.push({ nombre: '', cantidad: 1, unidad_medida: 'gramos' });
    setForm({ ...form, pasos: nuevosPasos });
  };

  const actualizarIngrediente = (pasoIdx, ingIdx, campo, valor) => {
    const nuevosPasos = [...form.pasos];
    nuevosPasos[pasoIdx].ingredientes[ingIdx][campo] = valor;
    setForm({ ...form, pasos: nuevosPasos });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      tiempo_total_min: Number(form.tiempo_total_min),
      precio: Number(form.precio),
      pasos: form.pasos.map((p, idx) => ({
        numero_paso: idx + 1,
        operacion: p.operacion,
        tiempo_previsto_min: Number(p.tiempo_previsto_min),
        comentario_opcional: p.comentario_opcional,
        ingredientes: p.ingredientes
          .filter((i) => i.nombre.trim() !== '')
          .map((i) => ({ ...i, cantidad: Number(i.cantidad) })),
        utensilios: p.utensilios.filter((u) => u.trim() !== ''),
      })),
    };

    try {
      if (recetaEditar) {
        await api.put(`/recetas/${recetaEditar.numero_clave}`, payload);
        Swal.fire('Actualizada', 'Receta modificada correctamente.', 'success');
      } else {
        await api.post('/recetas', payload);
        Swal.fire('Creada', 'Nueva receta guardada en el archivo culinario.', 'success');
      }
      onGuardado();
      onClose();
    } catch (err) {
      const msg = err.response?.data?.errores?.[0]?.msg || err.response?.data?.mensaje || 'Revisa los campos';
      Swal.fire('Error de validación', msg, 'error');
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <header style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
          <h2>{recetaEditar ? `Editar Receta #${recetaEditar.numero_clave}` : 'Nueva Receta Culinaria'}</h2>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
            Cerrar
          </button>
        </header>

        <form onSubmit={handleSubmit}>
          <div className="row-2">
            <div className="form-group">
              <label>Nombre del Plato</label>
              <input
                value={form.nombre_plato}
                onChange={(e) => setForm({ ...form, nombre_plato: e.target.value })}
                placeholder="Ej. Merluza a la vasca"
                required
              />
            </div>
            <div className="form-group">
              <label>Tipo de Plato</label>
              <input
                value={form.tipo_plato}
                onChange={(e) => setForm({ ...form, tipo_plato: e.target.value })}
                placeholder="Ej. Pescado"
                required
              />
            </div>
          </div>

          <div className="row-3">
            <div className="form-group">
              <label>Ingrediente Principal</label>
              <input
                value={form.ingrediente_principal}
                onChange={(e) => setForm({ ...form, ingrediente_principal: e.target.value })}
                placeholder="Ej. Merluza"
                required
              />
            </div>
            <div className="form-group">
              <label>Tiempo Total Paralelo (min)</label>
              <input
                type="number"
                min="1"
                value={form.tiempo_total_min}
                onChange={(e) => setForm({ ...form, tiempo_total_min: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label>Precio en Carta ($)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={form.precio}
                onChange={(e) => setForm({ ...form, precio: e.target.value })}
                required
              />
            </div>
          </div>

          <fieldset style={{ border: '1px solid var(--border)', padding: '1rem', borderRadius: '8px', marginBottom: '1rem' }}>
            <legend style={{ fontWeight: 700, padding: '0 0.4rem' }}>Fuente Documental y Archivo Físico</legend>
            <div className="row-3">
              <div className="form-group">
                <label>Título de la Fuente</label>
                <input
                  value={form.fuente.titulo_fuente}
                  onChange={(e) => setForm({ ...form, fuente: { ...form.fuente, titulo_fuente: e.target.value } })}
                  placeholder="Ej. Enciclopedia Culinaria"
                  required
                />
              </div>
              <div className="form-group">
                <label>Tipo de Fuente</label>
                <select
                  value={form.fuente.tipo_fuente}
                  onChange={(e) => setForm({ ...form, fuente: { ...form.fuente, tipo_fuente: e.target.value } })}
                >
                  <option value="Libro">Libro</option>
                  <option value="Prensa">Prensa</option>
                  <option value="TV">T.V.</option>
                  <option value="Familia">Familia</option>
                  <option value="Otro">Otro</option>
                </select>
              </div>
              <div className="form-group">
                <label>Ubicación Física</label>
                <input
                  value={form.fuente.ubicacion_fisica}
                  onChange={(e) => setForm({ ...form, fuente: { ...form.fuente, ubicacion_fisica: e.target.value } })}
                  placeholder="Ej. Estanteria Norte Balda Alta"
                  required
                />
              </div>
            </div>
          </fieldset>

          <div className="form-group">
            <label>Comentario Personal del Cocinero</label>
            <textarea
              rows="2"
              value={form.comentario_personal || ''}
              onChange={(e) => setForm({ ...form, comentario_personal: e.target.value })}
            />
          </div>

          <h3 style={{ margin: '1rem 0 0.75rem' }}>Pasos de Elaboración</h3>
          {form.pasos.map((paso, idx) => (
            <div key={idx} className="paso-item">
              <strong>Paso #{idx + 1}</strong>
              <div className="row-2" style={{ marginTop: '0.5rem' }}>
                <div className="form-group">
                  <label>Operación a realizar</label>
                  <input
                    value={paso.operacion}
                    onChange={(e) => actualizarPaso(idx, 'operacion', e.target.value)}
                    placeholder="Ej. Sellar los lomos a fuego fuerte"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Tiempo previsto (min)</label>
                  <input
                    type="number"
                    min="1"
                    value={paso.tiempo_previsto_min}
                    onChange={(e) => actualizarPaso(idx, 'tiempo_previsto_min', e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Utensilios especiales (separados por coma, opcional)</label>
                <input
                  value={paso.utensilios.join(', ')}
                  onChange={(e) =>
                    actualizarPaso(
                      idx,
                      'utensilios',
                      e.target.value.split(',').map((u) => u.trim())
                    )
                  }
                  placeholder="Ej. Sarten antiadherente, Pinzas"
                />
              </div>

              <div style={{ marginTop: '0.5rem' }}>
                <label style={{ fontSize: '0.85rem', fontWeight: 600 }}>Ingredientes de este paso:</label>
                {paso.ingredientes.map((ing, iIdx) => (
                  <div key={iIdx} className="row-3" style={{ marginTop: '0.4rem' }}>
                    <input
                      placeholder="Ingrediente"
                      value={ing.nombre}
                      onChange={(e) => actualizarIngrediente(idx, iIdx, 'nombre', e.target.value)}
                    />
                    <input
                      type="number"
                      step="0.1"
                      placeholder="Cantidad"
                      value={ing.cantidad}
                      onChange={(e) => actualizarIngrediente(idx, iIdx, 'cantidad', e.target.value)}
                    />
                    <input
                      placeholder="Unidad (gramos, ml)"
                      value={ing.unidad_medida}
                      onChange={(e) => actualizarIngrediente(idx, iIdx, 'unidad_medida', e.target.value)}
                    />
                  </div>
                ))}
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ marginTop: '0.5rem' }}
                  onClick={() => agregarIngrediente(idx)}
                >
                  + Añadir ingrediente al paso
                </button>
              </div>
            </div>
          ))}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', justifyContent: 'space-between' }}>
            <button type="button" className="btn btn-secondary" onClick={agregarPaso}>
              + Añadir Paso
            </button>
            <button type="submit" className="btn btn-primary">
              Guardar Receta Completa
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
