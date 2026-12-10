import { useState, useEffect, useCallback } from 'react';
import { getPedidosCocina, actualizarEstadoCocina, type PedidoCocinaDTO } from '../services/api';
import ModalIncidente from './ModalIncidente';

export default function PanelCocina() {
  const [modalIncidenteAbierto, setModalIncidenteAbierto] = useState(false);
  const [ventaIncidenteId, setVentaIncidenteId] = useState<number | null>(null);

  const [pedidos, setPedidos] = useState<PedidoCocinaDTO[]>([]);
  const [filtro, setFiltro] = useState<'todos' | 'pendiente' | 'en_proceso'>('todos');
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);

  const cargarPedidos = useCallback(async () => {
    setError(null);
    try {
      const data = await getPedidosCocina();
      setPedidos(data);
    } catch (err: any) {
      setError(err?.message || 'No se pudieron cargar los pedidos de cocina');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarPedidos();
  }, [cargarPedidos]);

  useEffect(() => {
    if (!autoRefresh) return;
    const id = window.setInterval(cargarPedidos, 10000);
    return () => window.clearInterval(id);
  }, [autoRefresh, cargarPedidos]);

  async function cambiarEstado(idVenta: number, nuevoEstado: string) {
    setError(null);
    setMensaje(null);
    try {
      await actualizarEstadoCocina(idVenta, nuevoEstado);
      await cargarPedidos();
    } catch (err: any) {
      setError(err?.message || 'No se pudo actualizar el pedido');
    }
  }

  function abrirModalIncidente(idVenta: number | null = null) {
    setVentaIncidenteId(idVenta);
    setModalIncidenteAbierto(true);
  }

  const pedidosFiltrados = pedidos.filter((p) => (filtro === 'todos' ? true : p.estado === filtro));
  const totalPendientes = pedidos.filter((p) => p.estado === 'pendiente').length;
  const totalProceso = pedidos.filter((p) => p.estado === 'en_proceso').length;

  if (cargando) {
    return <p style={{ color: 'var(--ink-soft)' }}>Cargando cola de cocina...</p>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', margin: 0, fontSize: '1.6rem' }}>Cocina (KDS)</h1>
          <span style={{ fontSize: '0.82rem', color: 'var(--ink-soft)' }}>
            {totalPendientes} pendiente(s) · {totalProceso} en preparación
          </span>
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
          {(['todos', 'pendiente', 'en_proceso'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFiltro(tab)}
              style={{
                background: filtro === tab ? 'var(--green)' : 'var(--white)',
                color: filtro === tab ? 'var(--white)' : 'var(--ink)',
                border: '1px solid var(--line)',
                padding: '6px 12px',
                borderRadius: '4px',
                cursor: 'pointer',
                fontWeight: 600,
                fontSize: '0.82rem',
                textTransform: 'capitalize',
              }}
            >
              {tab.replace('_', ' ')}
            </button>
          ))}


          <button
            type="button"
            onClick={() => abrirModalIncidente(null)}
            style={{
              background: '#fef2f2',
              color: '#991b1b',
              border: '1px solid #fca5a5',
              padding: '6px 12px',
              borderRadius: '4px',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '0.82rem',
            }}
          >
            Reportar Incidente
          </button>

          <button
            type="button"
            onClick={() => {
              setMensaje(null);
              cargarPedidos();
            }}
            style={{ background: 'var(--white)', border: '1px solid var(--line)', padding: '6px 14px', borderRadius: '4px', cursor: 'pointer', fontWeight: 600, fontSize: '0.85rem' }}
          >
            Actualizar
          </button>
        </div>
      </div>

      {error && (
        <div style={{ background: '#fee2e2', border: '1px solid #ef4444', color: '#991b1b', padding: '10px 14px', borderRadius: '4px', fontSize: '0.88rem' }}>
          {error}
        </div>
      )}

      {mensaje && (
        <div style={{ background: 'var(--green-tint)', border: '1px solid var(--green)', color: 'var(--green-deep)', padding: '10px 14px', borderRadius: '4px', fontSize: '0.88rem' }}>
          {mensaje}
        </div>
      )}

      {pedidosFiltrados.length === 0 ? (
        <div style={{ background: 'var(--bg-panel)', border: '1px solid var(--line)', borderRadius: '4px', padding: '40px 20px', textAlign: 'center', color: 'var(--ink-soft)' }}>
          No hay pedidos en esta vista de cocina.
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: '16px' }}>
          {pedidosFiltrados.map((p) => {
            const enProceso = p.estado === 'en_proceso';
            const esDelivery = p.tipoVenta === 'delivery';
            return (
              <article
                key={p.idVenta}
                style={{
                  background: 'var(--bg-panel)',
                  border: `2px solid ${enProceso ? '#d97706' : esDelivery ? '#0284c7' : 'var(--line)'}`,
                  borderRadius: '6px',
                  padding: '18px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ fontSize: '1.05rem', color: 'var(--ink)' }}>
                    {p.mesa ? `Mesa ${p.mesa}` : 'Delivery'} · #{p.idVenta}
                  </strong>
                  <span
                    style={{
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      padding: '3px 8px',
                      borderRadius: '999px',
                      background: enProceso ? '#fef3c7' : 'var(--green-tint)',
                      color: enProceso ? '#92400e' : 'var(--green)',
                    }}
                  >
                    {p.estado.replace('_', ' ')}
                  </span>
                </div>

                {p.fecha && (
                  <span style={{ fontSize: '0.76rem', color: 'var(--ink-faint)' }}>
                    Ingreso: {new Date(p.fecha).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                )}

                <p style={{ margin: 0, fontSize: '0.92rem', color: 'var(--ink)', lineHeight: 1.5, background: 'var(--white)', padding: '10px', borderRadius: '4px', border: '1px solid var(--line)' }}>
                  {p.pedido}
                </p>

                <div style={{ display: 'flex', gap: '8px', marginTop: 'auto' }}>
                  {p.estado === 'pendiente' && (
                    <button
                      type="button"
                      onClick={() => cambiarEstado(p.idVenta, 'en_proceso')}
                      style={{ flex: 1, background: '#d97706', color: '#fff', border: 'none', borderRadius: '4px', padding: '9px', fontWeight: 600, cursor: 'pointer', fontSize: '0.85rem' }}
                    >
                      Preparar
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => cambiarEstado(p.idVenta, 'listo')}
                    style={{ flex: 1, background: 'var(--green)', color: 'var(--white)', border: 'none', borderRadius: '4px', padding: '9px', fontWeight: 600, cursor: 'pointer', fontSize: '0.85rem' }}
                  >
                    Marcar Listo
                  </button>
                  <button
                    type="button"
                    title="Reportar merma o problema en este pedido"
                    onClick={() => abrirModalIncidente(p.idVenta)}
                    style={{
                      background: '#fef2f2',
                      color: '#991b1b',
                      border: '1px solid #fca5a5',
                      borderRadius: '4px',
                      padding: '9px 10px',
                      fontWeight: 600,
                      cursor: 'pointer',
                      fontSize: '0.78rem',
                    }}
                  >
                    Incidente
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ModalIncidente
        abierto={modalIncidenteAbierto}
        onClose={() => setModalIncidenteAbierto(false)}
        onRegistrado={(msg) => setMensaje(msg)}
        tipoInicial="merma"
        idVentaInicial={ventaIncidenteId}
      />
    </div>
  );
}