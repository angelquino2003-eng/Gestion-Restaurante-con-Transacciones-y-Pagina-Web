import { useState, useEffect, useCallback } from 'react';
import ModalIncidente from './ModalIncidente';
import {
  getMesas,
  getProductos,
  getCombos,
  getVentas,
  getPedidosListos,
  getCajas,
  crearVenta,
  agregarDetallesVenta,
  cambiarEstadoVenta,
  getSession,
  getTokenClaims,
  tieneAlgunRol,
  type MesaDTO,
  type ProductoDTO,
  type ComboDTO,
  type VentaResponseDTO,
  type PedidoListoDTO,
  type CajaDTO,
  type TipoIncidente,
} from '../services/api';

const ESTADOS_VENTA_ACTIVA = new Set([
  'pendiente',
  'en_proceso',
  'listo',
  'entregado',
  'pendiente_pago',
]);

interface ItemComanda {
  key: string;
  tipo: 'producto' | 'combo';
  id: number;
  nombre: string;
  precio: number;
  cantidad: number;
}

export default function PanelMesero() {
  const session = getSession();
  const claims = getTokenClaims();
  const miIdEmpleado = Number(claims?.idEmpleado ?? claims?.id_empleado ?? 0);
  const esAdminOGerente = tieneAlgunRol('ADMIN', 'GERENTE');

  const [mesas, setMesas] = useState<MesaDTO[]>([]);
  const [productos, setProductos] = useState<ProductoDTO[]>([]);
  const [combos, setCombos] = useState<ComboDTO[]>([]);
  const [ventas, setVentas] = useState<VentaResponseDTO[]>([]);
  const [pedidosListos, setPedidosListos] = useState<PedidoListoDTO[]>([]);
  const [cajas, setCajas] = useState<CajaDTO[]>([]);

  const [mesaSeleccionada, setMesaSeleccionada] = useState<MesaDTO | null>(null);
  const [tabCarta, setTabCarta] = useState<'productos' | 'combos'>('productos');
  const [filtroCarta, setFiltroCarta] = useState('');
  const [comanda, setComanda] = useState<ItemComanda[]>([]);
  const [enviando, setEnviando] = useState(false);

  // Modal de Incidentes
  const [modalIncidenteAbierto, setModalIncidenteAbierto] = useState(false);
  const [tipoIncidenteInicial, setTipoIncidenteInicial] = useState<TipoIncidente>('merma');
  const [ventaIncidenteId, setVentaIncidenteId] = useState<number | null>(null);

  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);

  const cargarTodo = useCallback(async () => {
    setError(null);
    try {
      const [mesasData, prodsData, combosData, ventasData, listosData, cajasData] = await Promise.all([
        getMesas(),
        getProductos(),
        getCombos().catch(() => []),
        getVentas(),
        getPedidosListos('presencial').catch(() => []),
        getCajas().catch(() => []),
      ]);

      setMesas(mesasData.filter((m) => m.estado !== 'inactiva'));
      setProductos(prodsData.filter((p) => p.activo));
      setCombos(combosData.filter((c) => c.activo));
      setVentas(ventasData);
      setPedidosListos(listosData);
      setCajas(cajasData);
    } catch (err: any) {
      setError(err?.message || 'Error al cargar el panel de mesero');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarTodo();
  }, [cargarTodo]);

  useEffect(() => {
    const id = window.setInterval(cargarTodo, 12000);
    return () => window.clearInterval(id);
  }, [cargarTodo]);

  const cajaAbierta = cajas.find((c) => c.estado === 'abierta') ?? null;

  const ventasActivasSalon = ventas.filter(
    (v) => v.tipoVenta === 'presencial' && v.idMesa != null && ESTADOS_VENTA_ACTIVA.has(v.estado)
  );

  function obtenerVentaDeMesa(idMesa: number): VentaResponseDTO | undefined {
    return ventasActivasSalon.find((v) => v.idMesa === idMesa);
  }

  function esVentaMia(venta?: VentaResponseDTO): boolean {
    if (!venta) return false;
    if (esAdminOGerente) return true;
    return miIdEmpleado > 0 && venta.idEmpleado === miIdEmpleado;
  }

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

  // Alertas de platos listos filtradas para el mesero actual
  const misAlertasListas = pedidosListos.filter((alerta) => {
    if (esAdminOGerente) return true;
    const venta = ventasActivasSalon.find((v) => v.idVenta === alerta.idVenta);
    if (venta && miIdEmpleado > 0) {
      return venta.idEmpleado === miIdEmpleado;
    }
    if (alerta.mesero && session?.username) {
      return alerta.mesero.toLowerCase().includes(session.username.toLowerCase());
    }
    return false;
  });

  function seleccionarMesa(mesa: MesaDTO) {
    setError(null);
    setMensaje(null);
    setComanda([]);
    setMesaSeleccionada(mesa);
  }

  function agregarItemComanda(tipo: 'producto' | 'combo', id: number, nombre: string, precio: number) {
    const key = `${tipo}-${id}`;
    setComanda((prev) => {
      const existente = prev.find((i) => i.key === key);
      if (existente) {
        return prev.map((i) => (i.key === key ? { ...i, cantidad: i.cantidad + 1 } : i));
      }
      return [...prev, { key, tipo, id, nombre, precio: Number(precio), cantidad: 1 }];
    });
  }

  function cambiarCantidadComanda(key: string, delta: number) {
    setComanda((prev) =>
      prev
        .map((i) => (i.key === key ? { ...i, cantidad: i.cantidad + delta } : i))
        .filter((i) => i.cantidad > 0)
    );
  }

  async function handleEnviarComanda() {
    if (!mesaSeleccionada || comanda.length === 0) return;
    setError(null);
    setMensaje(null);
    setEnviando(true);

    const detallesPayload = comanda.map((item) => ({
      ...(item.tipo === 'producto' ? { idProducto: item.id } : { idCombo: item.id }),
      cantidad: item.cantidad,
      precioUnitario: item.precio,
    }));

    try {
      const ventaExistente = obtenerVentaDeMesa(mesaSeleccionada.idMesa);

      if (ventaExistente) {
        await agregarDetallesVenta(ventaExistente.idVenta, detallesPayload);
        setMensaje(`Nuevos platos agregados a la Mesa ${mesaSeleccionada.numero} (Orden #${ventaExistente.idVenta}).`);
      } else {
        const nueva = await crearVenta({
          tipoVenta: 'presencial',
          idMesa: mesaSeleccionada.idMesa,
          ...(miIdEmpleado > 0 ? { idEmpleado: miIdEmpleado } : {}),
          ...(cajaAbierta ? { idCaja: cajaAbierta.idCaja } : {}),
          detalles: detallesPayload,
        });
        setMensaje(`Comanda #${nueva.idVenta} enviada a cocina para Mesa ${mesaSeleccionada.numero}.`);
      }

      setComanda([]);
      await cargarTodo();
    } catch (err: any) {
      setError(err?.message || 'No se pudo enviar la comanda');
    } finally {
      setEnviando(false);
    }
  }

  async function handleMarcarEntregado(idVenta: number) {
    setError(null);
    setMensaje(null);
    try {
      await cambiarEstadoVenta(idVenta, 'entregado');
      setMensaje(`Orden #${idVenta} marcada como entregada en mesa.`);
      await cargarTodo();
    } catch (err: any) {
      setError(err?.message || 'No se pudo marcar como entregado');
    }
  }

  function abrirModalIncidenteMesa(tipo: TipoIncidente = 'merma', idVenta: number | null = null) {
    setTipoIncidenteInicial(tipo);
    setVentaIncidenteId(idVenta);
    setModalIncidenteAbierto(true);
  }

  const ventaMesaSeleccionada = mesaSeleccionada ? obtenerVentaDeMesa(mesaSeleccionada.idMesa) : undefined;
  const puedeEditarMesaSeleccionada = !ventaMesaSeleccionada || esVentaMia(ventaMesaSeleccionada);
  const totalComandaNueva = comanda.reduce((acc, i) => acc + i.precio * i.cantidad, 0);

  const productosFiltrados = productos.filter(
    (p) => !filtroCarta.trim() || p.nombre.toLowerCase().includes(filtroCarta.trim().toLowerCase())
  );
  const combosFiltrados = combos.filter(
    (c) => !filtroCarta.trim() || c.nombre.toLowerCase().includes(filtroCarta.trim().toLowerCase())
  );

  if (cargando) {
    return <p style={{ color: 'var(--ink-soft)' }}>Cargando mesas y carta...</p>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Cabecera */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', margin: 0, fontSize: '1.6rem' }}>
            Salón — Mesas & Comandas
          </h1>
          <span style={{ fontSize: '0.82rem', color: 'var(--ink-soft)' }}>
            Mesero: <strong>{session?.username ?? '-'}</strong> · Mesas activas:{' '}
            {ventasActivasSalon.length}
          </span>
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => abrirModalIncidenteMesa('merma', ventaMesaSeleccionada?.idVenta ?? null)}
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
              cargarTodo();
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

      {/* Alertas de pedidos listos en cocina para este mesero */}
      {misAlertasListas.length > 0 && (
        <div
          style={{
            background: '#fef3c7',
            border: '2px solid #f59e0b',
            borderRadius: '6px',
            padding: '12px 16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <strong style={{ color: '#92400e', fontSize: '0.92rem' }}>
            Pedidos listos en cocina para recoger ({misAlertasListas.length}):
          </strong>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            {misAlertasListas.map((alerta) => (
              <div
                key={alerta.idVenta}
                style={{
                  background: '#fff',
                  border: '1px solid #fcd34d',
                  borderRadius: '4px',
                  padding: '8px 12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  fontSize: '0.84rem',
                }}
              >
                <span>
                  <strong>{alerta.mesa ? `Mesa ${alerta.mesa}` : 'Salón'}</strong> · Orden #{alerta.idVenta}
                </span>
                <button
                  type="button"
                  onClick={() => handleMarcarEntregado(alerta.idVenta)}
                  style={{
                    background: 'var(--green)',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '3px',
                    padding: '4px 10px',
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Marcar Entregado
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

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

      {/* Mapa de Mesas */}
      <section>
        <h2 style={{ fontFamily: 'var(--font-display)', margin: '0 0 12px', fontSize: '1.2rem' }}>
          Mapa de Mesas
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(165px, 1fr))', gap: '12px' }}>
          {mesas.map((m) => {
            const ventaMesa = obtenerVentaDeMesa(m.idMesa);
            const mia = esVentaMia(ventaMesa);
            const ocupada = Boolean(ventaMesa) || m.estado === 'ocupada';
            const seleccionada = mesaSeleccionada?.idMesa === m.idMesa;

            let borde = '1px solid var(--line)';
            let fondo = 'var(--white)';
            let etiqueta = 'LIBRE';
            let colorEtiqueta = 'var(--green)';

            if (ventaMesa) {
              if (mia) {
                borde = '2px solid var(--green)';
                fondo = 'var(--green-tint)';
                etiqueta = `MI MESA · #${ventaMesa.idVenta}`;
                colorEtiqueta = 'var(--green-deep)';
              } else {
                borde = '1px solid #cbd5e1';
                fondo = '#f1f5f9';
                etiqueta = `OTRO MESERO · #${ventaMesa.idVenta}`;
                colorEtiqueta = '#475569';
              }
            } else if (ocupada) {
              borde = '1px solid #f59e0b';
              etiqueta = m.estado.toUpperCase();
              colorEtiqueta = '#b45309';
            }

            if (seleccionada) {
              borde = '2px solid var(--gold)';
            }

            return (
              <button
                key={m.idMesa}
                type="button"
                onClick={() => seleccionarMesa(m)}
                style={{
                  background: fondo,
                  border: borde,
                  borderRadius: '6px',
                  padding: '14px',
                  textAlign: 'left',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ fontSize: '1.05rem', color: 'var(--ink)' }}>Mesa {m.numero}</strong>
                  <span style={{ fontSize: '0.75rem', color: 'var(--ink-soft)' }}>{m.capacidad} pers.</span>
                </div>

                <span style={{ fontSize: '0.72rem', fontWeight: 700, color: colorEtiqueta }}>{etiqueta}</span>

                {ventaMesa && (
                  <span style={{ fontSize: '0.8rem', color: 'var(--ink-soft)' }}>
                    {ventaMesa.estado.replace('_', ' ').toUpperCase()} ·{' '}
                    <strong style={{ color: 'var(--gold)' }}>S/ {Number(ventaMesa.total).toFixed(2)}</strong>
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Panel de Atención de Mesa Seleccionada */}
      {mesaSeleccionada && (
        <section
          style={{
            background: 'var(--bg-panel)',
            border: '2px solid var(--gold)',
            borderRadius: '6px',
            padding: '18px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <h2 style={{ fontFamily: 'var(--font-display)', margin: 0, fontSize: '1.25rem' }}>
                Mesa {mesaSeleccionada.numero}
                {ventaMesaSeleccionada ? ` — Orden #${ventaMesaSeleccionada.idVenta}` : ' — Nueva Comanda'}
              </h2>
              {ventaMesaSeleccionada && (
                <span style={{ fontSize: '0.82rem', color: 'var(--ink-soft)' }}>
                  Estado: <strong>{ventaMesaSeleccionada.estado.toUpperCase()}</strong> · Total acumulado:{' '}
                  <strong style={{ color: 'var(--gold)' }}>S/ {Number(ventaMesaSeleccionada.total).toFixed(2)}</strong>
                </span>
              )}
            </div>

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {ventaMesaSeleccionada && puedeEditarMesaSeleccionada && ventaMesaSeleccionada.estado === 'listo' && (
                <button
                  type="button"
                  onClick={() => handleMarcarEntregado(ventaMesaSeleccionada.idVenta)}
                  style={{
                    background: 'var(--green)',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '4px',
                    padding: '6px 12px',
                    fontWeight: 600,
                    fontSize: '0.82rem',
                    cursor: 'pointer',
                  }}
                >
                  Confirmar Entregado
                </button>
              )}

              {ventaMesaSeleccionada && puedeEditarMesaSeleccionada && (
                <button
                  type="button"
                  onClick={() => abrirModalIncidenteMesa('cliente_sin_pago', ventaMesaSeleccionada.idVenta)}
                  style={{
                    background: '#fef2f2',
                    color: '#991b1b',
                    border: '1px solid #fca5a5',
                    borderRadius: '4px',
                    padding: '6px 12px',
                    fontWeight: 600,
                    fontSize: '0.8rem',
                    cursor: 'pointer',
                  }}
                >
                  Incidente en Mesa
                </button>
              )}

              <button
                type="button"
                onClick={() => setMesaSeleccionada(null)}
                style={{
                  background: 'var(--white)',
                  border: '1px solid var(--line)',
                  borderRadius: '4px',
                  padding: '6px 12px',
                  cursor: 'pointer',
                  fontSize: '0.82rem',
                }}
              >
                Cerrar
              </button>
            </div>
          </div>

          {/* Consumo ya registrado en la mesa */}
          {ventaMesaSeleccionada && ventaMesaSeleccionada.detalles?.length > 0 && (
            <div style={{ background: 'var(--white)', border: '1px solid var(--line)', borderRadius: '4px', padding: '12px' }}>
              <strong style={{ fontSize: '0.84rem' }}>Consumo ya pedido en esta mesa:</strong>
              <ul style={{ margin: '6px 0 0', paddingLeft: '18px', fontSize: '0.84rem' }}>
                {ventaMesaSeleccionada.detalles.map((d) => (
                  <li key={d.idDetalle}>
                    {d.cantidad} x {nombreItemDetalle(d)} — S/ {Number(d.subtotal).toFixed(2)}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {!puedeEditarMesaSeleccionada ? (
            <div style={{ background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '4px', padding: '12px', fontSize: '0.86rem', color: '#475569' }}>
              Esta mesa está siendo atendida por otro mesero (Empleado #{ventaMesaSeleccionada?.idEmpleado}). Solo el mesero asignado o Gerencia puede modificarla o marcarla como entregada.
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
              {/* Selector de Carta */}
              <div style={{ background: 'var(--white)', border: '1px solid var(--line)', borderRadius: '4px', padding: '12px' }}>
                <div style={{ display: 'flex', gap: '8px', marginBottom: '10px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => setTabCarta('productos')}
                    style={{
                      background: tabCarta === 'productos' ? 'var(--green)' : 'var(--bg-panel)',
                      color: tabCarta === 'productos' ? '#fff' : 'var(--ink)',
                      border: '1px solid var(--line)',
                      borderRadius: '4px',
                      padding: '5px 12px',
                      fontWeight: 600,
                      fontSize: '0.8rem',
                      cursor: 'pointer',
                    }}
                  >
                    Platos & Bebidas ({productos.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setTabCarta('combos')}
                    style={{
                      background: tabCarta === 'combos' ? 'var(--green)' : 'var(--bg-panel)',
                      color: tabCarta === 'combos' ? '#fff' : 'var(--ink)',
                      border: '1px solid var(--line)',
                      borderRadius: '4px',
                      padding: '5px 12px',
                      fontWeight: 600,
                      fontSize: '0.8rem',
                      cursor: 'pointer',
                    }}
                  >
                    Combos ({combos.length})
                  </button>
                  <input
                    type="text"
                    placeholder="Buscar..."
                    value={filtroCarta}
                    onChange={(e) => setFiltroCarta(e.target.value)}
                    style={{ flex: 1, minWidth: '120px', padding: '5px 8px', border: '1px solid var(--line)', borderRadius: '4px', fontSize: '0.82rem' }}
                  />
                </div>

                <div style={{ maxHeight: '280px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {tabCarta === 'productos'
                    ? productosFiltrados.map((p) => (
                        <button
                          key={p.idProducto}
                          type="button"
                          onClick={() => agregarItemComanda('producto', p.idProducto, p.nombre, p.precio)}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            padding: '8px 10px',
                            background: 'var(--bg-panel)',
                            border: '1px solid var(--line)',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            textAlign: 'left',
                            fontSize: '0.84rem',
                          }}
                        >
                          <span>{p.nombre}</span>
                          <strong style={{ color: 'var(--gold)' }}>+ S/ {Number(p.precio).toFixed(2)}</strong>
                        </button>
                      ))
                    : combosFiltrados.map((c) => (
                        <button
                          key={c.idCombo}
                          type="button"
                          onClick={() => agregarItemComanda('combo', c.idCombo, `[Combo] ${c.nombre}`, c.precio)}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            padding: '8px 10px',
                            background: 'var(--bg-panel)',
                            border: '1px solid var(--line)',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            textAlign: 'left',
                            fontSize: '0.84rem',
                          }}
                        >
                          <span>[Combo] {c.nombre}</span>
                          <strong style={{ color: 'var(--gold)' }}>+ S/ {Number(c.precio).toFixed(2)}</strong>
                        </button>
                      ))}
                </div>
              </div>

              {/* Comanda nueva por enviar a Cocina */}
              <div style={{ background: 'var(--white)', border: '1px solid var(--line)', borderRadius: '4px', padding: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <strong style={{ fontSize: '0.92rem' }}>
                  {ventaMesaSeleccionada ? 'Agregar platos a la orden:' : 'Comanda a enviar a Cocina:'}
                </strong>

                {comanda.length === 0 ? (
                  <p style={{ color: 'var(--ink-faint)', fontSize: '0.84rem', margin: '12px 0' }}>
                    Selecciona platos o combos de la carta para armar el pedido.
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {comanda.map((item) => (
                      <div
                        key={item.key}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          borderBottom: '1px solid var(--line)',
                          paddingBottom: '6px',
                          fontSize: '0.84rem',
                        }}
                      >
                        <div>
                          <strong>{item.nombre}</strong>
                          <div style={{ fontSize: '0.76rem', color: 'var(--ink-soft)' }}>
                            S/ {item.precio.toFixed(2)} c/u
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <button
                            type="button"
                            onClick={() => cambiarCantidadComanda(item.key, -1)}
                            style={{ width: '24px', height: '24px', border: '1px solid var(--line)', background: 'var(--bg-panel)', borderRadius: '4px', cursor: 'pointer', fontWeight: 700 }}
                          >
                            -
                          </button>
                          <strong style={{ minWidth: '18px', textAlign: 'center' }}>{item.cantidad}</strong>
                          <button
                            type="button"
                            onClick={() => cambiarCantidadComanda(item.key, 1)}
                            style={{ width: '24px', height: '24px', border: '1px solid var(--line)', background: 'var(--bg-panel)', borderRadius: '4px', cursor: 'pointer', fontWeight: 700 }}
                          >
                            +
                          </button>
                          <strong style={{ minWidth: '64px', textAlign: 'right', color: 'var(--gold)' }}>
                            S/ {(item.precio * item.cantidad).toFixed(2)}
                          </strong>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div style={{ marginTop: 'auto', paddingTop: '10px', borderTop: '1px solid var(--line)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>
                    Subtotal nuevo: <strong>S/ {totalComandaNueva.toFixed(2)}</strong>
                  </span>
                  <button
                    type="button"
                    disabled={comanda.length === 0 || enviando}
                    onClick={handleEnviarComanda}
                    style={{
                      background: comanda.length === 0 ? '#9ca3af' : 'var(--green)',
                      color: '#fff',
                      border: 'none',
                      borderRadius: '4px',
                      padding: '9px 16px',
                      fontWeight: 600,
                      cursor: comanda.length === 0 ? 'not-allowed' : 'pointer',
                      fontSize: '0.85rem',
                    }}
                  >
                    {enviando
                      ? 'Enviando...'
                      : ventaMesaSeleccionada
                      ? 'Agregar a la Orden'
                      : 'Enviar a Cocina'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      <ModalIncidente
        abierto={modalIncidenteAbierto}
        onClose={() => setModalIncidenteAbierto(false)}
        onRegistrado={(msg) => {
          setMensaje(msg);
          cargarTodo();
        }}
        tipoInicial={tipoIncidenteInicial}
        idVentaInicial={ventaIncidenteId}
        idCajaInicial={cajaAbierta?.idCaja ?? null}
      />
    </div>
  );
}