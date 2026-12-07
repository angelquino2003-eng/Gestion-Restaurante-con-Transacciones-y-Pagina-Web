import { useState, useEffect, useCallback } from 'react';
import {
  getMesas,
  getProductos,
  getPedidosListos,
  crearVenta,
  cambiarEstadoVenta,
  type MesaDTO,
  type ProductoDTO,
  type PedidoListoDTO,
} from '../services/api';

interface ItemComanda {
  idProducto: number;
  nombre: string;
  precio: number;
  cantidad: number;
}

const ESTADO_COLORES: Record<MesaDTO['estado'], { bg: string; text: string; border: string }> = {
  libre: { bg: '#e1e9de', text: '#1f3d2b', border: '#1f3d2b' },
  ocupada: { bg: '#fed7aa', text: '#9a3412', border: '#ea580c' },
  reservada: { bg: '#e0f2fe', text: '#0369a1', border: '#0284c7' },
  inactiva: { bg: '#e5e7eb', text: '#4b5563', border: '#9ca3af' },
};

export default function PanelMesero() {
  const [mesas, setMesas] = useState<MesaDTO[]>([]);
  const [productos, setProductos] = useState<ProductoDTO[]>([]);
  const [pedidosListos, setPedidosListos] = useState<PedidoListoDTO[]>([]);
  const [mesaSeleccionada, setMesaSeleccionada] = useState<MesaDTO | null>(null);
  const [comanda, setComanda] = useState<Record<number, ItemComanda[]>>({});
  const [idEmpleado, setIdEmpleado] = useState(2);
  const [idCaja, setIdCaja] = useState(2);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);

  const cargarDatos = useCallback(async () => {
    setError(null);
    try {
      const [mesasData, prodData, listosData] = await Promise.all([
        getMesas(),
        getProductos(),
        getPedidosListos('presencial').catch(() => []),
      ]);
      setMesas(mesasData);
      setProductos(prodData);
      setPedidosListos(listosData);
      setMesaSeleccionada((prev) => {
        if (!prev) return mesasData[0] ?? null;
        return mesasData.find((m) => m.idMesa === prev.idMesa) ?? mesasData[0] ?? null;
      });
    } catch (err: any) {
      setError(err?.message || 'Error al cargar datos del servidor');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  const itemsActuales = mesaSeleccionada ? comanda[mesaSeleccionada.idMesa] || [] : [];
  const subtotal = itemsActuales.reduce((sum, item) => sum + item.precio * item.cantidad, 0);

  function agregarPlato(plato: ProductoDTO) {
    if (!mesaSeleccionada) return;
    setMensaje(null);
    setError(null);

    setComanda((prev) => {
      const lista = prev[mesaSeleccionada.idMesa] || [];
      const index = lista.findIndex((i) => i.idProducto === plato.idProducto);

      if (index >= 0) {
        const copia = [...lista];
        copia[index] = { ...copia[index], cantidad: copia[index].cantidad + 1 };
        return { ...prev, [mesaSeleccionada.idMesa]: copia };
      }

      return {
        ...prev,
        [mesaSeleccionada.idMesa]: [
          ...lista,
          { idProducto: plato.idProducto, nombre: plato.nombre, precio: Number(plato.precio), cantidad: 1 },
        ],
      };
    });
  }

  function cambiarCantidad(idProducto: number, delta: number) {
    if (!mesaSeleccionada) return;
    setComanda((prev) => {
      const lista = prev[mesaSeleccionada.idMesa] || [];
      const nuevaLista = lista
        .map((item) => (item.idProducto === idProducto ? { ...item, cantidad: item.cantidad + delta } : item))
        .filter((item) => item.cantidad > 0);
      return { ...prev, [mesaSeleccionada.idMesa]: nuevaLista };
    });
  }

  async function enviarCocina() {
    if (!mesaSeleccionada || itemsActuales.length === 0) return;
    setError(null);
    setMensaje(null);

    try {
      const venta = await crearVenta({
        tipoVenta: 'presencial',
        idMesa: mesaSeleccionada.idMesa,
        idEmpleado,
        idCaja,
        detalles: itemsActuales.map((item) => ({
          idProducto: item.idProducto,
          cantidad: item.cantidad,
          precioUnitario: item.precio,
        })),
      });

      setComanda((prev) => {
        const copy = { ...prev };
        delete copy[mesaSeleccionada.idMesa];
        return copy;
      });
      setMensaje(`Venta #${venta.idVenta} registrada para Mesa ${mesaSeleccionada.numero} (Total: S/ ${Number(venta.total).toFixed(2)}).`);
      await cargarDatos();
    } catch (err: any) {
      setError(err?.message || 'No se pudo registrar la venta');
    }
  }

  async function marcarEntregado(idVenta: number) {
    setError(null);
    try {
      await cambiarEstadoVenta(idVenta, 'entregado');
      await cargarDatos();
    } catch (err: any) {
      setError(err?.message || 'No se pudo actualizar el pedido');
    }
  }

  if (cargando) {
    return <p style={{ color: 'var(--ink-soft)' }}>Cargando mesas y carta...</p>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <h1 style={{ fontFamily: 'var(--font-display)', margin: 0, fontSize: '1.6rem' }}>Mesas & Comandas</h1>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center', fontSize: '0.82rem' }}>
          <label>
            ID Empleado:{' '}
            <input
              type="number"
              min={1}
              value={idEmpleado}
              onChange={(e) => setIdEmpleado(Number(e.target.value))}
              style={{ width: '56px', padding: '4px 6px', border: '1px solid var(--line)', borderRadius: '3px', background: 'var(--white)' }}
            />
          </label>
          <label>
            ID Caja:{' '}
            <input
              type="number"
              min={1}
              value={idCaja}
              onChange={(e) => setIdCaja(Number(e.target.value))}
              style={{ width: '56px', padding: '4px 6px', border: '1px solid var(--line)', borderRadius: '3px', background: 'var(--white)' }}
            />
          </label>
          <button
            type="button"
            onClick={cargarDatos}
            style={{ background: 'var(--white)', border: '1px solid var(--line)', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer', fontWeight: 600 }}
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

      {pedidosListos.length > 0 && (
        <div style={{ background: '#fef3c7', border: '1px solid #f59e0b', borderRadius: '4px', padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <strong style={{ color: '#92400e', fontSize: '0.9rem' }}>Pedidos listos en cocina para servir:</strong>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
            {pedidosListos.map((p) => (
              <div key={p.idVenta} style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#fff', padding: '6px 10px', borderRadius: '4px', border: '1px solid #fcd34d', fontSize: '0.84rem' }}>
                <span>Mesa {p.mesa ?? '-'} (Venta #{p.idVenta})</span>
                <button
                  type="button"
                  onClick={() => marcarEntregado(p.idVenta)}
                  style={{ background: '#d97706', color: '#fff', border: 'none', padding: '4px 10px', borderRadius: '3px', cursor: 'pointer', fontWeight: 600, fontSize: '0.78rem' }}
                >
                  Servir
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '28px', alignItems: 'start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div>
            <h2 style={{ fontFamily: 'var(--font-display)', margin: '0 0 12px', fontSize: '1.2rem' }}>Salón</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(125px, 1fr))', gap: '12px' }}>
              {mesas.map((mesa) => {
                const color = ESTADO_COLORES[mesa.estado] ?? ESTADO_COLORES.libre;
                const isSelected = mesaSeleccionada?.idMesa === mesa.idMesa;

                return (
                  <button
                    key={mesa.idMesa}
                    type="button"
                    onClick={() => setMesaSeleccionada(mesa)}
                    style={{
                      background: isSelected ? 'var(--bg-panel-2)' : color.bg,
                      border: `2px solid ${isSelected ? 'var(--ink)' : color.border}`,
                      borderRadius: '6px',
                      padding: '14px 10px',
                      cursor: 'pointer',
                      textAlign: 'center',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <span style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--ink)' }}>Mesa {mesa.numero}</span>
                    <span style={{ fontSize: '0.76rem', color: 'var(--ink-soft)' }}>{mesa.capacidad} pers.</span>
                    <span style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', color: color.text }}>
                      {mesa.estado}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <h2 style={{ fontFamily: 'var(--font-display)', margin: '0 0 12px', fontSize: '1.2rem' }}>Carta disponible</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '10px' }}>
              {productos.map((prod) => (
                <button
                  key={prod.idProducto}
                  type="button"
                  onClick={() => agregarPlato(prod)}
                  style={{
                    background: 'var(--white)',
                    border: '1px solid var(--line)',
                    borderRadius: '4px',
                    padding: '10px 12px',
                    textAlign: 'left',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px',
                  }}
                >
                  <strong style={{ fontSize: '0.86rem', color: 'var(--ink)' }}>{prod.nombre}</strong>
                  <span style={{ fontSize: '0.74rem', color: 'var(--ink-faint)' }}>{prod.nombreCategoria}</span>
                  <span style={{ fontSize: '0.8rem', color: 'var(--gold)', fontWeight: 600 }}>
                    S/ {Number(prod.precio).toFixed(2)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <aside style={{ background: 'var(--bg-panel)', border: '1px solid var(--line)', borderRadius: '4px', padding: '22px 18px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {mesaSeleccionada ? (
            <>
              <div>
                <h2 style={{ fontFamily: 'var(--font-display)', margin: 0, fontSize: '1.2rem' }}>
                  Comanda Mesa {mesaSeleccionada.numero}
                </h2>
                <span style={{ fontSize: '0.8rem', color: 'var(--ink-soft)' }}>Estado: {mesaSeleccionada.estado}</span>
              </div>

              {itemsActuales.length === 0 ? (
                <p style={{ padding: '24px 0', textAlign: 'center', color: 'var(--ink-faint)', fontSize: '0.86rem', margin: 0 }}>
                  Selecciona platos de la carta para armar la comanda.
                </p>
              ) : (
                <>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {itemsActuales.map((item) => (
                      <div key={item.idProducto} style={{ background: 'var(--white)', border: '1px solid var(--line)', borderRadius: '4px', padding: '8px 10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 600, fontSize: '0.85rem' }}>{item.nombre}</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <button type="button" onClick={() => cambiarCantidad(item.idProducto, -1)} style={{ width: '22px', height: '22px', borderRadius: '50%', border: '1px solid var(--line)', background: 'transparent', cursor: 'pointer' }}>-</button>
                          <span style={{ fontSize: '0.84rem', fontWeight: 600, minWidth: '16px', textAlign: 'center' }}>{item.cantidad}</span>
                          <button type="button" onClick={() => cambiarCantidad(item.idProducto, 1)} style={{ width: '22px', height: '22px', borderRadius: '50%', border: '1px solid var(--line)', background: 'transparent', cursor: 'pointer' }}>+</button>
                          <span style={{ marginLeft: '6px', fontWeight: 600, fontSize: '0.85rem', minWidth: '58px', textAlign: 'right' }}>
                            S/ {(item.precio * item.cantidad).toFixed(2)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div style={{ borderTop: '1px solid var(--line)', paddingTop: '10px', display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                    <span>Total estimado:</span>
                    <span style={{ color: 'var(--gold)' }}>S/ {subtotal.toFixed(2)}</span>
                  </div>

                  <button
                    type="button"
                    onClick={enviarCocina}
                    style={{ background: 'var(--green)', color: 'var(--white)', border: 'none', borderRadius: '4px', padding: '12px', fontWeight: 600, cursor: 'pointer' }}
                  >
                    Registrar Pedido en Sistema
                  </button>
                </>
              )}
            </>
          ) : (
            <p style={{ color: 'var(--ink-faint)', textAlign: 'center' }}>No hay mesas registradas.</p>
          )}
        </aside>
      </div>
    </div>
  );
}
