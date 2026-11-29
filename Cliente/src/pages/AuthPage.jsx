/**
 * Página de Autenticación
 * Soporta inicio de sesión por usuario, correo o teléfono, 
 * registro con validación, 
 * recuperación de contraseña 
 * y acceso con los 6 proveedores OAuth.
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const PROVEEDORES_OAUTH = [
  { id: 'google', nombre: 'Google' },
  { id: 'github', nombre: 'GitHub' },
  { id: 'facebook', nombre: 'Facebook' },
  { id: 'twitter', nombre: 'Twitter / X' },
  { id: 'instagram', nombre: 'Instagram' },
  { id: 'linkedin', nombre: 'LinkedIn' },
];

export default function AuthPage() {
  const [modo, setModo] = useState('login'); // 'login' | 'registro' | 'recuperar' | 'restablecer'
  const [form, setForm] = useState({
    identificador: '',
    username: '',
    email: '',
    telefono: '',
    password: '',
    resetToken: '',
    nuevaPassword: '',
  });

  const { iniciarSesion } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/auth/login', {
        identificador: form.identificador,
        password: form.password,
      });
      iniciarSesion(data.token, data.usuario);
      navigate('/');
    } catch (err) {
      Swal.fire('Acceso denegado', err.response?.data?.mensaje || 'Error al iniciar sesión', 'error');
    }
  };

  const handleRegistro = async (e) => {
    e.preventDefault();
    try {
      await api.post('/auth/registro', {
        username: form.username,
        email: form.email,
        telefono: form.telefono,
        password: form.password,
      });
      Swal.fire('Registrado', 'Cuenta creada. Ahora puedes iniciar sesión.', 'success');
      setModo('login');
    } catch (err) {
      const msg = err.response?.data?.errores?.[0]?.msg || err.response?.data?.mensaje || 'Error en registro';
      Swal.fire('Validación', msg, 'warning');
    }
  };

  const handleRecuperar = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/auth/olvide-password', { identificador: form.identificador });
      setForm({ ...form, resetToken: data.resetToken || '' });
      Swal.fire('Token generado', 'Ingresa tu nueva contraseña para desbloquear tu cuenta.', 'info');
      setModo('restablecer');
    } catch (err) {
      Swal.fire('Error', err.response?.data?.mensaje || 'Usuario no encontrado', 'error');
    }
  };

  const handleRestablecer = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/auth/restablecer-password', {
        resetToken: form.resetToken,
        nuevaPassword: form.nuevaPassword,
      });
      Swal.fire('Listo', data.mensaje, 'success');
      setModo('login');
    } catch (err) {
      Swal.fire('Error', err.response?.data?.mensaje || 'Token inválido', 'error');
    }
  };

  return (
    <main className="auth-wrapper">
      <section className="auth-card">
        <h1 style={{ marginBottom: '0.25rem', color: 'var(--primary-dark)' }}>Arte Culinario</h1>
        <p style={{ color: 'var(--text-muted)', marginBottom: '1.25rem', fontSize: '0.9rem' }}>
          Gestión de Recetario y Cocina Profesional
        </p>

        {modo === 'login' && (
          <form onSubmit={handleLogin}>
            <div className="form-group">
              <label>Usuario, Correo o Teléfono</label>
              <input
                name="identificador"
                value={form.identificador}
                onChange={handleChange}
                placeholder="chef_mario / mario@cocina.com / 1122334455"
                required
              />
            </div>
            <div className="form-group">
              <label>Contraseña</label>
              <input type="password" name="password" value={form.password} onChange={handleChange} required />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
              Ingresar a Cocina
            </button>

            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.85rem', fontSize: '0.85rem' }}>
              <button type="button" className="btn-sm btn-secondary" onClick={() => setModo('registro')}>
                Crear cuenta
              </button>
              <button type="button" className="btn-sm btn-secondary" onClick={() => setModo('recuperar')}>
                ¿Te olvidaste la contraseña?
              </button>
            </div>

            <hr style={{ margin: '1.25rem 0', border: 'none', borderTop: '1px solid var(--border)' }} />
            <p style={{ textAlign: 'center', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              O ingresa con tu cuenta social:
            </p>
            <div className="oauth-grid">
              {PROVEEDORES_OAUTH.map((p) => (
                <a key={p.id} href={`https://localhost:3443/api/auth/${p.id}`} className="oauth-btn">
                  {p.nombre}
                </a>
              ))}
            </div>
          </form>
        )}

        {modo === 'registro' && (
          <form onSubmit={handleRegistro}>
            <div className="form-group">
              <label>Nombre de Usuario</label>
              <input name="username" value={form.username} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label>Correo Electrónico</label>
              <input type="email" name="email" value={form.email} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label>Teléfono (solo números)</label>
              <input name="telefono" value={form.telefono} onChange={handleChange} pattern="[0-9]{7,15}" required />
            </div>
            <div className="form-group">
              <label>Contraseña (mínimo 8 caracteres)</label>
              <input type="password" name="password" value={form.password} onChange={handleChange} minLength={8} required />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
              Registrar Cocinero
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ width: '100%', marginTop: '0.5rem' }}
              onClick={() => setModo('login')}
            >
              Volver al inicio de sesión
            </button>
          </form>
        )}

        {modo === 'recuperar' && (
          <form onSubmit={handleRecuperar}>
            <div className="form-group">
              <label>Usuario, Correo o Teléfono registrado</label>
              <input name="identificador" value={form.identificador} onChange={handleChange} required />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
              Solicitar Recuperación
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ width: '100%', marginTop: '0.5rem' }}
              onClick={() => setModo('login')}
            >
              Cancelar
            </button>
          </form>
        )}

        {modo === 'restablecer' && (
          <form onSubmit={handleRestablecer}>
            <div className="form-group">
              <label>Token de Recuperación</label>
              <input name="resetToken" value={form.resetToken} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label>Nueva Contraseña</label>
              <input
                type="password"
                name="nuevaPassword"
                value={form.nuevaPassword}
                onChange={handleChange}
                minLength={8}
                required
              />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
              Actualizar y Desbloquear
            </button>
          </form>
        )}
      </section>
    </main>
  );
}
