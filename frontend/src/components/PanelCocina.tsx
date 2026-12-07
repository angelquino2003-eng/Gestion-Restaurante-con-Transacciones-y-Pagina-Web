import { useState, useEffect, useCallback } from 'react';
import { getPedidosCocina, actualizarEstadoCocina, type PedidoCocinaDTO } from '../services/api';

export default function PanelCocina() {
  const [pedidos, setPedidos] = useState<PedidoCocinaDTO[]>([]);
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

  async function cambiarEstado(idVenta: number, nuevoEstado: string) {
    setError(null);
    try {
      await actualizarEstadoCocina(idVenta, nuevoEstado);
      await cargarPedidos();
    } catch (err: any) {
      setError(err?.message || 'No se pudo actualizar el pedido');
    }
  }

  if (cargando) {
    return <p style={{ color: 'var(--ink-soft)' }}>Cargando cola de cocina...</p>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 style={{ fontFamily: 'var(--font-display)', margin: 0, fontSize: '1.6rem' }}>Cocina (KDS)</h1>
        <button
          type="button"
          onClick={cargarPedidos}
          style={{ background: 'var(--white)', border: '1px solid var(--line)', padding: '6px 14px', borderRadius: '4px', cursor: 'pointer', fontWeight: 600, fontSize: '0.85rem' }}
        >
          Actualizar
        </button>
      </div>

      {error && (
        <div style={{ background: '#fee2e2', border: '1px solid #ef4444', color: '#991b1b', padding: '10px 14px', borderRadius: '4px', fontSize: '0.88rem' }}>
          {error}
        </div>
      )}

      {pedidos.length === 0 ? (
        <div style={{ background: 'var(--bg-panel)', border: '1px solid var(--line)', borderRadius: '4px', padding: '40px 20px', textAlign: 'center', color: 'var(--ink-soft)' }}>
          No hay pedidos pendientes en cocina.
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
          {pedidos.map((p) => {
            const enProceso = p.estado === 'en_proceso';
            return (
              <article
                key={p.idVenta}
                style={{
                  background: 'var(--bg-panel)',
                  border: `2px solid ${enProceso ? '#d97706' : 'var(--line)'}`,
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
                  <span style={{
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    padding: '3px 8px',
                    borderRadius: '999px',
                    background: enProceso ? '#fef3c7' : 'var(--green-tint)',
                    color: enProceso ? '#92400e' : 'var(--green)',
                  }}>
                    {p.estado.replace('_', ' ')}
                  </span>
                </div>

                <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--ink)', lineHeight: 1.5, background: 'var(--white)', padding: '10px', borderRadius: '4px', border: '1px solid var(--line)' }}>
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
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
