/**
 * Panel Principal del Recetario y App
 */
import { useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import RecetaFormModal from '../components/RecetaFormModal';
import RecetaDetalleModal from '../components/RecetaDetalleModal';

export default function RecetarioPage() {
  const { usuario, cerrarSesion } = useAuth();
  const [recetas, setRecetas] = useState([]);
  const [filtros, setFiltros] = useState({ tipo_plato: '', ingrediente_principal: '', tiempo_max: '' });
  const [recetaDetalle, setRecetaDetalle] = useState(null);
  const [modalFormAbierto, setModalFormAbierto] = useState(false);
  const [recetaEditar, setRecetaEditar] = useState(null);

  const cargarRecetas = async (params = filtros) => {
    try {
      const query = {};
      if (params.tipo_plato) query.tipo_plato = params.tipo_plato;
      if (params.ingrediente_principal) query.ingrediente_principal = params.ingrediente_principal;
      if (params.tiempo_max) query.tiempo_max = params.tiempo_max;

      const { data } = await api.get('/recetas', { params: query });
      setRecetas(data.recetas);
    } catch (err) {
      Swal.fire('Error', err.response?.data?.errores?.[0]?.msg || 'No se pudieron cargar las recetas', 'error');
    }
  };

  useEffect(() => {
    cargarRecetas();
  }, []);

  const verDetalle = async (numeroClave, modoEdicion = false) => {
    try {
      const { data } = await api.get(`/recetas/${numeroClave}`);
      if (modoEdicion) {
        setRecetaEditar(data.receta);
        setModalFormAbierto(true);
      } else {
        setRecetaDetalle(data.receta);
      }
    } catch {
      Swal.fire('Error', 'No se pudo obtener el detalle de la receta', 'error');
    }
  };

  const eliminarReceta = async (numeroClave, nombre) => {
    const confirm = await Swal.fire({
      title: `¿Eliminar "${nombre}"?`,
      text: `Se borrará la receta clave #${numeroClave} y todos sus pasos.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
    });

    if (confirm.isConfirmed) {
      await api.delete(`/recetas/${numeroClave}`);
      cargarRecetas();
      Swal.fire('Eliminada', 'Receta eliminada del archivo.', 'success');
    }
  };

  return (
    <>
      <nav className="navbar">
        <span className="navbar-brand">Archivo Culinario • Chef {usuario?.username}</span>
        <div className="navbar-actions">
          <button
            className="btn btn-primary btn-sm"
            onClick={() => {
              setRecetaEditar(null);
              setModalFormAbierto(true);
            }}
          >
            + Nueva Receta
          </button>
          <button className="btn btn-secondary btn-sm" onClick={cerrarSesion}>
            Cerrar Sesión
          </button>
        </div>
      </nav>

      <main className="container">
        <form
          className="filtros-grid"
          onSubmit={(e) => {
            e.preventDefault();
            cargarRecetas();
          }}
        >
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Tipo de Plato</label>
            <input
              placeholder="Carne, Pescado, Huevos..."
              value={filtros.tipo_plato}
              onChange={(e) => setFiltros({ ...filtros, tipo_plato: e.target.value })}
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Ingrediente Principal</label>
            <input
              placeholder="Pollo, Merluza..."
              value={filtros.ingrediente_principal}
              onChange={(e) => setFiltros({ ...filtros, ingrediente_principal: e.target.value })}
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Tiempo Máximo (min)</label>
            <input
              type="number"
              min="1"
              placeholder="Ej. 45"
              value={filtros.tiempo_max}
              onChange={(e) => setFiltros({ ...filtros, tiempo_max: e.target.value })}
            />
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button type="submit" className="btn btn-primary">
              Filtrar
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                const limpio = { tipo_plato: '', ingrediente_principal: '', tiempo_max: '' };
                setFiltros(limpio);
                cargarRecetas(limpio);
              }}
            >
              Limpiar
            </button>
          </div>
        </form>

        <section className="recetas-grid">
          {recetas.map((r) => (
            <article key={r.numero_clave} className="receta-card">
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="badge-clave">Clave #{r.numero_clave}</span>
                  <strong>${Number(r.precio).toFixed(2)}</strong>
                </div>
                <h3 style={{ marginTop: '0.5rem' }}>{r.nombre_plato}</h3>
                <p className="card-meta">
                  <span>{r.tipo_plato}</span> • <span>{r.ingrediente_principal}</span> •{' '}
                  <span>{r.tiempo_total_min} min</span>
                </p>
                <div className="fuente-box">
                  <strong>{r.tipo_fuente}:</strong> {r.titulo_fuente} <br />
                  <small>Ubicación: {r.ubicacion_fisica}</small>
                </div>
              </div>

              <div className="card-actions">
                <button className="btn btn-primary btn-sm" onClick={() => verDetalle(r.numero_clave, false)}>
                  Ver Pasos
                </button>
                <button className="btn btn-secondary btn-sm" onClick={() => verDetalle(r.numero_clave, true)}>
                  Editar
                </button>
                <button
                  className="btn btn-danger btn-sm"
                  onClick={() => eliminarReceta(r.numero_clave, r.nombre_plato)}
                >
                  Eliminar
                </button>
              </div>
            </article>
          ))}
        </section>
      </main>

      <RecetaDetalleModal receta={recetaDetalle} onClose={() => setRecetaDetalle(null)} />

      {modalFormAbierto && (
        <RecetaFormModal
          recetaEditar={recetaEditar}
          onClose={() => setModalFormAbierto(false)}
          onGuardado={() => cargarRecetas()}
        />
      )}
    </>
  );
}
