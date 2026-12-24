// Pie de página: texto en monoespaciada, columnas de atajos y la palabra VENTAX enorme cortada abajo.
// Solo contiene enlaces y acciones reales (no se muestra en Cobro para no distraer a la caja).
import { api } from '../api';
import { useCan, useStore, type Tab } from '../store';
import { toastErr, useUi } from '../ui';

function Link({ tab, children }: { tab: Tab; children: string }) {
  return <button type="button" className="foot-link" onClick={() => useStore.getState().setTab(tab)}>{children}</button>;
}

export function Footer() {
  const user = useStore((s) => s.user);
  const shift = useStore((s) => s.shift);
  const biz = useStore((s) => s.settings?.business_name);
  const canReports = useCan('reportes');
  const canTeam = useCan('empleados');
  const canSettings = useCan('ajustes');

  const backup = async () => {
    try { const r = await api<{ file: string }>('/backup', { body: {} }); useStore.getState().showToast('Copia guardada en ' + r.file); } catch (e) { toastErr(e); }
  };

  return (
    <footer className="foot">
      <div className="foot-top">
        <p className="foot-mono">
          VENTAX<sup>™</sup> EXISTE PARA QUE VENDER SEA SIMPLE. PORQUE LLEVAR UNA CAJA NO ES PERSEGUIR PAPELES, ES CUIDAR QUE CADA TURNO CUADRE Y CADA PRODUCTO ESTÉ DONDE DEBE.
        </p>
        <div className="foot-cols">
          <div>
            <h4>ATAJOS</h4>
            <Link tab="venta">Cobro</Link>
            <Link tab="turno">Turnos</Link>
            <Link tab="inventario">Catálogo</Link>
            <Link tab="alertas">Alertas</Link>
          </div>
          {canReports && (
            <div>
              <h4>GESTIÓN</h4>
              <Link tab="reportes">Reportes</Link>
              <Link tab="dashboard">Dashboard</Link>
              <Link tab="asistente">Asistente IA</Link>
            </div>
          )}
          {(canTeam || canSettings) && (
            <div>
              <h4>SISTEMA</h4>
              {canTeam && <Link tab="equipo">Equipo</Link>}
              {canSettings && <Link tab="config">Ajustes y terminales</Link>}
            </div>
          )}
          <div>
            <h4>AYUDA</h4>
            <button type="button" className="foot-link" onClick={() => useUi.getState().set({ tourOpen: true })}>Guía de bienvenida</button>
            <button type="button" className="foot-link" onClick={() => void useStore.getState().lock()}>Bloquear sesión</button>
            <button type="button" className="foot-link" onClick={() => void useStore.getState().logout()}>Salir</button>
          </div>
        </div>
      </div>

      <div className="foot-mid">
        <h3>ESTA CAJA</h3>
        <p className="foot-info">
          {biz ?? 'Mi negocio'}<br />
          Cajero: {user?.name ?? '—'}<br />
          {shift ? `Turno ${shift.shift_name ?? ''} abierto desde las ${shift.opened_at.slice(11, 16)}` : 'Sin turno abierto'}
        </p>
        {canSettings && <button type="button" className="foot-btn" onClick={() => void backup()}>COPIA DE SEGURIDAD <span aria-hidden="true">↳</span></button>}
      </div>

      <div className="foot-mark" aria-hidden="true"><div className="foot-mark-in"><span>VENTAX</span><sup>TM</sup></div></div>
    </footer>
  );
}
