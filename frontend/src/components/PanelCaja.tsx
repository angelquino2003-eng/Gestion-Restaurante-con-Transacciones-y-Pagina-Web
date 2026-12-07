import { useState, useEffect, useCallback } from 'react';
import {
  getVentas,
  getResumenCajas,
  cambiarEstadoVenta,
  type VentaResponseDTO,
  type ResumenCajaDTO,
} from '../services/api';

const ESTADOS_TERMINALES = new Set(['finalizada', 'cancelado', 'perdida']);

export default function PanelCaja() {
  const [ventas, setVentas] = useState<VentaResponseDTO[]>([]);
  const [cajas, setCajas] = useState<ResumenCajaDTO[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);

  const cargarDatos = useCallback(async () => {
    setError(null);
    try {
      const [ventasData, cajasData] = await Promise.all([
        getVentas(),
        getResumenCajas().catch(() => []),
      ]);
      setVentas(ventasData);
      setCajas(cajasData);
    } catch (err: any) {
      setError(err?.message || 'Error al cargar datos de caja');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  async function finalizarVenta(idVenta: number) {
    setError(null);
    try {
      await cambiarEstadoVenta(idVenta, 'finalizada');
      await cargarDatos();
    } catch (err: any) {
      setError(err?.message || 'No se pudo finalizar la venta');
    }
  }

  async function cancelarVenta(idVenta: number) {
    const motivo = window.prompt('Motivo de cancelación:');
    if (!motivo || !motivo.trim()) return;

    setError(null);
    try {
      await cambiarEstadoVenta(idVenta, 'cancelado', motivo.trim());
      await cargarDatos();
    } catch (err: any) {
      setError(err?.message || 'No se pudo cancelar la venta');
    }
  }

  if (cargando) {
    return <p style={{ color: 'var(--ink-soft)' }}>Cargando módulo de caja...</p>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 style={{ fontFamily: 'var(--font-display)', margin: 0, fontSize: '1.6rem' }}>Caja & Ventas</h1>
        <button
          type="button"
          onClick={cargarDatos}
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

      {cajas.length > 0 && (
        <section>
          <h2 style={{ fontFamily: 'var(--font-display)', margin: '0 0 12px', fontSize: '1.2rem' }}>Resumen de Cajas</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '12px' }}>
            {cajas.map((c) => (
              <div key={c.idCaja} style={{ background: 'var(--bg-panel)', border: '1px solid var(--line)', borderRadius: '4px', padding: '14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <strong>Caja #{c.idCaja}</strong>
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: c.estado === 'abierta' ? 'var(--green)' : 'var(--ink-faint)' }}>
                    {c.estado}
                  </span>
                </div>
                <p style={{ margin: '2px 0', fontSize: '0.82rem', color: 'var(--ink-soft)' }}>Cajero: {c.cajero}</p>
                <p style={{ margin: '2px 0', fontSize: '0.82rem' }}>Inicial: S/ {Number(c.montoInicial).toFixed(2)}</p>
                <p style={{ margin: '2px 0', fontSize: '0.82rem', fontWeight: 600, color: 'var(--gold)' }}>
                  Efectivo cobrado: S/ {Number(c.efectivoCobrado).toFixed(2)}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 style={{ fontFamily: 'var(--font-display)', margin: '0 0 12px', fontSize: '1.2rem' }}>Ventas registradas</h2>
        <div style={{ overflowX: 'auto', background: 'var(--white)', border: '1px solid var(--line)', borderRadius: '4px' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
            <thead>
              <tr style={{ background: 'var(--bg-panel)', textAlign: 'left', borderBottom: '1px solid var(--line)' }}>
                <th style={{ padding: '10px 12px' }}>#</th>
                <th style={{ padding: '10px 12px' }}>Canal / Mesa</th>
                <th style={{ padding: '10px 12px' }}>Estado</th>
                <th style={{ padding: '10px 12px' }}>Base</th>
                <th style={{ padding: '10px 12px' }}>IGV</th>
                <th style={{ padding: '10px 12px' }}>Total</th>
                <th style={{ padding: '10px 12px' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {ventas.map((v) => {
                const terminal = ESTADOS_TERMINALES.has(v.estado);
                return (
                  <tr key={v.idVenta} style={{ borderBottom: '1px solid var(--line)' }}>
                    <td style={{ padding: '10px 12px', fontWeight: 600 }}>#{v.idVenta}</td>
                    <td style={{ padding: '10px 12px' }}>{v.idMesa ? `Salón (Mesa ${v.idMesa})` : v.tipoVenta}</td>
                    <td style={{ padding: '10px 12px', textTransform: 'uppercase', fontSize: '0.76rem', fontWeight: 700 }}>{v.estado}</td>
                    <td style={{ padding: '10px 12px' }}>S/ {Number(v.baseImponible).toFixed(2)}</td>
                    <td style={{ padding: '10px 12px' }}>S/ {Number(v.igv).toFixed(2)}</td>
                    <td style={{ padding: '10px 12px', fontWeight: 700, color: 'var(--gold)' }}>S/ {Number(v.total).toFixed(2)}</td>
                    <td style={{ padding: '10px 12px', display: 'flex', gap: '6px' }}>
                      {!terminal && (
                        <>
                          <button
                            type="button"
                            onClick={() => finalizarVenta(v.idVenta)}
                            style={{ background: 'var(--green)', color: 'var(--white)', border: 'none', borderRadius: '3px', padding: '5px 10px', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 600 }}
                          >
                            Finalizar
                          </button>
                          <button
                            type="button"
                            onClick={() => cancelarVenta(v.idVenta)}
                            style={{ background: 'transparent', color: '#b91c1c', border: '1px solid #fca5a5', borderRadius: '3px', padding: '5px 10px', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 600 }}
                          >
                            Anular
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
