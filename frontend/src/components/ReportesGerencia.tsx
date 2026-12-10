import { useState, useEffect, useCallback } from 'react';
import {
  getVentasDiarias,
  getResumenCajas,
  getIncidentesAbiertos,
  getTopVendidos,
  getBitacora,
  resolverIncidente,
  getTokenClaims,
  type VentaDiariaDTO,
  type ResumenCajaDTO,
  type IncidenteAbiertoDTO,
  type TopVendidoDTO,
  type BitacoraDTO,
} from '../services/api';

const TIPOS_ACCION_BITACORA = [
  '',
  'venta',
  'cancelacion',
  'descuento',
  'apertura_caja',
  'cierre_caja',
  'cambio_precio',
  'pedido_listo',
  'entrega',
  'pago_confirmado',
  'pago_rechazado',
  'reembolso',
  'emision_comprobante',
  'anulacion_comprobante',
  'incidente',
  'reserva',
  'otro',
];

function hoyISO() {
  const ahora = new Date();
  const offset = ahora.getTimezoneOffset() * 60000;
  return new Date(ahora.getTime() - offset).toISOString().slice(0, 10);
}

function formatearFecha(valor: unknown): string {
  if (!valor) return '-';
  if (Array.isArray(valor)) {
    const [y, m, d, hh, mm, ss] = valor;
    const fecha = `${y}-${String(m ?? 1).padStart(2, '0')}-${String(d ?? 1).padStart(2, '0')}`;
    if (hh !== undefined) {
      return `${fecha} ${String(hh).padStart(2, '0')}:${String(mm ?? 0).padStart(2, '0')}:${String(ss ?? 0).padStart(2, '0')}`;
    }
    return fecha;
  }
  return String(valor).replace('T', ' ').slice(0, 19);
}

export default function ReportesGerencia() {
  const claims = getTokenClaims();
  const idEmpleadoToken = claims?.idEmpleado ?? claims?.id_empleado ?? 1;

  const [subTab, setSubTab] = useState<'ventas' | 'top' | 'bitacora' | 'cajas'>('ventas');
  const [desde, setDesde] = useState<string>(hoyISO());
  const [hasta, setHasta] = useState<string>(hoyISO());
  const [filtroAccion, setFiltroAccion] = useState<string>('');

  const [ventasDiarias, setVentasDiarias] = useState<VentaDiariaDTO[]>([]);
  const [topVendidos, setTopVendidos] = useState<TopVendidoDTO[]>([]);
  const [bitacora, setBitacora] = useState<BitacoraDTO[]>([]);
  const [cajas, setCajas] = useState<ResumenCajaDTO[]>([]);
  const [incidentes, setIncidentes] = useState<IncidenteAbiertoDTO[]>([]);

  // Resolución de incidente
  const [incidenteResolviendo, setIncidenteResolviendo] = useState<IncidenteAbiertoDTO | null>(null);
  const [estadoResolucion, setEstadoResolucion] = useState<'en_investigacion' | 'confirmado' | 'descartado' | 'recuperado'>('confirmado');
  const [montoRecuperadoRes, setMontoRecuperadoRes] = useState<string>('0');
  const [textoResolucion, setTextoResolucion] = useState<string>('');
  const [mensajeOk, setMensajeOk] = useState<string | null>(null);

  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const cargarReportes = useCallback(async () => {
    setError(null);
    setCargando(true);
    const errores: string[] = [];

    const [ventasData, topData, bitacoraData, cajasData, incidentesData] = await Promise.all([
      getVentasDiarias(desde || undefined, hasta || undefined).catch((e) => {
        errores.push(`Ventas diarias: ${e?.message || 'error'}`);
        return [];
      }),
      getTopVendidos(desde || undefined, hasta || undefined, 15).catch((e) => {
        errores.push(`Top vendidos: ${e?.message || 'error'}`);
        return [];
      }),
      getBitacora({
        tipoAccion: filtroAccion || undefined,
        desde: desde || undefined,
        hasta: hasta || undefined,
        limite: 120,
      }).catch((e) => {
        errores.push(`Bitácora: ${e?.message || 'error'}`);
        return [];
      }),
      getResumenCajas().catch((e) => {
        errores.push(`Cajas: ${e?.message || 'error'}`);
        return [];
      }),
      getIncidentesAbiertos().catch((e) => {
        errores.push(`Incidentes: ${e?.message || 'error'}`);
        return [];
      }),
    ]);

    setVentasDiarias(Array.isArray(ventasData) ? ventasData : []);
    setTopVendidos(Array.isArray(topData) ? topData : []);
    setBitacora(Array.isArray(bitacoraData) ? bitacoraData : []);
    setCajas(Array.isArray(cajasData) ? cajasData : []);
    setIncidentes(Array.isArray(incidentesData) ? incidentesData : []);

    if (errores.length > 0) {
      setError(errores.join(' | '));
    }
    setCargando(false);
  }, [desde, hasta, filtroAccion]);

  useEffect(() => {
    cargarReportes();
  }, [cargarReportes]);

  async function handleResolverIncidente(e: React.FormEvent) {
    e.preventDefault();
    if (!incidenteResolviendo) return;
    setError(null);
    setMensajeOk(null);

    try {
      await resolverIncidente(incidenteResolviendo.idIncidente, {
        estado: estadoResolucion,
        montoRecuperado: Number(montoRecuperadoRes || 0),
        resolucion: textoResolucion.trim() || undefined,
        idEmpleadoResuelve: Number(idEmpleadoToken),
      });
      setMensajeOk(`Incidente #${incidenteResolviendo.idIncidente} actualizado a "${estadoResolucion}".`);
      setIncidenteResolviendo(null);
      setTextoResolucion('');
      await cargarReportes();
    } catch (err: any) {
      setError(err?.message || 'No se pudo resolver el incidente');
    }
  }

  const totalVendidoRango = ventasDiarias.reduce((acc, v) => acc + Number(v.total || 0), 0);
  const totalPedidosRango = ventasDiarias.reduce((acc, v) => acc + Number(v.numVentas || 0), 0);
  const totalSalon = ventasDiarias
    .filter((v) => v.tipoVenta === 'presencial')
    .reduce((acc, v) => acc + Number(v.total || 0), 0);
  const totalDelivery = ventasDiarias
    .filter((v) => v.tipoVenta === 'delivery')
    .reduce((acc, v) => acc + Number(v.total || 0), 0);

  const maxUnidadesTop =
    topVendidos.length > 0 ? Math.max(...topVendidos.map((t) => Number(t.unidadesVendidas || 0)), 1) : 1;

  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: '18px', marginBottom: '28px' }}>
      <div
        style={{
          background: 'var(--bg-panel)',
          border: '1px solid var(--line)',
          borderRadius: '6px',
          padding: '14px 16px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div>
          <h2 style={{ fontFamily: 'var(--font-display)', margin: 0, fontSize: '1.25rem' }}>
            Control Ejecutivo & Auditoría
          </h2>
          <span style={{ fontSize: '0.8rem', color: 'var(--ink-soft)' }}>
            Vistas en tiempo real de ventas, rotación de platos, turnos y bitácora
          </span>
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap', fontSize: '0.82rem' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            Desde:
            <input
              type="date"
              value={desde}
              onChange={(e) => setDesde(e.target.value)}
              style={{ padding: '5px 8px', border: '1px solid var(--line)', borderRadius: '4px', background: 'var(--white)' }}
            />
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            Hasta:
            <input
              type="date"
              value={hasta}
              onChange={(e) => setHasta(e.target.value)}
              style={{ padding: '5px 8px', border: '1px solid var(--line)', borderRadius: '4px', background: 'var(--white)' }}
            />
          </label>
          <button
            type="button"
            onClick={() => {
              const h = hoyISO();
              setDesde(h);
              setHasta(h);
            }}
            style={{ background: 'var(--white)', border: '1px solid var(--line)', borderRadius: '4px', padding: '5px 10px', cursor: 'pointer', fontWeight: 600 }}
          >
            Hoy
          </button>
          <button
            type="button"
            onClick={() => {
              setDesde('');
              setHasta('');
            }}
            style={{ background: 'var(--white)', border: '1px solid var(--line)', borderRadius: '4px', padding: '5px 10px', cursor: 'pointer', fontWeight: 600 }}
          >
            Histórico
          </button>
        </div>
      </div>

      {/* KPIs principales */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '12px' }}>
        <div style={{ background: 'var(--white)', border: '1px solid var(--line)', borderRadius: '6px', padding: '14px' }}>
          <span style={{ fontSize: '0.76rem', color: 'var(--ink-soft)', textTransform: 'uppercase', fontWeight: 700 }}>
            Ventas Finalizadas
          </span>
          <div style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--green)', marginTop: '4px' }}>
            S/ {totalVendidoRango.toFixed(2)}
          </div>
          <span style={{ fontSize: '0.78rem', color: 'var(--ink-faint)' }}>{totalPedidosRango} pedidos cerrados</span>
        </div>

        <div style={{ background: 'var(--white)', border: '1px solid var(--line)', borderRadius: '6px', padding: '14px' }}>
          <span style={{ fontSize: '0.76rem', color: 'var(--ink-soft)', textTransform: 'uppercase', fontWeight: 700 }}>
            Salón vs. Delivery
          </span>
          <div style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--ink)', marginTop: '6px' }}>
            Salón: <span style={{ color: 'var(--gold)' }}>S/ {totalSalon.toFixed(2)}</span>
          </div>
          <div style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--ink)' }}>
            Delivery: <span style={{ color: 'var(--gold)' }}>S/ {totalDelivery.toFixed(2)}</span>
          </div>
        </div>

        <div style={{ background: 'var(--white)', border: '1px solid var(--line)', borderRadius: '6px', padding: '14px' }}>
          <span style={{ fontSize: '0.76rem', color: 'var(--ink-soft)', textTransform: 'uppercase', fontWeight: 700 }}>
            Plato Estrella
          </span>
          <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--ink)', marginTop: '4px' }}>
            {topVendidos[0] ? topVendidos[0].nombre : 'Sin ventas aún'}
          </div>
          <span style={{ fontSize: '0.78rem', color: 'var(--gold)', fontWeight: 600 }}>
            {topVendidos[0]
              ? `${topVendidos[0].unidadesVendidas} unid. · S/ ${Number(topVendidos[0].totalRecaudado).toFixed(2)}`
              : '-'}
          </span>
        </div>

        <div
          onClick={() => setSubTab('cajas')}
          style={{
            background: incidentes.length > 0 ? '#fef2f2' : 'var(--white)',
            border: `1px solid ${incidentes.length > 0 ? '#fca5a5' : 'var(--line)'}`,
            borderRadius: '6px',
            padding: '14px',
            cursor: 'pointer',
          }}
        >
          <span
            style={{
              fontSize: '0.76rem',
              color: incidentes.length > 0 ? '#991b1b' : 'var(--ink-soft)',
              textTransform: 'uppercase',
              fontWeight: 700,
            }}
          >
            Incidentes Abiertos
          </span>
          <div
            style={{
              fontSize: '1.35rem',
              fontWeight: 700,
              color: incidentes.length > 0 ? '#b91c1c' : 'var(--green)',
              marginTop: '4px',
            }}
          >
            {incidentes.length}
          </div>
          <span style={{ fontSize: '0.78rem', color: 'var(--ink-faint)' }}>
            {incidentes.length > 0 ? 'Clic para gestionar' : 'Sin novedades'}
          </span>
        </div>
      </div>

      {/* Sub-pestañas */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        {[
          { id: 'ventas', label: `Ventas por Día (${ventasDiarias.length})` },
          { id: 'top', label: `Lo Más Vendido (${topVendidos.length})` },
          { id: 'bitacora', label: `Bitácora / Logs (${bitacora.length})` },
          { id: 'cajas', label: `Turnos & Incidentes (${cajas.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id as any)}
            style={{
              background: subTab === t.id ? 'var(--green)' : 'var(--white)',
              color: subTab === t.id ? 'var(--white)' : 'var(--ink)',
              border: `1px solid ${subTab === t.id ? 'var(--green)' : 'var(--line)'}`,
              borderRadius: '4px',
              padding: '7px 14px',
              fontSize: '0.84rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && (
        <div style={{ background: '#fee2e2', border: '1px solid #ef4444', color: '#991b1b', padding: '10px 14px', borderRadius: '4px', fontSize: '0.84rem' }}>
          {error}
        </div>
      )}

      {mensajeOk && (
        <div style={{ background: 'var(--green-tint)', border: '1px solid var(--green)', color: 'var(--green-deep)', padding: '10px 14px', borderRadius: '4px', fontSize: '0.84rem' }}>
          {mensajeOk}
        </div>
      )}

      {cargando ? (
        <p style={{ color: 'var(--ink-soft)', fontSize: '0.88rem' }}>Cargando reportes...</p>
      ) : (
        <>
          {subTab === 'ventas' && (
            <div style={{ overflowX: 'auto', background: 'var(--white)', border: '1px solid var(--line)', borderRadius: '4px' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ background: 'var(--bg-panel)', textAlign: 'left', borderBottom: '1px solid var(--line)' }}>
                    <th style={{ padding: '10px 12px' }}>Fecha</th>
                    <th style={{ padding: '10px 12px' }}>Canal</th>
                    <th style={{ padding: '10px 12px' }}>Pedidos</th>
                    <th style={{ padding: '10px 12px' }}>Base Imponible</th>
                    <th style={{ padding: '10px 12px' }}>IGV</th>
                    <th style={{ padding: '10px 12px' }}>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {ventasDiarias.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ padding: '16px', textAlign: 'center', color: 'var(--ink-faint)' }}>
                        No hay ventas finalizadas en el rango seleccionado.
                      </td>
                    </tr>
                  ) : (
                    ventasDiarias.map((v, idx) => (
                      <tr key={`${formatearFecha(v.dia)}-${v.tipoVenta}-${idx}`} style={{ borderBottom: '1px solid var(--line)' }}>
                        <td style={{ padding: '9px 12px', fontWeight: 600 }}>{formatearFecha(v.dia)}</td>
                        <td style={{ padding: '9px 12px', textTransform: 'uppercase', fontSize: '0.76rem', fontWeight: 700 }}>{v.tipoVenta}</td>
                        <td style={{ padding: '9px 12px' }}>{v.numVentas}</td>
                        <td style={{ padding: '9px 12px' }}>S/ {Number(v.baseImponible).toFixed(2)}</td>
                        <td style={{ padding: '9px 12px' }}>S/ {Number(v.igv).toFixed(2)}</td>
                        <td style={{ padding: '9px 12px', fontWeight: 700, color: 'var(--gold)' }}>S/ {Number(v.total).toFixed(2)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {subTab === 'top' && (
            <div style={{ overflowX: 'auto', background: 'var(--white)', border: '1px solid var(--line)', borderRadius: '4px' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ background: 'var(--bg-panel)', textAlign: 'left', borderBottom: '1px solid var(--line)' }}>
                    <th style={{ padding: '10px 12px' }}>#</th>
                    <th style={{ padding: '10px 12px' }}>Plato / Combo</th>
                    <th style={{ padding: '10px 12px' }}>Categoría</th>
                    <th style={{ padding: '10px 12px' }}>Unidades</th>
                    <th style={{ padding: '10px 12px', width: '25%' }}>Demanda</th>
                    <th style={{ padding: '10px 12px' }}>Recaudado</th>
                  </tr>
                </thead>
                <tbody>
                  {topVendidos.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ padding: '16px', textAlign: 'center', color: 'var(--ink-faint)' }}>
                        No hay consumo registrado en el rango seleccionado.
                      </td>
                    </tr>
                  ) : (
                    topVendidos.map((item, i) => {
                      const pct = Math.round((Number(item.unidadesVendidas) / maxUnidadesTop) * 100);
                      return (
                        <tr key={`${item.tipoItem}-${item.idItem}-${i}`} style={{ borderBottom: '1px solid var(--line)' }}>
                          <td style={{ padding: '9px 12px', fontWeight: 700 }}>{i + 1}</td>
                          <td style={{ padding: '9px 12px', fontWeight: 600 }}>{item.nombre}</td>
                          <td style={{ padding: '9px 12px', color: 'var(--ink-soft)' }}>{item.categoria}</td>
                          <td style={{ padding: '9px 12px', fontWeight: 700 }}>{item.unidadesVendidas}</td>
                          <td style={{ padding: '9px 12px' }}>
                            <div style={{ background: 'var(--bg-panel)', borderRadius: '999px', height: '8px', overflow: 'hidden' }}>
                              <div style={{ width: `${pct}%`, background: 'var(--green)', height: '100%' }} />
                            </div>
                          </td>
                          <td style={{ padding: '9px 12px', fontWeight: 700, color: 'var(--gold)' }}>
                            S/ {Number(item.totalRecaudado).toFixed(2)}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}

          {subTab === 'bitacora' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>Filtrar por acción:</label>
                <select
                  value={filtroAccion}
                  onChange={(e) => setFiltroAccion(e.target.value)}
                  style={{ padding: '6px 10px', border: '1px solid var(--line)', borderRadius: '4px', background: 'var(--white)', fontSize: '0.84rem' }}
                >
                  <option value="">Todas las acciones</option>
                  {TIPOS_ACCION_BITACORA.filter(Boolean).map((acc) => (
                    <option key={acc} value={acc}>
                      {acc}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ overflowX: 'auto', background: 'var(--white)', border: '1px solid var(--line)', borderRadius: '4px' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                  <thead>
                    <tr style={{ background: 'var(--bg-panel)', textAlign: 'left', borderBottom: '1px solid var(--line)' }}>
                      <th style={{ padding: '9px 12px' }}>Fecha / Hora</th>
                      <th style={{ padding: '9px 12px' }}>Empleado</th>
                      <th style={{ padding: '9px 12px' }}>Acción</th>
                      <th style={{ padding: '9px 12px' }}>Venta</th>
                      <th style={{ padding: '9px 12px' }}>Descripción</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bitacora.length === 0 ? (
                      <tr>
                        <td colSpan={5} style={{ padding: '16px', textAlign: 'center', color: 'var(--ink-faint)' }}>
                          No hay registros en la bitácora con estos filtros.
                        </td>
                      </tr>
                    ) : (
                      bitacora.map((b) => (
                        <tr key={b.idBitacora} style={{ borderBottom: '1px solid var(--line)' }}>
                          <td style={{ padding: '8px 12px', whiteSpace: 'nowrap', color: 'var(--ink-soft)' }}>
                            {formatearFecha(b.fecha)}
                          </td>
                          <td style={{ padding: '8px 12px', fontWeight: 600 }}>{b.empleado}</td>
                          <td style={{ padding: '8px 12px' }}>
                            <span style={{ background: 'var(--bg-panel)', border: '1px solid var(--line)', padding: '2px 7px', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 700 }}>
                              {b.tipoAccion}
                            </span>
                          </td>
                          <td style={{ padding: '8px 12px' }}>{b.idVenta ? `#${b.idVenta}` : '-'}</td>
                          <td style={{ padding: '8px 12px' }}>{b.descripcion}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {subTab === 'cajas' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {incidentes.length > 0 && (
                <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: '6px', padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <strong style={{ color: '#991b1b', fontSize: '0.94rem' }}>
                    Incidentes abiertos ({incidentes.length}):
                  </strong>

                  {incidentes.map((inc) => (
                    <div
                      key={inc.idIncidente}
                      style={{
                        background: '#fff',
                        border: '1px solid #fecaca',
                        borderRadius: '4px',
                        padding: '10px 12px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '10px',
                        fontSize: '0.84rem',
                      }}
                    >
                      <div>
                        <strong style={{ color: '#991b1b' }}>
                          #{inc.idIncidente} [{inc.tipo}]
                        </strong>{' '}
                        · Estado: <span style={{ textTransform: 'uppercase', fontWeight: 700 }}>{inc.estado}</span>
                        <div style={{ color: 'var(--ink)', marginTop: '2px' }}>{inc.descripcion}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--ink-soft)', marginTop: '2px' }}>
                          Reportado por: <strong>{inc.reportadoPor}</strong>
                          {inc.montoPerdida != null ? ` · Pérdida: S/ ${Number(inc.montoPerdida).toFixed(2)}` : ''}
                          {inc.idVenta ? ` · Venta #${inc.idVenta}` : ''}
                          {inc.idCaja ? ` · Caja #${inc.idCaja}` : ''}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setIncidenteResolviendo(inc);
                          setEstadoResolucion('confirmado');
                          setMontoRecuperadoRes('0');
                          setTextoResolucion('');
                        }}
                        style={{
                          background: '#b91c1c',
                          color: '#fff',
                          border: 'none',
                          borderRadius: '4px',
                          padding: '6px 12px',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        Gestionar / Resolver
                      </button>
                    </div>
                  ))}

                  {incidenteResolviendo && (
                    <form
                      onSubmit={handleResolverIncidente}
                      style={{
                        background: 'var(--bg-panel)',
                        border: '1px solid var(--line)',
                        borderRadius: '4px',
                        padding: '12px',
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                        gap: '10px',
                        alignItems: 'end',
                      }}
                    >
                      <div>
                        <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 600, marginBottom: '4px' }}>
                          Dictamen (#{incidenteResolviendo.idIncidente})
                        </label>
                        <select
                          value={estadoResolucion}
                          onChange={(e) => setEstadoResolucion(e.target.value as any)}
                          style={{ width: '100%', padding: '7px', border: '1px solid var(--line)', borderRadius: '4px', background: 'var(--white)' }}
                        >
                          <option value="en_investigacion">En investigación</option>
                          <option value="confirmado">Confirmado (pérdida asumida)</option>
                          <option value="recuperado">Recuperado</option>
                          <option value="descartado">Descartado</option>
                        </select>
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 600, marginBottom: '4px' }}>
                          Monto Recuperado (S/)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          max={Number(incidenteResolviendo.montoPerdida ?? 0)}
                          value={montoRecuperadoRes}
                          onChange={(e) => setMontoRecuperadoRes(e.target.value)}
                          style={{ width: '100%', padding: '7px', border: '1px solid var(--line)', borderRadius: '4px', background: 'var(--white)', boxSizing: 'border-box' }}
                        />
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 600, marginBottom: '4px' }}>
                          Nota de resolución
                        </label>
                        <input
                          type="text"
                          maxLength={255}
                          placeholder="Detalle del cierre..."
                          value={textoResolucion}
                          onChange={(e) => setTextoResolucion(e.target.value)}
                          style={{ width: '100%', padding: '7px', border: '1px solid var(--line)', borderRadius: '4px', background: 'var(--white)', boxSizing: 'border-box' }}
                        />
                      </div>

                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button
                          type="submit"
                          style={{ background: 'var(--green)', color: '#fff', border: 'none', borderRadius: '4px', padding: '8px 12px', fontWeight: 600, fontSize: '0.8rem', cursor: 'pointer' }}
                        >
                          Guardar
                        </button>
                        <button
                          type="button"
                          onClick={() => setIncidenteResolviendo(null)}
                          style={{ background: 'var(--white)', border: '1px solid var(--line)', borderRadius: '4px', padding: '8px 10px', fontSize: '0.8rem', cursor: 'pointer' }}
                        >
                          Cancelar
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}

              <div style={{ overflowX: 'auto', background: 'var(--white)', border: '1px solid var(--line)', borderRadius: '4px' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                  <thead>
                    <tr style={{ background: 'var(--bg-panel)', textAlign: 'left', borderBottom: '1px solid var(--line)' }}>
                      <th style={{ padding: '9px 12px' }}>Turno</th>
                      <th style={{ padding: '9px 12px' }}>Cajero</th>
                      <th style={{ padding: '9px 12px' }}>Estado</th>
                      <th style={{ padding: '9px 12px' }}>Inicial</th>
                      <th style={{ padding: '9px 12px' }}>Efectivo Cobrado</th>
                      <th style={{ padding: '9px 12px' }}>Esperado</th>
                      <th style={{ padding: '9px 12px' }}>Cierre</th>
                      <th style={{ padding: '9px 12px' }}>Diferencia</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cajas.map((c) => (
                      <tr key={c.idCaja} style={{ borderBottom: '1px solid var(--line)' }}>
                        <td style={{ padding: '8px 12px', fontWeight: 700 }}>#{c.idCaja}</td>
                        <td style={{ padding: '8px 12px' }}>{c.cajero}</td>
                        <td style={{ padding: '8px 12px', textTransform: 'uppercase', fontSize: '0.75rem', fontWeight: 700 }}>{c.estado}</td>
                        <td style={{ padding: '8px 12px' }}>S/ {Number(c.montoInicial).toFixed(2)}</td>
                        <td style={{ padding: '8px 12px' }}>S/ {Number(c.efectivoCobrado).toFixed(2)}</td>
                        <td style={{ padding: '8px 12px' }}>{c.montoEsperado != null ? `S/ ${Number(c.montoEsperado).toFixed(2)}` : '-'}</td>
                        <td style={{ padding: '8px 12px' }}>{c.montoFinal != null ? `S/ ${Number(c.montoFinal).toFixed(2)}` : '-'}</td>
                        <td style={{ padding: '8px 12px', fontWeight: 700, color: Number(c.diferencia || 0) < 0 ? '#b91c1c' : 'var(--green)' }}>
                          {c.diferencia != null ? `S/ ${Number(c.diferencia).toFixed(2)}` : '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}