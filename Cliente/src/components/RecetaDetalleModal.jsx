export default function RecetaDetalleModal({ receta, onClose }) {
  if (!receta) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <article className="modal-content" onClick={(e) => e.stopPropagation()}>
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', gap: '1rem' }}>
          <div>
            <span className="badge-clave">Receta Clave #{receta.numero_clave}</span>
            <h2 style={{ marginTop: '0.35rem' }}>{receta.nombre_plato}</h2>
            <p className="card-meta">
              <span>Tipo: <strong>{receta.tipo_plato}</strong></span> •
              <span>Base: <strong>{receta.ingrediente_principal}</strong></span> •
              <span>Tiempo total: <strong>{receta.tiempo_total_min} min</strong></span> •
              <span>Precio: <strong>${receta.precio.toFixed(2)}</strong></span>
            </p>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
            Cerrar
          </button>
        </header>

        <div className="fuente-box" style={{ margin: '1rem 0' }}>
          <strong>Origen Documental:</strong> {receta.fuente.titulo_fuente} ({receta.fuente.tipo_fuente}) <br />
          <strong>Ubicación Física:</strong> {receta.fuente.ubicacion_fisica}
        </div>

        {receta.comentario_personal && (
          <p style={{ fontStyle: 'italic', color: 'var(--secondary)', marginBottom: '1rem' }}>
            “{receta.comentario_personal}”
          </p>
        )}

        <h3>Elaboración Paso a Paso</h3>
        <div style={{ marginTop: '0.75rem' }}>
          {receta.pasos.map((paso) => (
            <div key={paso.numero_paso} className="paso-item">
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap' }}>
                <strong>Paso {paso.numero_paso}: {paso.operacion}</strong>
                <span className="badge-clave">{paso.tiempo_previsto_min} min</span>
              </div>
              <p style={{ fontSize: '0.88rem', marginTop: '0.4rem' }}>
                <strong>Utensilios:</strong> {paso.utensilios.join(', ')}
              </p>
              {paso.ingredientes.length > 0 && (
                <ul style={{ marginTop: '0.4rem', paddingLeft: '1.25rem', fontSize: '0.9rem' }}>
                  {paso.ingredientes.map((ing, i) => (
                    <li key={i}>
                      {ing.nombre}: {ing.cantidad} {ing.unidad_medida}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      </article>
    </div>
  );
}
