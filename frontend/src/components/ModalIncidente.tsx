import { useState, useEffect } from 'react';
import {
  registrarIncidente,
  getProductos,
  getCajas,
  getTokenClaims,
  type TipoIncidente,
  type ProductoDTO,
} from '../services/api';


const OPCIONES_TIPO: { value: TipoIncidente; label: string }[] = [
  { value: 'merma', label: 'Merma / Plato caído o dañado' },
  { value: 'cliente_sin_pago', label: 'Cliente se retiró sin pagar' },
  { value: 'delivery_no_entregado', label: 'Delivery no entregado' },
  { value: 'faltante_caja', label: 'Faltante de efectivo en caja' },
  { value: 'robo_producto', label: 'Robo / Pérdida de producto' },
  { value: 'robo_efectivo', label: 'Robo de efectivo' },
  { value: 'otro', label: 'Otro incidente operativo' },
];

interface ModalIncidenteProps {
  abierto: boolean;
  onClose: () => void;
  onRegistrado?: (mensaje: string) => void;
  tipoInicial?: TipoIncidente;
  idVentaInicial?: number | null;
  idCajaInicial?: number | null;
}

export default function ModalIncidente({
  abierto,
  onClose,
  onRegistrado,
  tipoInicial = 'merma',
  idVentaInicial = null,
  idCajaInicial = null,
}: ModalIncidenteProps) {
  const claims = getTokenClaims();
  const idEmpleadoToken = claims?.idEmpleado ?? claims?.id_empleado;

  const [tipo, setTipo] = useState<TipoIncidente>(tipoInicial);
  const [idVenta, setIdVenta] = useState<string>(idVentaInicial ? String(idVentaInicial) : '');
  const [idCaja, setIdCaja] = useState<string>(idCajaInicial ? String(idCajaInicial) : '');
  const [idProducto, setIdProducto] = useState<string>('');
  const [cantidad, setCantidad] = useState<string>('1');
  const [montoPerdida, setMontoPerdida] = useState<string>('');
  const [montoRecuperado, setMontoRecuperado] = useState<string>('0');
  const [descripcion, setDescripcion] = useState<string>('');

  const [productos, setProductos] = useState<ProductoDTO[]>([]);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!abierto) return;

    setTipo(tipoInicial ?? 'merma');
    setIdVenta(idVentaInicial != null ? String(idVentaInicial) : '');

    if (idCajaInicial != null) {
      setIdCaja(String(idCajaInicial));
    } else {
      setIdCaja('');
      getCajas()
        .then((lista) => {
          const abierta = lista.find((c) => c.estado?.toLowerCase() === 'abierta');
          if (abierta) {
            setIdCaja(String(abierta.idCaja));
          }
        })
        .catch(() => {});
    }
  }, [abierto, tipoInicial, idVentaInicial, idCajaInicial]);

  if (!abierto) return null;

  const requiereVenta = tipo === 'cliente_sin_pago' || tipo === 'delivery_no_entregado';
  const requiereCaja = tipo === 'faltante_caja';
  const admiteProducto = tipo === 'merma' || tipo === 'robo_producto';

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const perdidaNum = Number(montoPerdida);
    const recuperadoNum = Number(montoRecuperado || 0);

    if (Number.isNaN(perdidaNum) || perdidaNum < 0) {
      setError('El monto de pérdida debe ser mayor o igual a 0.');
      return;
    }
    if (recuperadoNum < 0 || recuperadoNum > perdidaNum) {
      setError('El monto recuperado no puede ser negativo ni superar la pérdida.');
      return;
    }
    if (requiereVenta && !idVenta.trim()) {
      setError(`Debes indicar el N° de Venta para "${tipo}".`);
      return;
    }
    if (requiereCaja && !idCaja.trim()) {
      setError('Debes indicar el N° de Turno de Caja para "faltante_caja".');
      return;
    }

    setEnviando(true);
    try {
      const creado = await registrarIncidente({
        tipo,
        idVenta: idVenta.trim() ? Number(idVenta) : undefined,
        idCaja: idCaja.trim() ? Number(idCaja) : undefined,
        idProducto: admiteProducto && idProducto ? Number(idProducto) : undefined,
        cantidad: admiteProducto && idProducto && cantidad ? Number(cantidad) : undefined,
        ...(idEmpleadoToken != null ? { idEmpleadoReporta: Number(idEmpleadoToken) } : {}),
        montoPerdida: perdidaNum,
        montoRecuperado: recuperadoNum,
        descripcion: descripcion.trim(),
      });

      onRegistrado?.(`Incidente #${creado.idIncidente} (${creado.tipo}) reportado correctamente.`);
      onClose();
    } catch (err: any) {
      setError(err?.message || 'No se pudo registrar el incidente');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0, 0, 0, 0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        zIndex: 9999,
      }}
    >
      <div
        style={{
          background: 'var(--white)',
          border: '1px solid var(--line)',
          borderRadius: '8px',
          width: '100%',
          maxWidth: '480px',
          padding: '20px',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', margin: 0, fontSize: '1.2rem', color: '#991b1b' }}>
            Reportar Incidente
          </h2>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'transparent', border: '1px solid var(--line)', borderRadius: '4px', padding: '4px 10px', cursor: 'pointer' }}
          >
            Cerrar
          </button>
        </div>

        {error && (
          <div style={{ background: '#fee2e2', border: '1px solid #ef4444', color: '#991b1b', padding: '8px 12px', borderRadius: '4px', fontSize: '0.82rem', marginBottom: '12px' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: '4px' }}>
              Tipo de Incidente *
            </label>
            <select
              value={tipo}
              onChange={(e) => setTipo(e.target.value as TipoIncidente)}
              style={{ width: '100%', padding: '8px', border: '1px solid var(--line)', borderRadius: '4px', background: 'var(--white)' }}
            >
              {OPCIONES_TIPO.map((op) => (
                <option key={op.value} value={op.value}>
                  {op.label}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: '4px' }}>
                N° Venta {requiereVenta ? '*' : '(opcional)'}
              </label>
              <input
                type="number"
                min={1}
                required={requiereVenta}
                value={idVenta}
                onChange={(e) => setIdVenta(e.target.value)}
                placeholder="Ej. 15"
                style={{ width: '100%', padding: '8px', border: '1px solid var(--line)', borderRadius: '4px', boxSizing: 'border-box' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: '4px' }}>
                N° Turno Caja {requiereCaja ? '*' : '(opcional)'}
              </label>
              <input
                type="number"
                min={1}
                required={requiereCaja}
                value={idCaja}
                onChange={(e) => setIdCaja(e.target.value)}
                placeholder="Ej. 3"
                style={{ width: '100%', padding: '8px', border: '1px solid var(--line)', borderRadius: '4px', boxSizing: 'border-box' }}
              />
            </div>
          </div>

          {admiteProducto && (
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '10px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: '4px' }}>
                  Plato / Producto afectado (opcional)
                </label>
                <select
                  value={idProducto}
                  onChange={(e) => setIdProducto(e.target.value)}
                  style={{ width: '100%', padding: '8px', border: '1px solid var(--line)', borderRadius: '4px', background: 'var(--white)' }}
                >
                  <option value="">-- Ninguno en específico --</option>
                  {productos.map((p) => (
                    <option key={p.idProducto} value={p.idProducto}>
                      {p.nombre} (S/ {Number(p.precio).toFixed(2)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: '4px' }}>
                  Cantidad
                </label>
                <input
                  type="number"
                  min={1}
                  value={cantidad}
                  onChange={(e) => setCantidad(e.target.value)}
                  disabled={!idProducto}
                  style={{ width: '100%', padding: '8px', border: '1px solid var(--line)', borderRadius: '4px', boxSizing: 'border-box' }}
                />
              </div>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: '4px' }}>
                Monto Pérdida (S/) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={montoPerdida}
                onChange={(e) => setMontoPerdida(e.target.value)}
                placeholder="0.00"
                style={{ width: '100%', padding: '8px', border: '1px solid var(--line)', borderRadius: '4px', boxSizing: 'border-box' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: '4px' }}>
                Monto Recuperado (S/)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={montoRecuperado}
                onChange={(e) => setMontoRecuperado(e.target.value)}
                style={{ width: '100%', padding: '8px', border: '1px solid var(--line)', borderRadius: '4px', boxSizing: 'border-box' }}
              />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: '4px' }}>
              Descripción del suceso * (máx. 255 caracteres)
            </label>
            <textarea
              required
              maxLength={255}
              rows={3}
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              placeholder="Ej. Plato cayó al salir de cocina / Cliente no respondió en dirección..."
              style={{ width: '100%', padding: '8px', border: '1px solid var(--line)', borderRadius: '4px', boxSizing: 'border-box', resize: 'vertical' }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '4px' }}>
            <button
              type="button"
              onClick={onClose}
              style={{ background: 'var(--bg-panel)', border: '1px solid var(--line)', borderRadius: '4px', padding: '8px 14px', cursor: 'pointer', fontWeight: 600 }}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={enviando}
              style={{ background: '#b91c1c', color: '#fff', border: 'none', borderRadius: '4px', padding: '8px 16px', cursor: 'pointer', fontWeight: 600 }}
            >
              {enviando ? 'Guardando...' : 'Registrar Incidente'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}