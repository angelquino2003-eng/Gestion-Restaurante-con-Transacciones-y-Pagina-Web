import { useState, useEffect, useCallback } from 'react';
import ModalIncidente from './ModalIncidente';
import {
  getVentas,
  getPedidosListos,
  getProductos,
  getCombos,
  getResumenPagosVenta,
  cambiarEstadoVenta,
  getSession,
  getTokenClaims,
  tieneAlgunRol,
  type VentaResponseDTO,
  type PedidoListoDTO,
  type ProductoDTO,
  type ComboDTO,
  type ResumenPagosVentaDTO,
} from '../services/api';

const API_BASE = import.meta.env.PUBLIC_API_URL ?? '/api';

interface ClienteInfo {
  idCliente?: number;
  nombre?: string;
  nombres?: string;
  apellidos?: string;
  telefono?: string;
  celular?: string;
  direccion?: string;
  direccionDefault?: string;
  direccion_default?: string;
  referencia?: string;
}

interface AsignacionRuta {
  repartidorId: number;
  repartidorNombre: string;
  horaSalida: string;
}

const STORAGE_RUTAS_KEY = 'delivery_rutas_activas_v1';

function leerRutasAsignadas(): Record<number, AsignacionRuta> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(STORAGE_RUTAS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function guardarRutasAsignadas(rutas: Record<number, AsignacionRuta>) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_RUTAS_KEY, JSON.stringify(rutas));
}

export default function PanelDelivery() {
  const session = getSession();
  const claims = getTokenClaims();
  const miIdEmpleado = Number(claims?.idEmpleado ?? claims?.id_empleado ?? 0);
  const miNombreRepartidor = session?.username ?? 'Repartidor';
  const esAdminOGerente = tieneAlgunRol('ADMIN', 'GERENTE');

  const [deliveries, setDeliveries] = useState<VentaResponseDTO[]>([]);
  const [listosCocina, setListosCocina] = useState<PedidoListoDTO[]>([]);
  const [productos, setProductos] = useState<ProductoDTO[]>([]);
  const [combos, setCombos] = useState<ComboDTO[]>([]);
  const [clientesMap, setClientesMap] = useState<Record<number, ClienteInfo>>({});
  const [pagosMap, setPagosMap] = useState<Record<number, ResumenPagosVentaDTO | null>>({});
  const [rutasAsignadas, setRutasAsignadas] = useState<Record<number, AsignacionRuta>>(() =>
    leerRutasAsignadas()
  );

  // Modal de Incidentes
  const [modalIncidenteAbierto, setModalIncidenteAbierto] = useState(false);
  const [ventaIncidenteId, setVentaIncidenteId] = useState<number | null>(null);

  const [autoRefresh] = useState(true);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);

  const cargarClienteSilencioso = useCallback(async (idCliente: number): Promise<ClienteInfo | null> => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE}/clientes/${idCliente}`, {
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  }, []);

  const cargarDatos = useCallback(async () => {
    setError(null);
    try {
      const [ventasData, listosData, prodData, combosData] = await Promise.all([
        getVentas(),
        getPedidosListos('delivery').catch(() => []),
        getProductos().catch(() => []),
        getCombos().catch(() => []),
      ]);

      const soloDelivery = ventasData.filter((v) => v.tipoVenta === 'delivery');
      setDeliveries(soloDelivery);
      setListosCocina(listosData);
      setProductos(prodData);
      setCombos(combosData);

      // Limpiar asignaciones de pedidos que ya fueron entregados o anulados
      const activosIds = new Set(soloDelivery.filter((v) => v.estado === 'listo').map((v) => v.idVenta));
      setRutasAsignadas((prev) => {
        const limpio: Record<number, AsignacionRuta> = {};
        let cambio = false;
        for (const [k, val] of Object.entries(prev)) {
          const id = Number(k);
          if (activosIds.has(id)) {
            limpio[id] = val;
          } else {
            cambio = true;
          }
        }
        if (cambio) guardarRutasAsignadas(limpio);
        return limpio;
      });

      // Cargar datos actualizados del cliente para pedidos activos
      const pendientesDespacho = soloDelivery.filter((v) =>
        ['listo', 'pendiente', 'en_proceso', 'pendiente_pago', 'en_ruta'].includes(v.estado)
      );

      const idsClientes = [
        ...new Set(pendientesDespacho.map((v) => v.idCliente).filter((id): id is number => id != null)),
      ];

      if (idsClientes.length > 0) {
        const resultadosClientes = await Promise.all(
          idsClientes.map(async (id) => ({ id, info: await cargarClienteSilencioso(id) }))
        );
        setClientesMap((prev) => {
          const copia = { ...prev };
          for (const r of resultadosClientes) {
            if (r.info) copia[r.id] = r.info;
          }
          return copia;
        });
      }

      const listosParaVerificarPago = soloDelivery.filter((v) => v.estado === 'listo');
      if (listosParaVerificarPago.length > 0) {
        const resultadosPagos = await Promise.all(
          listosParaVerificarPago.map(async (v) => ({
            idVenta: v.idVenta,
            resumen: await getResumenPagosVenta(v.idVenta).catch(() => null),
          }))
        );
        setPagosMap((prev) => {
          const copia = { ...prev };
          for (const p of resultadosPagos) {
            copia[p.idVenta] = p.resumen;
          }
          return copia;
        });
      }
    } catch (err: any) {
      setError(err?.message || 'Error al cargar pedidos de delivery');
    } finally {
      setCargando(false);
    }
  }, [cargarClienteSilencioso]);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  useEffect(() => {
    if (!autoRefresh) return;
    const id = window.setInterval(cargarDatos, 15000);
    return () => window.clearInterval(id);
  }, [autoRefresh, cargarDatos]);

  function nombreItemDetalle(det: { idProducto?: number | null; idCombo?: number | null }): string {
    if (det.idProducto) {
      return productos.find((p) => p.idProducto === det.idProducto)?.nombre ?? `Producto #${det.idProducto}`;
    }
    if (det.idCombo) {
      const c = combos.find((cb) => cb.idCombo === det.idCombo);
      return c ? `[Combo] ${c.nombre}` : `Combo #${det.idCombo}`;
    }
    return 'Ítem';
  }

  function nombreCliente(idCliente: number | null): string {
    if (!idCliente) return 'Cliente Web';
    const c = clientesMap[idCliente];
    if (!c) return `Cliente #${idCliente}`;
    const full = [c.nombres, c.apellidos].filter(Boolean).join(' ').trim();
    return c.nombre || full || `Cliente #${idCliente}`;
  }

  function obtenerTelefonoCliente(cliente?: ClienteInfo): string | undefined {
    return cliente?.telefono || cliente?.celular || undefined;
  }

  function obtenerDireccionEnvio(venta: VentaResponseDTO, cliente?: ClienteInfo): string | undefined {
    const anyVenta = venta as any;
    const dir =
      anyVenta?.direccionEntrega ??
      anyVenta?.direccion_entrega ??
      cliente?.direccionDefault ??
      cliente?.direccion_default ??
      cliente?.direccion;
    return typeof dir === 'string' && dir.trim() !== '' ? dir.trim() : undefined;
  }

  function obtenerReferenciaEnvio(venta: VentaResponseDTO, cliente?: ClienteInfo): string | undefined {
    const anyVenta = venta as any;
    const ref = anyVenta?.referenciaEntrega ?? anyVenta?.referencia_entrega ?? cliente?.referencia;
    return typeof ref === 'string' && ref.trim() !== '' ? ref.trim() : undefined;
  }

  function tomarPedido(idVenta: number) {
    setError(null);
    const nuevaAsignacion: AsignacionRuta = {
      repartidorId: miIdEmpleado,
      repartidorNombre: miNombreRepartidor,
      horaSalida: new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' }),
    };
    const actualizadas = { ...rutasAsignadas, [idVenta]: nuevaAsignacion };
    setRutasAsignadas(actualizadas);
    guardarRutasAsignadas(actualizadas);
    setMensaje(`Tomaste el pedido #${idVenta}. Ya figura en tu ruta activa.`);
  }

  function liberarPedido(idVenta: number) {
    const copia = { ...rutasAsignadas };
    delete copia[idVenta];
    setRutasAsignadas(copia);
    guardarRutasAsignadas(copia);
    setMensaje(`Pedido #${idVenta} devuelto a la bandeja de pase.`);
  }

  async function marcarEntregado(idVenta: number) {
    setError(null);
    setMensaje(null);
    try {
      await cambiarEstadoVenta(idVenta, 'entregado');
      liberarPedido(idVenta);
      setMensaje(`Pedido delivery #${idVenta} entregado al cliente.`);
      await cargarDatos();
    } catch (err: any) {
      setError(err?.message || 'No se pudo marcar como entregado');
    }
  }

  function abrirModalIncidenteDelivery(idVenta: number | null = null) {
    setVentaIncidenteId(idVenta);
    setModalIncidenteAbierto(true);
  }

  const todosListos = deliveries.filter((v) => v.estado === 'listo');
  const enRutaActiva = todosListos.filter((v) => Boolean(rutasAsignadas[v.idVenta]));
  const disponiblesEnPase = todosListos.filter((v) => !rutasAsignadas[v.idVenta]);
  const enCocina = deliveries.filter((v) =>
    ['pendiente', 'en_proceso', 'pendiente_pago'].includes(v.estado)
  );
  const historial = deliveries.filter((v) =>
    ['entregado', 'finalizada', 'cancelado', 'perdida'].includes(v.estado)
  );

  if (cargando) {
    return <p style={{ color: 'var(--ink-soft)' }}>Cargando módulo de delivery...</p>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', margin: 0, fontSize: '1.6rem' }}>
            Despacho & Ruta Delivery
          </h1>
          <span style={{ fontSize: '0.82rem', color: 'var(--ink-soft)' }}>
            {disponiblesEnPase.length} en pase · {enRutaActiva.length} en ruta · {enCocina.length} en cocina
          </span>
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => abrirModalIncidenteDelivery(null)}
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
              cargarDatos();
            }}
            style={{
              background: 'var(--white)',
              border: '1px solid var(--line)',
              padding: '6px 14px',
              borderRadius: '4px',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '0.85rem',
            }}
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

      {/* 1. EN RUTA ACTIVA */}
      {enRutaActiva.length > 0 && (
        <section>
          <h2 style={{ fontFamily: 'var(--font-display)', margin: '0 0 12px', fontSize: '1.25rem', color: '#0369a1' }}>
            En Ruta Activa ({enRutaActiva.length})
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: '16px' }}>
            {enRutaActiva.map((v) => {
              const ruta = rutasAsignadas[v.idVenta];
              const esMiRuta =
                esAdminOGerente ||
                ruta.repartidorNombre === miNombreRepartidor ||
                (miIdEmpleado > 0 && ruta.repartidorId === miIdEmpleado);
              const cliente = v.idCliente ? clientesMap[v.idCliente] : undefined;
              const telefono = obtenerTelefonoCliente(cliente);
              const direccion = obtenerDireccionEnvio(v, cliente);
              const referencia = obtenerReferenciaEnvio(v, cliente);
              const resumenPago = pagosMap[v.idVenta];
              const pagadoConfirmado = resumenPago?.pagadoCompleto === true;

              return (
                <article
                  key={v.idVenta}
                  style={{
                    background: 'var(--bg-panel)',
                    border: '2px solid #0284c7',
                    borderRadius: '6px',
                    padding: '16px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                    <strong style={{ fontSize: '1.08rem' }}>Pedido #{v.idVenta}</strong>
                    <span
                      style={{
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        padding: '3px 8px',
                        borderRadius: '999px',
                        background: '#e0f2fe',
                        color: '#0369a1',
                      }}
                    >
                      Repartidor: {ruta.repartidorNombre} ({ruta.horaSalida})
                    </span>
                  </div>

                  <div
                    style={{
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      padding: '5px 9px',
                      borderRadius: '4px',
                      background: pagadoConfirmado ? 'var(--green-tint)' : '#fef3c7',
                      color: pagadoConfirmado ? 'var(--green-deep)' : '#92400e',
                      border: `1px solid ${pagadoConfirmado ? 'var(--green)' : '#f59e0b'}`,
                    }}
                  >
                    {pagadoConfirmado
                      ? 'PAGADO POR WEB — Solo entregar (NO cobrar)'
                      : `PAGO WEB — Total: S/ ${Number(v.total).toFixed(2)} (Verificar confirmación en Caja)`}
                  </div>

                  <div style={{ background: 'var(--white)', border: '1px solid var(--line)', borderRadius: '4px', padding: '10px', fontSize: '0.83rem', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <div>
                      <strong>Cliente:</strong> {nombreCliente(v.idCliente)}
                    </div>
                    {telefono && (
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                        <span>
                          <strong>Tel:</strong> {telefono}
                        </span>
                        <a href={`tel:${telefono}`} style={{ color: 'var(--green)', fontWeight: 700, textDecoration: 'none' }}>
                          [Llamar]
                        </a>
                        <a
                          href={`https://wa.me/51${telefono.replace(/\D/g, '')}`}
                          target="_blank"
                          rel="noreferrer"
                          style={{ color: '#15803d', fontWeight: 700, textDecoration: 'none' }}
                        >
                          [WhatsApp]
                        </a>
                      </div>
                    )}
                    {direccion ? (
                      <div>
                        <strong>Dirección:</strong> {direccion}{' '}
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(direccion)}`}
                          target="_blank"
                          rel="noreferrer"
                          style={{ color: '#0369a1', fontWeight: 700, textDecoration: 'none' }}
                        >
                          [Mapa]
                        </a>
                      </div>
                    ) : (
                      <div style={{ color: '#b45309' }}>
                        <strong>Dirección:</strong> Sin dirección registrada
                      </div>
                    )}
                    {referencia && (
                      <div style={{ color: 'var(--ink-soft)' }}>
                        <strong>Ref:</strong> {referencia}
                      </div>
                    )}
                  </div>

                  <div style={{ fontSize: '0.81rem', color: 'var(--ink)' }}>
                    <strong>Contenido de bolsa:</strong>
                    <ul style={{ margin: '4px 0 0', paddingLeft: '18px' }}>
                      {v.detalles.map((d) => (
                        <li key={d.idDetalle}>
                          {d.cantidad} x {nombreItemDetalle(d)}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {esMiRuta ? (
                    <div style={{ display: 'flex', gap: '8px', marginTop: 'auto', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => marcarEntregado(v.idVenta)}
                        style={{
                          flex: 2,
                          background: 'var(--green)',
                          color: '#fff',
                          border: 'none',
                          borderRadius: '4px',
                          padding: '9px 10px',
                          fontWeight: 600,
                          cursor: 'pointer',
                          fontSize: '0.84rem',
                        }}
                      >
                        Confirmar Entrega
                      </button>
                      <button
                        type="button"
                        title="Reportar cliente ausente o problema en entrega"
                        onClick={() => abrirModalIncidenteDelivery(v.idVenta)}
                        style={{
                          flex: 1,
                          background: '#fef2f2',
                          color: '#991b1b',
                          border: '1px solid #fca5a5',
                          borderRadius: '4px',
                          padding: '9px 8px',
                          fontWeight: 600,
                          cursor: 'pointer',
                          fontSize: '0.78rem',
                        }}
                      >
                        No Entregado
                      </button>
                      <button
                        type="button"
                        onClick={() => liberarPedido(v.idVenta)}
                        style={{
                          background: 'var(--white)',
                          color: 'var(--ink-soft)',
                          border: '1px solid var(--line)',
                          borderRadius: '4px',
                          padding: '9px 10px',
                          cursor: 'pointer',
                          fontSize: '0.78rem',
                        }}
                      >
                        Soltar
                      </button>
                    </div>
                  ) : (
                    <span style={{ fontSize: '0.78rem', color: 'var(--ink-soft)', fontStyle: 'italic', marginTop: 'auto' }}>
                      En reparto por {ruta.repartidorNombre}
                    </span>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* 2. LISTOS EN PASE */}
      <section>
        <h2 style={{ fontFamily: 'var(--font-display)', margin: '0 0 12px', fontSize: '1.25rem', color: 'var(--green)' }}>
          Listos en Pase para Recoger ({disponiblesEnPase.length})
        </h2>
        {disponiblesEnPase.length === 0 ? (
          <div style={{ background: 'var(--bg-panel)', border: '1px solid var(--line)', borderRadius: '4px', padding: '24px', textAlign: 'center', color: 'var(--ink-soft)', fontSize: '0.88rem' }}>
            No hay pedidos delivery pendientes de recoger en cocina.
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '16px' }}>
            {disponiblesEnPase.map((v) => {
              const infoListo = listosCocina.find((l) => l.idVenta === v.idVenta);
              const cliente = v.idCliente ? clientesMap[v.idCliente] : undefined;
              const direccionPase = obtenerDireccionEnvio(v, cliente);
              const referenciaPase = obtenerReferenciaEnvio(v, cliente);
              const resumenPago = pagosMap[v.idVenta];
              const pagadoConfirmado = resumenPago?.pagadoCompleto === true;
              const bloqueadoPorPago = resumenPago !== null && !pagadoConfirmado;

              return (
                <article
                  key={v.idVenta}
                  style={{
                    background: 'var(--bg-panel)',
                    border: `2px solid ${bloqueadoPorPago ? '#f59e0b' : 'var(--green)'}`,
                    borderRadius: '6px',
                    padding: '16px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ fontSize: '1.05rem' }}>Pedido #{v.idVenta}</strong>
                    <span
                      style={{
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        padding: '3px 8px',
                        borderRadius: '999px',
                        background: 'var(--green-tint)',
                        color: 'var(--green)',
                      }}
                    >
                      Listo en Cocina
                    </span>
                  </div>

                  <div
                    style={{
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      padding: '4px 8px',
                      borderRadius: '4px',
                      background: bloqueadoPorPago ? '#fef3c7' : 'var(--green-tint)',
                      color: bloqueadoPorPago ? '#92400e' : 'var(--green-deep)',
                    }}
                  >
                    {bloqueadoPorPago
                      ? 'ESPERANDO CONFIRMACIÓN DE PAGO EN CAJA'
                      : `PAGADO WEB (S/ ${Number(v.total).toFixed(2)}) — Listo para salir`}
                  </div>

                  <div style={{ fontSize: '0.83rem', color: 'var(--ink-soft)' }}>
                    <div>
                      <strong>Cliente:</strong> {nombreCliente(v.idCliente)}
                      {infoListo?.horaListo &&
                        ` · Salió cocina: ${new Date(infoListo.horaListo).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })}`}
                    </div>
                    {direccionPase && (
                      <div style={{ marginTop: '2px', color: 'var(--ink)' }}>
                        <strong>Destino:</strong> {direccionPase}
                        {referenciaPase ? ` (${referenciaPase})` : ''}
                      </div>
                    )}
                  </div>

                  <div style={{ fontSize: '0.81rem', background: 'var(--white)', padding: '8px 10px', borderRadius: '4px', border: '1px solid var(--line)' }}>
                    <strong>Revisar bolsa:</strong>
                    <ul style={{ margin: '4px 0 0', paddingLeft: '18px' }}>
                      {v.detalles.map((d) => (
                        <li key={d.idDetalle}>
                          {d.cantidad} x {nombreItemDetalle(d)}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    disabled={bloqueadoPorPago}
                    onClick={() => tomarPedido(v.idVenta)}
                    style={{
                      marginTop: 'auto',
                      background: bloqueadoPorPago ? '#9ca3af' : 'var(--green)',
                      color: '#fff',
                      border: 'none',
                      borderRadius: '4px',
                      padding: '10px',
                      fontWeight: 600,
                      cursor: bloqueadoPorPago ? 'not-allowed' : 'pointer',
                      fontSize: '0.86rem',
                    }}
                  >
                    {bloqueadoPorPago ? 'Esperando validación de Caja' : 'Tomar Pedido y Salir a Ruta'}
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 3. EN PREPARACIÓN EN COCINA */}
      {enCocina.length > 0 && (
        <section>
          <h2 style={{ fontFamily: 'var(--font-display)', margin: '0 0 12px', fontSize: '1.2rem' }}>
            En Preparación en Cocina ({enCocina.length})
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '12px' }}>
            {enCocina.map((v) => (
              <div key={v.idVenta} style={{ background: 'var(--white)', border: '1px solid var(--line)', borderRadius: '4px', padding: '14px', fontSize: '0.85rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <strong>Pedido #{v.idVenta}</strong>
                  <span style={{ textTransform: 'uppercase', fontSize: '0.72rem', fontWeight: 700, color: '#d97706' }}>
                    {v.estado.replace('_', ' ')}
                  </span>
                </div>
                <p style={{ margin: 0, color: 'var(--ink-soft)' }}>
                  {nombreCliente(v.idCliente)} · Total: <strong>S/ {Number(v.total).toFixed(2)}</strong>
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 4. HISTORIAL */}
      {historial.length > 0 && (
        <section>
          <h2 style={{ fontFamily: 'var(--font-display)', margin: '0 0 12px', fontSize: '1.2rem' }}>
            Entregados & Cerrados
          </h2>
          <div style={{ overflowX: 'auto', background: 'var(--white)', border: '1px solid var(--line)', borderRadius: '4px' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ background: 'var(--bg-panel)', textAlign: 'left', borderBottom: '1px solid var(--line)' }}>
                  <th style={{ padding: '10px 12px' }}>#</th>
                  <th style={{ padding: '10px 12px' }}>Cliente</th>
                  <th style={{ padding: '10px 12px' }}>Estado</th>
                  <th style={{ padding: '10px 12px' }}>Delivery</th>
                  <th style={{ padding: '10px 12px' }}>Total</th>
                </tr>
              </thead>
              <tbody>
                {historial.map((v) => (
                  <tr key={v.idVenta} style={{ borderBottom: '1px solid var(--line)' }}>
                    <td style={{ padding: '10px 12px', fontWeight: 600 }}>#{v.idVenta}</td>
                    <td style={{ padding: '10px 12px' }}>{nombreCliente(v.idCliente)}</td>
                    <td style={{ padding: '10px 12px', textTransform: 'uppercase', fontSize: '0.75rem', fontWeight: 700 }}>{v.estado}</td>
                    <td style={{ padding: '10px 12px' }}>S/ {Number(v.costoDelivery).toFixed(2)}</td>
                    <td style={{ padding: '10px 12px', fontWeight: 700, color: 'var(--gold)' }}>S/ {Number(v.total).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <ModalIncidente
        abierto={modalIncidenteAbierto}
        onClose={() => setModalIncidenteAbierto(false)}
        onRegistrado={(msg) => {
          setMensaje(msg);
          cargarDatos();
        }}
        tipoInicial="delivery_no_entregado"
        idVentaInicial={ventaIncidenteId}
      />
    </div>
  );
}