import { useState, useEffect, useCallback } from 'react';
import ModalIncidente from './ModalIncidente';
import {
  getVentas,
  getCajas,
  getMetodosPago,
  getPagos,
  getProductos,
  getCombos,
  getResumenPagosVenta,
  getComprobantePorVenta,
  abrirCaja,
  cerrarCaja,
  registrarPago,
  confirmarPago,
  rechazarPago,
  emitirComprobante,
  cambiarEstadoVenta,
  getTokenClaims,
  tieneAlgunRol,
  type VentaResponseDTO,
  type CajaDTO,
  type MetodoPagoDTO,
  type PagoDTO,
  type ProductoDTO,
  type ComboDTO,
  type ResumenPagosVentaDTO,
  type ComprobanteDTO,
  type TipoIncidente,
} from '../services/api';

const ESTADOS_TERMINALES = new Set(['finalizada', 'cancelado', 'perdida']);

// Datos del establecimiento para el encabezado del ticket térmico
const EMPRESA_TICKET = {
  nombre: 'SABOR CRIOLLO RESTAURANTE',
  ruc: '20601234567',
  direccion: 'Av. Principal 123 - Lima',
  telefono: 'Tel: (01) 456-7890',
};

function formatearFechaTicket(valor: unknown): string {
  if (!valor) {
    const ahora = new Date();
    return `${ahora.toLocaleDateString('es-PE')} - ${ahora.toLocaleTimeString('es-PE')}`;
  }
  if (Array.isArray(valor)) {
    const [y, m, d, hh = 0, mm = 0, ss = 0] = valor;
    const fecha = `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
    const hora = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
    return `${fecha} - ${hora}`;
  }
  const parsed = new Date(String(valor));
  if (!Number.isNaN(parsed.getTime())) {
    return `${parsed.toLocaleDateString('es-PE')} - ${parsed.toLocaleTimeString('es-PE')}`;
  }
  return String(valor).replace('T', ' ').slice(0, 19);
}

export default function PanelCaja() {
  const claims = getTokenClaims();
  const idEmpleadoToken = Number(claims?.idEmpleado ?? claims?.id_empleado ?? 1);
  const esAdminOGerente = tieneAlgunRol('ADMIN', 'GERENTE');

  const [ventas, setVentas] = useState<VentaResponseDTO[]>([]);
  const [cajas, setCajas] = useState<CajaDTO[]>([]);
  const [metodosPago, setMetodosPago] = useState<MetodoPagoDTO[]>([]);
  const [pagosPendientes, setPagosPendientes] = useState<PagoDTO[]>([]);
  const [productos, setProductos] = useState<ProductoDTO[]>([]);
  const [combos, setCombos] = useState<ComboDTO[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);
  const [actualizando, setActualizando] = useState(false);

  // Abrir / Cerrar caja
  const [montoInicial, setMontoInicial] = useState('100.00');
  const [montoFinalCierre, setMontoFinalCierre] = useState('');
  const [obsCaja, setObsCaja] = useState('');
  const [mostrandoCierre, setMostrandoCierre] = useState(false);

  // Panel de Cobro
  const [ventaCobro, setVentaCobro] = useState<VentaResponseDTO | null>(null);
  const [resumenPagos, setResumenPagos] = useState<ResumenPagosVentaDTO | null>(null);
  const [idMetodo, setIdMetodo] = useState<number>(0);
  const [montoPago, setMontoPago] = useState('');
  const [montoRecibido, setMontoRecibido] = useState('');
  const [codigoOperacion, setCodigoOperacion] = useState('');

  // Panel de Comprobante / Ticket térmico
  const [ventaComprobante, setVentaComprobante] = useState<VentaResponseDTO | null>(null);
  const [resumenPagosComprobante, setResumenPagosComprobante] = useState<ResumenPagosVentaDTO | null>(null);
  const [comprobanteExistente, setComprobanteExistente] = useState<ComprobanteDTO | null>(null);
  const [tipoComprobante, setTipoComprobante] = useState<'boleta' | 'factura'>('boleta');
  const [receptorDoc, setReceptorDoc] = useState('');
  const [receptorNombre, setReceptorNombre] = useState('');

  // Modal de Incidentes
  const [modalIncidenteAbierto, setModalIncidenteAbierto] = useState(false);
  const [tipoIncidenteInicial, setTipoIncidenteInicial] = useState<TipoIncidente>('faltante_caja');
  const [ventaIncidenteId, setVentaIncidenteId] = useState<number | null>(null);

  const cajaAbierta = cajas.find((c) => c.estado === 'abierta') ?? null;

  const cargarDatos = useCallback(async () => {
    setError(null);
    try {
      const [ventasData, cajasData, metodosData, pendientesData, prodData, combosData] = await Promise.all([
        getVentas(),
        getCajas().catch(() => []),
        getMetodosPago().catch(() => []),
        getPagos({ estado: 'pendiente' }).catch(() => []),
        getProductos().catch(() => []),
        getCombos().catch(() => []),
      ]);
      setVentas(ventasData);
      setCajas(cajasData);
      setMetodosPago(metodosData);
      setPagosPendientes(pendientesData);
      setProductos(prodData);
      setCombos(combosData);
      if (metodosData.length > 0 && idMetodo === 0) {
        setIdMetodo(metodosData[0].idMetodo);
      }
    } catch (err: any) {
      setError(err?.message || 'Error al cargar datos de caja');
    } finally {
      setCargando(false);
    }
  }, [idMetodo]);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  function abrirModalIncidenteCaja(tipo: TipoIncidente = 'faltante_caja', idVenta: number | null = null) {
    setTipoIncidenteInicial(tipo);
    setVentaIncidenteId(idVenta);
    setModalIncidenteAbierto(true);
  }

  function nombreItemDetalle(det: { idProducto?: number | null; idCombo?: number | null }): string {
    if (det.idProducto) {
      return productos.find((p) => p.idProducto === det.idProducto)?.nombre ?? `Producto #${det.idProducto}`;
    }
    if (det.idCombo) {
      const combo = combos.find((c) => c.idCombo === det.idCombo);
      return combo ? `[Combo] ${combo.nombre}` : `Combo #${det.idCombo}`;
    }
    return 'Consumo';
  }

  async function handleRefrescar() {
    setActualizando(true);
    setMensaje(null);
    await cargarDatos();
    setActualizando(false);
    setMensaje('Datos actualizados.');
  }

  async function handleAbrirCaja(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMensaje(null);
    try {
      const nueva = await abrirCaja({
        idEmpleado: idEmpleadoToken,
        montoInicial: Number(montoInicial),
        observaciones: obsCaja || undefined,
      });
      setObsCaja('');
      setMensaje(`Turno #${nueva.idCaja} abierto con S/ ${Number(nueva.montoInicial).toFixed(2)}.`);
      await cargarDatos();
    } catch (err: any) {
      setError(err?.message || 'No se pudo abrir la caja');
    }
  }

  async function handleCerrarCaja(e: React.FormEvent) {
    e.preventDefault();
    if (!cajaAbierta) return;
    setError(null);
    setMensaje(null);
    try {
      const cerrada = await cerrarCaja(cajaAbierta.idCaja, {
        montoFinal: Number(montoFinalCierre),
        observaciones: obsCaja || undefined,
      });
      setMostrandoCierre(false);
      setMontoFinalCierre('');
      setObsCaja('');
      setMensaje(
        `Turno #${cerrada.idCaja} cerrado. Esperado: S/ ${Number(cerrada.montoEsperado ?? 0).toFixed(2)} | Declarado: S/ ${Number(cerrada.montoFinal ?? 0).toFixed(2)} | Diferencia: S/ ${Number(cerrada.diferencia ?? 0).toFixed(2)}`
      );
      await cargarDatos();
    } catch (err: any) {
      setError(err?.message || 'No se pudo cerrar la caja');
    }
  }

  async function abrirPanelCobro(venta: VentaResponseDTO) {
    setError(null);
    setMensaje(null);
    setVentaComprobante(null);
    setVentaCobro(venta);
    setCodigoOperacion('');
    try {
      const resumen = await getResumenPagosVenta(venta.idVenta);
      setResumenPagos(resumen);
      const saldo = Number(resumen.saldoPendiente).toFixed(2);
      setMontoPago(saldo);
      setMontoRecibido(saldo);
    } catch (err: any) {
      setError(err?.message || 'No se pudo consultar el saldo de la venta');
    }
  }

  async function handleRegistrarPago(e: React.FormEvent) {
    e.preventDefault();
    if (!ventaCobro) return;
    setError(null);
    setMensaje(null);

    const metodoObj = metodosPago.find((m) => m.idMetodo === idMetodo);
    const esEfectivo = Boolean(metodoObj?.esEfectivo);
    if (esEfectivo && !cajaAbierta) {
      setError('Debes abrir un turno de caja antes de cobrar en efectivo.');
      return;
    }

    try {
      const pago = await registrarPago({
        idVenta: ventaCobro.idVenta,
        idMetodo: Number(idMetodo),
        idCaja: esEfectivo ? cajaAbierta?.idCaja : undefined,
        idEmpleado: idEmpleadoToken,
        monto: Number(montoPago),
        montoRecibido: esEfectivo && montoRecibido ? Number(montoRecibido) : undefined,
        codigoOperacion: !esEfectivo && codigoOperacion.trim() ? codigoOperacion.trim() : undefined,
      });

      const vueltoTxt = Number(pago.vuelto) > 0 ? ` — Vuelto: S/ ${Number(pago.vuelto).toFixed(2)}` : '';
      const resumenActualizado = await getResumenPagosVenta(ventaCobro.idVenta);

      if (resumenActualizado.pagadoCompleto && resumenActualizado.estadoVenta !== 'finalizada') {
        try {
          await cambiarEstadoVenta(ventaCobro.idVenta, 'finalizada');
          setMensaje(`Pago de S/ ${Number(pago.monto).toFixed(2)} registrado${vueltoTxt}. Venta #${ventaCobro.idVenta} FINALIZADA.`);
        } catch (errEstado: any) {
          setMensaje(
            `Pago completo registrado${vueltoTxt}, pero la venta #${ventaCobro.idVenta} sigue en "${resumenActualizado.estadoVenta}" (${errEstado?.message || 'falta marcar como entregado'}).`
          );
        }
      } else {
        setMensaje(`Pago de S/ ${Number(pago.monto).toFixed(2)} registrado para Venta #${ventaCobro.idVenta}${vueltoTxt}.`);
      }

      setVentaCobro(null);
      await cargarDatos();
    } catch (err: any) {
      setError(err?.message || 'Error al registrar el pago');
    }
  }

  async function handleConfirmarPagoPendiente(idPago: number, idVenta: number) {
    setError(null);
    setMensaje(null);
    try {
      await confirmarPago(idPago, { idCaja: cajaAbierta?.idCaja, idEmpleado: idEmpleadoToken });
      const resumenActualizado = await getResumenPagosVenta(idVenta);

      if (resumenActualizado.pagadoCompleto && resumenActualizado.estadoVenta !== 'finalizada') {
        try {
          await cambiarEstadoVenta(idVenta, 'finalizada');
          setMensaje(`Pago #${idPago} confirmado y Venta #${idVenta} FINALIZADA.`);
        } catch (errEstado: any) {
          setMensaje(
            `Pago #${idPago} confirmado, pero la venta #${idVenta} sigue en "${resumenActualizado.estadoVenta}" (${errEstado?.message || 'falta marcar como entregado'}).`
          );
        }
      } else {
        setMensaje(`Pago #${idPago} confirmado.`);
      }

      await cargarDatos();
    } catch (err: any) {
      setError(err?.message || 'No se pudo confirmar el pago');
    }
  }

  async function handleRechazarPagoPendiente(idPago: number) {
    const motivo = window.prompt('Motivo de rechazo del pago:');
    if (!motivo || !motivo.trim()) return;
    setError(null);
    try {
      await rechazarPago(idPago, motivo.trim(), idEmpleadoToken);
      setMensaje(`Pago #${idPago} rechazado.`);
      await cargarDatos();
    } catch (err: any) {
      setError(err?.message || 'No se pudo rechazar el pago');
    }
  }

  async function abrirPanelComprobante(venta: VentaResponseDTO) {
    setError(null);
    setMensaje(null);
    setVentaCobro(null);
    setVentaComprobante(venta);
    setComprobanteExistente(null);
    setResumenPagosComprobante(null);
    setTipoComprobante('boleta');
    setReceptorDoc('');
    setReceptorNombre('');

    const [compRes, pagosRes] = await Promise.all([
      getComprobantePorVenta(venta.idVenta).catch(() => null),
      getResumenPagosVenta(venta.idVenta).catch(() => null),
    ]);
    if (compRes) setComprobanteExistente(compRes);
    if (pagosRes) setResumenPagosComprobante(pagosRes);
  }

  async function handleEmitirComprobante(e: React.FormEvent) {
    e.preventDefault();
    if (!ventaComprobante) return;
    setError(null);
    setMensaje(null);

    try {
      const comp = await emitirComprobante({
        idVenta: ventaComprobante.idVenta,
        tipoComprobante,
        idEmpleado: idEmpleadoToken,
        receptorDocumento: receptorDoc.trim() || undefined,
        receptorNombre: receptorNombre.trim() || undefined,
      });
      setComprobanteExistente(comp);
      setMensaje(`Comprobante ${comp.numeroFormateado} emitido correctamente.`);
      window.setTimeout(() => window.print(), 250);
    } catch (err: any) {
      setError(err?.message || 'No se pudo emitir el comprobante');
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

  async function finalizarVentaManual(idVenta: number) {
    setError(null);
    setMensaje(null);
    try {
      await cambiarEstadoVenta(idVenta, 'finalizada');
      setMensaje(`Venta #${idVenta} marcada como FINALIZADA.`);
      await cargarDatos();
    } catch (err: any) {
      setError(err?.message || 'No se pudo finalizar la venta (verifica que esté pagada y entregada)');
    }
  }

  const metodoActual = metodosPago.find((m) => m.idMetodo === idMetodo);
  const vueltoCalculado =
    metodoActual?.esEfectivo && Number(montoRecibido) > Number(montoPago)
      ? Number(montoRecibido) - Number(montoPago)
      : 0;

  const pagosConfirmadosTicket =
    resumenPagosComprobante?.pagos?.filter((p) => p.estado === 'confirmado') ?? [];
  const metodosTextoTicket =
    pagosConfirmadosTicket.length > 0
      ? [...new Set(pagosConfirmadosTicket.map((p) => p.nombreMetodo.toUpperCase()))].join(' / ')
      : 'POR COBRAR';
  const vueltoTotalTicket = pagosConfirmadosTicket.reduce((acc, p) => acc + Number(p.vuelto || 0), 0);

  if (cargando) {
    return <p style={{ color: 'var(--ink-soft)' }}>Cargando módulo de caja...</p>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Estilos de impresión térmica (80mm): oculta todo el panel y deja solo #boleta-imprimible */}
      <style>{`
        @media print {
          @page {
            size: 80mm auto;
            margin: 4mm;
          }
          body * {
            visibility: hidden !important;
          }
          #boleta-imprimible,
          #boleta-imprimible * {
            visibility: visible !important;
          }
          #boleta-imprimible {
            position: fixed !important;
            left: 0 !important;
            top: 0 !important;
            width: 72mm !important;
            max-width: 72mm !important;
            margin: 0 !important;
            padding: 4px !important;
            box-shadow: none !important;
            border: none !important;
            background: #ffffff !important;
            color: #000000 !important;
          }
          .no-imprimir {
            display: none !important;
          }
        }
      `}</style>

      <div className="no-imprimir" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <h1 style={{ fontFamily: 'var(--font-display)', margin: 0, fontSize: '1.6rem' }}>Caja, Cobros & Comprobantes</h1>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => abrirModalIncidenteCaja('faltante_caja', null)}
            style={{
              background: '#fef2f2',
              color: '#991b1b',
              border: '1px solid #fca5a5',
              padding: '6px 12px',
              borderRadius: '4px',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '0.84rem',
            }}
          >
            Reportar Incidente
          </button>

          <button
            type="button"
            disabled={actualizando}
            onClick={handleRefrescar}
            style={{
              background: 'var(--white)',
              border: '1px solid var(--line)',
              padding: '6px 14px',
              borderRadius: '4px',
              cursor: actualizando ? 'wait' : 'pointer',
              fontWeight: 600,
              fontSize: '0.85rem',
              opacity: actualizando ? 0.65 : 1,
            }}
          >
            {actualizando ? 'Actualizando...' : 'Actualizar'}
          </button>
        </div>
      </div>

      {error && (
        <div className="no-imprimir" style={{ background: '#fee2e2', border: '1px solid #ef4444', color: '#991b1b', padding: '10px 14px', borderRadius: '4px', fontSize: '0.88rem' }}>
          {error}
        </div>
      )}

      {mensaje && (
        <div className="no-imprimir" style={{ background: 'var(--green-tint)', border: '1px solid var(--green)', color: 'var(--green-deep)', padding: '10px 14px', borderRadius: '4px', fontSize: '0.88rem' }}>
          {mensaje}
        </div>
      )}

      {/* Control de Turno de Caja */}
      <section className="no-imprimir" style={{ background: 'var(--bg-panel)', border: '1px solid var(--line)', borderRadius: '6px', padding: '18px' }}>
        {cajaAbierta ? (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
            <div>
              <strong style={{ fontSize: '1.05rem', color: 'var(--green)' }}>
                Turno #{cajaAbierta.idCaja} Abierto
              </strong>
              <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: 'var(--ink-soft)' }}>
                Inicial: <strong>S/ {Number(cajaAbierta.montoInicial).toFixed(2)}</strong> · Efectivo cobrado:{' '}
                <strong style={{ color: 'var(--gold)' }}>S/ {Number(cajaAbierta.efectivoCobrado).toFixed(2)}</strong> ·
                Esperado en gaveta:{' '}
                <strong>S/ {(Number(cajaAbierta.montoInicial) + Number(cajaAbierta.efectivoCobrado)).toFixed(2)}</strong>
              </p>
            </div>

            {!mostrandoCierre ? (
              <button
                type="button"
                onClick={() => {
                  setMostrandoCierre(true);
                  setMontoFinalCierre((Number(cajaAbierta.montoInicial) + Number(cajaAbierta.efectivoCobrado)).toFixed(2));
                }}
                style={{ background: '#b91c1c', color: '#fff', border: 'none', borderRadius: '4px', padding: '8px 14px', fontWeight: 600, fontSize: '0.84rem', cursor: 'pointer' }}
              >
                Cerrar Turno
              </button>
            ) : (
              <form onSubmit={handleCerrarCaja} style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="Efectivo contado"
                  value={montoFinalCierre}
                  onChange={(e) => setMontoFinalCierre(e.target.value)}
                  style={{ width: '130px', padding: '7px 10px', border: '1px solid var(--line)', borderRadius: '4px', background: 'var(--white)' }}
                />
                <input
                  type="text"
                  placeholder="Observaciones (opcional)"
                  value={obsCaja}
                  onChange={(e) => setObsCaja(e.target.value)}
                  style={{ width: '180px', padding: '7px 10px', border: '1px solid var(--line)', borderRadius: '4px', background: 'var(--white)' }}
                />
                <button type="submit" style={{ background: '#b91c1c', color: '#fff', border: 'none', borderRadius: '4px', padding: '8px 12px', fontWeight: 600, fontSize: '0.82rem', cursor: 'pointer' }}>
                  Confirmar Cierre
                </button>
                <button type="button" onClick={() => setMostrandoCierre(false)} style={{ background: 'var(--white)', border: '1px solid var(--line)', borderRadius: '4px', padding: '8px 10px', fontSize: '0.82rem', cursor: 'pointer' }}>
                  Cancelar
                </button>
              </form>
            )}
          </div>
        ) : (
          <form onSubmit={handleAbrirCaja} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <strong style={{ color: '#9a3412' }}>No hay un turno de caja abierto actualmente</strong>
              <p style={{ margin: '2px 0 0', fontSize: '0.82rem', color: 'var(--ink-soft)' }}>
                Abre un turno de caja para habilitar pedidos en salón y cobros en efectivo.
              </p>
            </div>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={montoInicial}
                onChange={(e) => setMontoInicial(e.target.value)}
                placeholder="Monto inicial S/"
                style={{ width: '130px', padding: '7px 10px', border: '1px solid var(--line)', borderRadius: '4px', background: 'var(--white)' }}
              />
              <button type="submit" style={{ background: 'var(--green)', color: '#fff', border: 'none', borderRadius: '4px', padding: '8px 14px', fontWeight: 600, fontSize: '0.84rem', cursor: 'pointer' }}>
                Abrir Turno
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Pagos Digitales Pendientes de Revisión */}
      {pagosPendientes.length > 0 && (
        <section className="no-imprimir" style={{ background: '#fef3c7', border: '1px solid #f59e0b', borderRadius: '6px', padding: '14px 18px' }}>
          <strong style={{ color: '#92400e', fontSize: '0.92rem' }}>
            Pagos web pendientes de verificación ({pagosPendientes.length}):
          </strong>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '10px' }}>
            {pagosPendientes.map((p) => (
              <div key={p.idPago} style={{ background: '#fff', border: '1px solid #fcd34d', borderRadius: '4px', padding: '8px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', fontSize: '0.84rem' }}>
                <span>
                  <strong>Venta #{p.idVenta}</strong> · {p.nombreMetodo} · <strong>S/ {Number(p.monto).toFixed(2)}</strong> · Op: <code>{p.codigoOperacion || '-'}</code>
                </span>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button type="button" onClick={() => handleConfirmarPagoPendiente(p.idPago, p.idVenta)} style={{ background: 'var(--green)', color: '#fff', border: 'none', borderRadius: '3px', padding: '5px 10px', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer' }}>
                    Confirmar
                  </button>
                  <button type="button" onClick={() => handleRechazarPagoPendiente(p.idPago)} style={{ background: 'transparent', color: '#b91c1c', border: '1px solid #fca5a5', borderRadius: '3px', padding: '5px 10px', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer' }}>
                    Rechazar
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Panel de Cobro activo */}
      {ventaCobro && resumenPagos && (
        <section className="no-imprimir" style={{ background: 'var(--bg-panel)', border: '2px solid var(--green)', borderRadius: '6px', padding: '18px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <h2 style={{ fontFamily: 'var(--font-display)', margin: 0, fontSize: '1.2rem' }}>
              Cobrar Venta #{ventaCobro.idVenta} {ventaCobro.idMesa ? `(Mesa ${ventaCobro.idMesa})` : '(Delivery)'}
            </h2>
            <button type="button" onClick={() => setVentaCobro(null)} style={{ background: 'transparent', border: '1px solid var(--line)', borderRadius: '4px', padding: '4px 10px', cursor: 'pointer' }}>
              Cerrar
            </button>
          </div>

          <p style={{ margin: '0 0 12px', fontSize: '0.86rem' }}>
            Total: <strong>S/ {Number(resumenPagos.totalVenta).toFixed(2)}</strong> · Pagado:{' '}
            <strong>S/ {Number(resumenPagos.totalPagado).toFixed(2)}</strong> · Saldo pendiente:{' '}
            <strong style={{ color: 'var(--gold)' }}>S/ {Number(resumenPagos.saldoPendiente).toFixed(2)}</strong>
          </p>

          {resumenPagos.pagadoCompleto ? (
            <p style={{ color: 'var(--green)', fontWeight: 600, margin: 0 }}>Esta venta ya está pagada al 100%.</p>
          ) : (
            <form onSubmit={handleRegistrarPago} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '12px', alignItems: 'end' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: '4px' }}>Método de Pago</label>
                <select
                  value={idMetodo}
                  onChange={(e) => setIdMetodo(Number(e.target.value))}
                  style={{ width: '100%', padding: '8px', border: '1px solid var(--line)', borderRadius: '4px', background: 'var(--white)' }}
                >
                  {metodosPago.map((m) => (
                    <option key={m.idMetodo} value={m.idMetodo}>{m.nombre}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: '4px' }}>Monto a cobrar (S/)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  max={Number(resumenPagos.saldoPendiente)}
                  required
                  value={montoPago}
                  onChange={(e) => setMontoPago(e.target.value)}
                  style={{ width: '100%', padding: '8px', border: '1px solid var(--line)', borderRadius: '4px', background: 'var(--white)', boxSizing: 'border-box' }}
                />
              </div>

              {metodoActual?.esEfectivo ? (
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: '4px' }}>
                    Recibido (Vuelto: S/ {vueltoCalculado.toFixed(2)})
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min={Number(montoPago)}
                    value={montoRecibido}
                    onChange={(e) => setMontoRecibido(e.target.value)}
                    style={{ width: '100%', padding: '8px', border: '1px solid var(--line)', borderRadius: '4px', background: 'var(--white)', boxSizing: 'border-box' }}
                  />
                </div>
              ) : (
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: '4px' }}>N° Operación / Voucher</label>
                  <input
                    type="text"
                    maxLength={30}
                    value={codigoOperacion}
                    onChange={(e) => setCodigoOperacion(e.target.value)}
                    placeholder="Opcional"
                    style={{ width: '100%', padding: '8px', border: '1px solid var(--line)', borderRadius: '4px', background: 'var(--white)', boxSizing: 'border-box' }}
                  />
                </div>
              )}

              <button type="submit" style={{ background: 'var(--green)', color: '#fff', border: 'none', borderRadius: '4px', padding: '9px 14px', fontWeight: 600, cursor: 'pointer' }}>
                Registrar Cobro
              </button>
            </form>
          )}
        </section>
      )}

      {/* Panel de Comprobante (Boleta / Factura + Vista Previa Ticket Térmico Real) */}
      {ventaComprobante && (
        <section style={{ background: 'var(--bg-panel)', border: '2px solid var(--gold)', borderRadius: '6px', padding: '18px' }}>
          <div className="no-imprimir" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
            <h2 style={{ fontFamily: 'var(--font-display)', margin: 0, fontSize: '1.2rem' }}>
              Comprobante de Venta #{ventaComprobante.idVenta}
            </h2>
            <div style={{ display: 'flex', gap: '8px' }}>
              {comprobanteExistente && (
                <button
                  type="button"
                  onClick={() => window.print()}
                  style={{ background: 'var(--green)', color: '#fff', border: 'none', borderRadius: '4px', padding: '6px 14px', fontWeight: 600, fontSize: '0.84rem', cursor: 'pointer' }}
                >
                  Imprimir Ticket
                </button>
              )}
              <button
                type="button"
                onClick={() => setVentaComprobante(null)}
                style={{ background: 'var(--white)', border: '1px solid var(--line)', borderRadius: '4px', padding: '6px 12px', cursor: 'pointer', fontSize: '0.84rem' }}
              >
                Cerrar
              </button>
            </div>
          </div>

          {!comprobanteExistente ? (
            <form className="no-imprimir" onSubmit={handleEmitirComprobante} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px', alignItems: 'end' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: '4px' }}>Tipo de Comprobante</label>
                <select
                  value={tipoComprobante}
                  onChange={(e) => setTipoComprobante(e.target.value as 'boleta' | 'factura')}
                  style={{ width: '100%', padding: '8px', border: '1px solid var(--line)', borderRadius: '4px', background: 'var(--white)' }}
                >
                  <option value="boleta">Boleta de Venta</option>
                  <option value="factura">Factura Electrónica</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: '4px' }}>
                  {tipoComprobante === 'factura' ? 'RUC (11 dígitos) *' : 'DNI (opcional)'}
                </label>
                <input
                  type="text"
                  required={tipoComprobante === 'factura'}
                  maxLength={11}
                  value={receptorDoc}
                  onChange={(e) => setReceptorDoc(e.target.value)}
                  placeholder={tipoComprobante === 'factura' ? '20123456789' : 'Opcional'}
                  style={{ width: '100%', padding: '8px', border: '1px solid var(--line)', borderRadius: '4px', background: 'var(--white)', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: '4px' }}>
                  {tipoComprobante === 'factura' ? 'Razón Social *' : 'Nombre del Cliente (opcional)'}
                </label>
                <input
                  type="text"
                  required={tipoComprobante === 'factura'}
                  value={receptorNombre}
                  onChange={(e) => setReceptorNombre(e.target.value)}
                  placeholder={tipoComprobante === 'factura' ? 'Empresa S.A.C.' : 'Opcional'}
                  style={{ width: '100%', padding: '8px', border: '1px solid var(--line)', borderRadius: '4px', background: 'var(--white)', boxSizing: 'border-box' }}
                />
              </div>

              <button type="submit" style={{ background: 'var(--gold)', color: '#fff', border: 'none', borderRadius: '4px', padding: '9px 14px', fontWeight: 600, cursor: 'pointer' }}>
                Emitir e Imprimir
              </button>
            </form>
          ) : (
            /* TICKET TÉRMICO IMPRIMIBLE (VISTA PREVIA REAL + IMPRESIÓN) */
            <div style={{ display: 'flex', justifyContent: 'center', padding: '8px 0' }}>
              <div
                id="boleta-imprimible"
                style={{
                  width: '310px',
                  background: '#ffffff',
                  color: '#111111',
                  fontFamily: '"Courier New", Courier, monospace',
                  padding: '18px 16px',
                  border: '1px solid #d4d4d4',
                  boxShadow: '0 8px 20px rgba(0,0,0,0.12)',
                  lineHeight: 1.35,
                }}
              >
                <h3 style={{ textAlign: 'center', margin: '0 0 2px 0', fontSize: '15px', fontWeight: 800, letterSpacing: '0.5px' }}>
                  {EMPRESA_TICKET.nombre}
                </h3>
                <p style={{ textAlign: 'center', margin: '2px 0', fontSize: '10px' }}>
                  R.U.C. {EMPRESA_TICKET.ruc}
                </p>
                <p style={{ textAlign: 'center', margin: '1px 0', fontSize: '10px' }}>
                  {EMPRESA_TICKET.direccion}
                </p>
                <p style={{ textAlign: 'center', margin: '1px 0 6px 0', fontSize: '10px' }}>
                  {EMPRESA_TICKET.telefono}
                </p>

                <hr style={{ border: 'none', borderTop: '1px dashed #000', margin: '6px 0' }} />

                <p style={{ textAlign: 'center', margin: '3px 0', fontSize: '12px', fontWeight: 800 }}>
                  {comprobanteExistente.tipoComprobante === 'factura'
                    ? 'FACTURA ELECTRÓNICA'
                    : 'BOLETA DE VENTA ELECTRÓNICA'}
                </p>
                <p style={{ textAlign: 'center', margin: '2px 0', fontSize: '13px', fontWeight: 800 }}>
                  {comprobanteExistente.numeroFormateado}
                </p>
                <p style={{ textAlign: 'center', fontSize: '10px', margin: '2px 0' }}>
                  {formatearFechaTicket(comprobanteExistente.fechaEmision)}
                </p>

                <hr style={{ border: 'none', borderTop: '1px dashed #000', margin: '6px 0' }} />

                <div style={{ fontSize: '10.5px', marginBottom: '6px' }}>
                  <div>
                    <strong>CLIENTE:</strong>{' '}
                    {comprobanteExistente.receptorNombre || 'CLIENTES VARIOS'}
                  </div>
                  <div>
                    <strong>{comprobanteExistente.tipoComprobante === 'factura' ? 'RUC:' : 'DNI:'}</strong>{' '}
                    {comprobanteExistente.receptorDocumento || '--------'}
                  </div>
                  <div>
                    <strong>ATENCIÓN:</strong>{' '}
                    {ventaComprobante.idMesa ? `SALÓN - MESA ${ventaComprobante.idMesa}` : 'DELIVERY'} (Orden #{ventaComprobante.idVenta})
                  </div>
                </div>

                <hr style={{ border: 'none', borderTop: '1px dashed #000', margin: '6px 0' }} />

                <div style={{ display: 'flex', fontSize: '10px', fontWeight: 800, marginBottom: '4px' }}>
                  <span style={{ flex: 3 }}>DESCRIPCIÓN</span>
                  <span style={{ flex: 0.8, textAlign: 'center' }}>CANT</span>
                  <span style={{ flex: 1.4, textAlign: 'right' }}>TOTAL</span>
                </div>

                {ventaComprobante.detalles?.map((det) => (
                  <div key={det.idDetalle} style={{ display: 'flex', fontSize: '11px', margin: '3px 0' }}>
                    <span style={{ flex: 3, paddingRight: '4px' }}>{nombreItemDetalle(det)}</span>
                    <span style={{ flex: 0.8, textAlign: 'center' }}>{det.cantidad}</span>
                    <span style={{ flex: 1.4, textAlign: 'right' }}>{Number(det.subtotal).toFixed(2)}</span>
                  </div>
                ))}

                <hr style={{ border: 'none', borderTop: '1px dashed #000', margin: '8px 0' }} />

                {Number(ventaComprobante.descuento) > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px' }}>
                    <span>DESCUENTO</span>
                    <span>-{Number(ventaComprobante.descuento).toFixed(2)}</span>
                  </div>
                )}

                {Number(ventaComprobante.costoDelivery) > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px' }}>
                    <span>DELIVERY</span>
                    <span>{Number(ventaComprobante.costoDelivery).toFixed(2)}</span>
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', marginTop: '2px' }}>
                  <span>OP. GRAVADA</span>
                  <span>S/ {Number(comprobanteExistente.baseImponible).toFixed(2)}</span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px' }}>
                  <span>IGV ({Number(comprobanteExistente.tasaIgv || 18)}%)</span>
                  <span>S/ {Number(comprobanteExistente.igv).toFixed(2)}</span>
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontWeight: 800,
                    fontSize: '14px',
                    borderTop: '1px dashed #000',
                    marginTop: '6px',
                    paddingTop: '6px',
                  }}
                >
                  <span>IMPORTE TOTAL</span>
                  <span>S/ {Number(comprobanteExistente.total).toFixed(2)}</span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10.5px', marginTop: '6px' }}>
                  <span>FORMA DE PAGO:</span>
                  <strong>{metodosTextoTicket}</strong>
                </div>

                {vueltoTotalTicket > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10.5px', marginTop: '2px' }}>
                    <span>VUELTO:</span>
                    <span>S/ {vueltoTotalTicket.toFixed(2)}</span>
                  </div>
                )}

                <hr style={{ border: 'none', borderTop: '1px dashed #000', margin: '10px 0 6px' }} />

                <p style={{ textAlign: 'center', fontSize: '10px', margin: '4px 0 0' }}>
                  Representación impresa del comprobante
                </p>
                <p style={{ textAlign: 'center', fontSize: '11px', fontWeight: 700, margin: '4px 0 0' }}>
                  ¡Gracias por su preferencia!
                </p>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Tabla de Ventas */}
      <section className="no-imprimir">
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
                const anulada = v.estado === 'cancelado' || v.estado === 'perdida';
                const puedeFinalizar = esAdminOGerente || v.estado === 'entregado';
                const puedeAnular = esAdminOGerente || v.estado === 'pendiente' || v.estado === 'pendiente_pago';

                return (
                  <tr key={v.idVenta} style={{ borderBottom: '1px solid var(--line)' }}>
                    <td style={{ padding: '10px 12px', fontWeight: 600 }}>#{v.idVenta}</td>
                    <td style={{ padding: '10px 12px' }}>{v.idMesa ? `Salón (Mesa ${v.idMesa})` : v.tipoVenta}</td>
                    <td style={{ padding: '10px 12px', textTransform: 'uppercase', fontSize: '0.76rem', fontWeight: 700 }}>{v.estado}</td>
                    <td style={{ padding: '10px 12px' }}>S/ {Number(v.baseImponible).toFixed(2)}</td>
                    <td style={{ padding: '10px 12px' }}>S/ {Number(v.igv).toFixed(2)}</td>
                    <td style={{ padding: '10px 12px', fontWeight: 700, color: 'var(--gold)' }}>S/ {Number(v.total).toFixed(2)}</td>
                    <td style={{ padding: '10px 12px', display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      {!terminal && (
                        <>
                          <button
                            type="button"
                            onClick={() => abrirPanelCobro(v)}
                            style={{ background: 'var(--green)', color: 'var(--white)', border: 'none', borderRadius: '3px', padding: '5px 10px', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 600 }}
                          >
                            Cobrar
                          </button>
                          {puedeFinalizar && (
                            <button
                              type="button"
                              onClick={() => finalizarVentaManual(v.idVenta)}
                              style={{ background: 'var(--gold)', color: 'var(--white)', border: 'none', borderRadius: '3px', padding: '5px 10px', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 600 }}
                            >
                              Finalizar
                            </button>
                          )}
                        </>
                      )}
                      {!anulada && (
                        <button
                          type="button"
                          onClick={() => abrirPanelComprobante(v)}
                          style={{ background: 'var(--bg-panel)', color: 'var(--ink)', border: '1px solid var(--line)', borderRadius: '3px', padding: '5px 10px', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 600 }}
                        >
                          Comprobante
                        </button>
                      )}
                      {!terminal && (
                        <button
                          type="button"
                          title="Reportar incidente vinculado a esta venta"
                          onClick={() => abrirModalIncidenteCaja('cliente_sin_pago', v.idVenta)}
                          style={{ background: '#fef2f2', color: '#991b1b', border: '1px solid #fca5a5', borderRadius: '3px', padding: '5px 9px', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 600 }}
                        >
                          Incidente
                        </button>
                      )}
                      {!terminal && puedeAnular && (
                        <button
                          type="button"
                          onClick={() => cancelarVenta(v.idVenta)}
                          style={{ background: 'transparent', color: '#b91c1c', border: '1px solid #fca5a5', borderRadius: '3px', padding: '5px 10px', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 600 }}
                        >
                          Anular
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <ModalIncidente
        abierto={modalIncidenteAbierto}
        onClose={() => setModalIncidenteAbierto(false)}
        onRegistrado={(msg) => {
          setMensaje(msg);
          cargarDatos();
        }}
        tipoInicial={tipoIncidenteInicial}
        idVentaInicial={ventaIncidenteId}
        idCajaInicial={cajaAbierta?.idCaja ?? null}
      />
    </div>
  );
}