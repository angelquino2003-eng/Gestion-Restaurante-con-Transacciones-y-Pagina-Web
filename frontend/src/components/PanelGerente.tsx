import { useState, useEffect, useCallback } from 'react';
import ReportesGerencia from './ReportesGerencia';
import {
  getCategorias,
  getProductos,
  getCombos,
  getMesas,
  crearCategoria,
  actualizarCategoria,
  crearProducto,
  actualizarProducto,
  cambiarPrecioProducto,
  cambiarEstadoProducto,
  crearCombo,
  actualizarCombo,
  cambiarPrecioCombo,
  cambiarEstadoCombo,
  crearMesa,
  cambiarEstadoMesa,
  type CategoriaDTO,
  type ProductoDTO,
  type ComboDTO,
  type ComboItemDTO,
  type MesaDTO,
} from '../services/api';

type TabGerencia = 'combos' | 'productos' | 'categorias' | 'mesas' | 'reportes';

function obtenerItemsCombo(combo: ComboDTO): ComboItemDTO[] {
  return combo.items ?? combo.productos ?? combo.detalles ?? [];
}

function aFechaInput(valor?: string | null): string {
  if (!valor) return '';
  return String(valor).slice(0, 10);
}

export default function PanelGerente() {
  const [tab, setTab] = useState<TabGerencia>('combos');

  const [categorias, setCategorias] = useState<CategoriaDTO[]>([]);
  const [productos, setProductos] = useState<ProductoDTO[]>([]);
  const [combos, setCombos] = useState<ComboDTO[]>([]);
  const [mesas, setMesas] = useState<MesaDTO[]>([]);

  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);

  // --- Formulario Combos ---
  const [editandoComboId, setEditandoComboId] = useState<number | null>(null);
  const [comboNombre, setComboNombre] = useState('');
  const [comboPrecio, setComboPrecio] = useState('');
  const [comboDesde, setComboDesde] = useState('');
  const [comboHasta, setComboHasta] = useState('');
  const [comboDescripcion, setComboDescripcion] = useState('');
  const [comboActivo, setComboActivo] = useState(true);
  const [comboItems, setComboItems] = useState<{ idProducto: number; nombreProducto: string; cantidad: number }[]>([]);
  const [productoSeleccionadoCombo, setProductoSeleccionadoCombo] = useState<number>(0);
  const [cantidadProductoCombo, setCantidadProductoCombo] = useState<number>(1);

  // --- Formulario Productos ---
  const [editandoProductoId, setEditandoProductoId] = useState<number | null>(null);
  const [prodNombre, setProdNombre] = useState('');
  const [prodPrecio, setProdPrecio] = useState('');
  const [prodCategoriaId, setProdCategoriaId] = useState<number>(0);
  const [prodDescripcion, setProdDescripcion] = useState('');
  const [prodActivo, setProdActivo] = useState(true);
  const [filtroProducto, setFiltroProducto] = useState('');
  const [filtroCatProducto, setFiltroCatProducto] = useState<number>(0);

  // --- Formulario Categorías ---
  const [editandoCategoriaId, setEditandoCategoriaId] = useState<number | null>(null);
  const [catNombre, setCatNombre] = useState('');
  const [catActivo, setCatActivo] = useState(true);

  // --- Formulario Mesas ---
  const [mesaNumero, setMesaNumero] = useState('');
  const [mesaCapacidad, setMesaCapacidad] = useState('4');

  const cargarTodo = useCallback(async () => {
    setError(null);
    try {
      const [cats, prods, cmbs, mss] = await Promise.all([
        getCategorias(),
        getProductos(),
        getCombos(),
        getMesas(),
      ]);
      setCategorias(cats);
      setProductos(prods);
      setCombos(cmbs);
      setMesas(mss);

      if (prods.length > 0 && productoSeleccionadoCombo === 0) {
        setProductoSeleccionadoCombo(prods[0].idProducto);
      }
      if (cats.length > 0 && prodCategoriaId === 0) {
        setProdCategoriaId(cats[0].idCategoria);
      }
    } catch (err: any) {
      setError(err?.message || 'Error al cargar datos de gerencia');
    } finally {
      setCargando(false);
    }
  }, [productoSeleccionadoCombo, prodCategoriaId]);

  useEffect(() => {
    cargarTodo();
  }, [cargarTodo]);

  // ==================== HANDLERS COMBOS ====================
  function limpiarFormCombo() {
    setEditandoComboId(null);
    setComboNombre('');
    setComboPrecio('');
    setComboDesde('');
    setComboHasta('');
    setComboDescripcion('');
    setComboActivo(true);
    setComboItems([]);
    setCantidadProductoCombo(1);
  }

  function agregarItemACombo() {
    const prod = productos.find((p) => p.idProducto === Number(productoSeleccionadoCombo));
    if (!prod || cantidadProductoCombo <= 0) return;

    setComboItems((prev) => {
      const existe = prev.find((i) => i.idProducto === prod.idProducto);
      if (existe) {
        return prev.map((i) =>
          i.idProducto === prod.idProducto ? { ...i, cantidad: i.cantidad + Number(cantidadProductoCombo) } : i
        );
      }
      return [...prev, { idProducto: prod.idProducto, nombreProducto: prod.nombre, cantidad: Number(cantidadProductoCombo) }];
    });
    setCantidadProductoCombo(1);
  }

  function quitarItemDeCombo(idProducto: number) {
    setComboItems((prev) => prev.filter((i) => i.idProducto !== idProducto));
  }

  function iniciarEdicionCombo(combo: ComboDTO) {
    setEditandoComboId(combo.idCombo);
    setComboNombre(combo.nombre);
    setComboPrecio(String(combo.precio));
    setComboDesde(aFechaInput(combo.vigenteDesde ?? combo.fechaInicio));
    setComboHasta(aFechaInput(combo.vigenteHasta ?? combo.fechaFin));
    setComboDescripcion(combo.descripcion ?? '');
    setComboActivo(combo.activo !== false);

    const items = obtenerItemsCombo(combo).map((it) => ({
      idProducto: it.idProducto,
      nombreProducto:
        it.nombreProducto ||
        productos.find((p) => p.idProducto === it.idProducto)?.nombre ||
        `Producto #${it.idProducto}`,
      cantidad: it.cantidad,
    }));
    setComboItems(items);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleGuardarCombo(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMensaje(null);

    if (comboItems.length === 0) {
      setError('Debes agregar al menos un plato al combo.');
      return;
    }

    const payload = {
      nombre: comboNombre.trim(),
      descripcion: comboDescripcion.trim() || undefined,
      precio: Number(comboPrecio),
      activo: comboActivo,
      vigenteDesde: comboDesde || null,
      vigenteHasta: comboHasta || null,
      items: comboItems.map((i) => ({ idProducto: i.idProducto, cantidad: i.cantidad })),
    };

    try {
      if (editandoComboId) {
        await actualizarCombo(editandoComboId, payload);
        setMensaje(`Combo "${payload.nombre}" actualizado.`);
      } else {
        await crearCombo(payload);
        setMensaje(`Combo "${payload.nombre}" creado correctamente.`);
      }
      limpiarFormCombo();
      await cargarTodo();
    } catch (err: any) {
      setError(err?.message || 'No se pudo guardar el combo');
    }
  }

  async function handleCambiarPrecioCombo(combo: ComboDTO) {
    const nuevo = window.prompt(`Nuevo precio para "${combo.nombre}" (actual: S/ ${Number(combo.precio).toFixed(2)}):`, String(combo.precio));
    if (!nuevo) return;
    const valor = Number(nuevo);
    if (Number.isNaN(valor) || valor <= 0) {
      setError('Ingresa un precio válido mayor a 0.');
      return;
    }
    setError(null);
    try {
      await cambiarPrecioCombo(combo.idCombo, valor);
      setMensaje(`Precio de "${combo.nombre}" actualizado a S/ ${valor.toFixed(2)}.`);
      await cargarTodo();
    } catch (err: any) {
      setError(err?.message || 'No se pudo actualizar el precio del combo');
    }
  }

  async function handleToggleEstadoCombo(combo: ComboDTO) {
    setError(null);
    try {
      await cambiarEstadoCombo(combo.idCombo, !combo.activo);
      setMensaje(`Combo "${combo.nombre}" ${!combo.activo ? 'activado' : 'desactivado'}.`);
      await cargarTodo();
    } catch (err: any) {
      setError(err?.message || 'No se pudo cambiar el estado del combo');
    }
  }

  // ==================== HANDLERS PRODUCTOS ====================
  function limpiarFormProducto() {
    setEditandoProductoId(null);
    setProdNombre('');
    setProdPrecio('');
    setProdDescripcion('');
    setProdActivo(true);
    if (categorias.length > 0) setProdCategoriaId(categorias[0].idCategoria);
  }

  function iniciarEdicionProducto(prod: ProductoDTO) {
    setEditandoProductoId(prod.idProducto);
    setProdNombre(prod.nombre);
    setProdPrecio(String(prod.precio));
    setProdCategoriaId(prod.idCategoria);
    setProdDescripcion(prod.descripcion ?? '');
    setProdActivo(prod.activo !== false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleGuardarProducto(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMensaje(null);

    const payload = {
      nombre: prodNombre.trim(),
      descripcion: prodDescripcion.trim() || undefined,
      precio: Number(prodPrecio),
      idCategoria: Number(prodCategoriaId),
      activo: prodActivo,
    };

    try {
      if (editandoProductoId) {
        await actualizarProducto(editandoProductoId, payload);
        setMensaje(`Producto "${payload.nombre}" actualizado.`);
      } else {
        await crearProducto(payload);
        setMensaje(`Producto "${payload.nombre}" agregado a la carta.`);
      }
      limpiarFormProducto();
      await cargarTodo();
    } catch (err: any) {
      setError(err?.message || 'No se pudo guardar el producto');
    }
  }

  async function handleCambiarPrecioProducto(prod: ProductoDTO) {
    const nuevo = window.prompt(`Nuevo precio para "${prod.nombre}" (actual: S/ ${Number(prod.precio).toFixed(2)}):`, String(prod.precio));
    if (!nuevo) return;
    const valor = Number(nuevo);
    if (Number.isNaN(valor) || valor <= 0) {
      setError('Ingresa un precio válido mayor a 0.');
      return;
    }
    setError(null);
    try {
      await cambiarPrecioProducto(prod, valor);
      setMensaje(`Precio de "${prod.nombre}" actualizado a S/ ${valor.toFixed(2)}.`);
      await cargarTodo();
    } catch (err: any) {
      setError(err?.message || 'No se pudo actualizar el precio');
    }
  }

  async function handleToggleEstadoProducto(prod: ProductoDTO) {
    setError(null);
    try {
      await cambiarEstadoProducto(prod, !prod.activo);
      setMensaje(`Producto "${prod.nombre}" ${!prod.activo ? 'activado' : 'desactivado'}.`);
      await cargarTodo();
    } catch (err: any) {
      setError(err?.message || 'No se pudo cambiar el estado del producto');
    }
  }

  // ==================== HANDLERS CATEGORÍAS ====================
  function limpiarFormCategoria() {
    setEditandoCategoriaId(null);
    setCatNombre('');
    setCatActivo(true);
  }

  async function handleGuardarCategoria(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMensaje(null);

    try {
      if (editandoCategoriaId) {
        await actualizarCategoria(editandoCategoriaId, { nombre: catNombre.trim(), activo: catActivo });
        setMensaje(`Categoría "${catNombre.trim()}" actualizada.`);
      } else {
        await crearCategoria({ nombre: catNombre.trim(), activo: catActivo });
        setMensaje(`Categoría "${catNombre.trim()}" creada.`);
      }
      limpiarFormCategoria();
      await cargarTodo();
    } catch (err: any) {
      setError(err?.message || 'No se pudo guardar la categoría');
    }
  }

  async function handleToggleCategoria(cat: CategoriaDTO) {
    setError(null);
    try {
      await actualizarCategoria(cat.idCategoria, { nombre: cat.nombre, activo: !cat.activo });
      setMensaje(`Categoría "${cat.nombre}" ${!cat.activo ? 'activada' : 'desactivada'}.`);
      await cargarTodo();
    } catch (err: any) {
      setError(err?.message || 'No se pudo actualizar la categoría');
    }
  }

  // ==================== HANDLERS MESAS ====================
  async function handleCrearMesa(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMensaje(null);
    try {
      await crearMesa({ numero: Number(mesaNumero), capacidad: Number(mesaCapacidad) });
      setMensaje(`Mesa #${mesaNumero} creada.`);
      setMesaNumero('');
      setMesaCapacidad('4');
      await cargarTodo();
    } catch (err: any) {
      setError(err?.message || 'No se pudo crear la mesa');
    }
  }

  async function handleEstadoMesa(mesa: MesaDTO, nuevoEstado: string) {
    setError(null);
    try {
      await cambiarEstadoMesa(mesa.idMesa, nuevoEstado);
      setMensaje(`Mesa ${mesa.numero} cambiada a "${nuevoEstado}".`);
      await cargarTodo();
    } catch (err: any) {
      setError(err?.message || 'No se pudo cambiar el estado de la mesa');
    }
  }

  const productosFiltrados = productos.filter((p) => {
    const matchTexto = !filtroProducto.trim() || p.nombre.toLowerCase().includes(filtroProducto.trim().toLowerCase());
    const matchCat = filtroCatProducto === 0 || p.idCategoria === filtroCatProducto;
    return matchTexto && matchCat;
  });

  if (cargando) {
    return <p style={{ color: 'var(--ink-soft)' }}>Cargando módulo de gerencia...</p>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', margin: 0, fontSize: '1.6rem' }}>
            Gerencia — Carta, Precios & Combos
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--ink-soft)' }}>
            {combos.length} combo(s) · {productos.length} producto(s) · {categorias.length} categoría(s)
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setMensaje(null);
            cargarTodo();
          }}
          style={{
            background: 'var(--white)',
            border: '1px solid var(--line)',
            borderRadius: '4px',
            padding: '6px 14px',
            fontWeight: 600,
            fontSize: '0.84rem',
            cursor: 'pointer',
          }}
        >
          Actualizar
        </button>
      </div>

      {/* Barra de pestañas */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        {[
          { id: 'combos', label: 'Combos' },
          { id: 'productos', label: 'Productos & Precios' },
          { id: 'categorias', label: 'Categorías' },
          { id: 'mesas', label: 'Mesas' },
          { id: 'reportes', label: 'Reportes & Bitácora' },
        ].map((item) => {
          const activa = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id as TabGerencia);
                setError(null);
                setMensaje(null);
              }}
              style={{
                background: activa ? 'var(--green)' : 'var(--white)',
                color: activa ? 'var(--white)' : 'var(--ink)',
                border: `1px solid ${activa ? 'var(--green)' : 'var(--line)'}`,
                borderRadius: '4px',
                padding: '8px 16px',
                fontWeight: 600,
                fontSize: '0.85rem',
                cursor: 'pointer',
              }}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {error && (
        <div style={{ background: '#fee2e2', border: '1px solid #ef4444', color: '#991b1b', padding: '10px 14px', borderRadius: '4px', fontSize: '0.86rem' }}>
          {error}
        </div>
      )}

      {mensaje && (
        <div style={{ background: 'var(--green-tint)', border: '1px solid var(--green)', color: 'var(--green-deep)', padding: '10px 14px', borderRadius: '4px', fontSize: '0.86rem' }}>
          {mensaje}
        </div>
      )}

      {/* ==================== PESTAÑA 1: COMBOS ==================== */}
      {tab === 'combos' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
          <form
            onSubmit={handleGuardarCombo}
            style={{
              background: 'var(--bg-panel)',
              border: '1px solid var(--line)',
              borderRadius: '6px',
              padding: '20px',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ fontFamily: 'var(--font-display)', margin: 0, fontSize: '1.15rem' }}>
                {editandoComboId ? `Editar Combo #${editandoComboId}` : 'Crear Nuevo Combo'}
              </h2>
              {editandoComboId && (
                <button type="button" onClick={limpiarFormCombo} style={{ background: 'var(--white)', border: '1px solid var(--line)', borderRadius: '4px', padding: '5px 10px', cursor: 'pointer', fontSize: '0.8rem' }}>
                  Cancelar edición
                </button>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: '4px' }}>Nombre del Combo *</label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Dúo Marino Caleta"
                  value={comboNombre}
                  onChange={(e) => setComboNombre(e.target.value)}
                  style={{ width: '100%', padding: '8px', border: '1px solid var(--line)', borderRadius: '4px', background: 'var(--white)', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: '4px' }}>Precio Combo (S/) *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.1"
                  required
                  placeholder="55.00"
                  value={comboPrecio}
                  onChange={(e) => setComboPrecio(e.target.value)}
                  style={{ width: '100%', padding: '8px', border: '1px solid var(--line)', borderRadius: '4px', background: 'var(--white)', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: '4px' }}>Vigencia Desde (opcional)</label>
                <input
                  type="date"
                  value={comboDesde}
                  onChange={(e) => setComboDesde(e.target.value)}
                  style={{ width: '100%', padding: '8px', border: '1px solid var(--line)', borderRadius: '4px', background: 'var(--white)', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: '4px' }}>Vigencia Hasta (opcional)</label>
                <input
                  type="date"
                  value={comboHasta}
                  onChange={(e) => setComboHasta(e.target.value)}
                  style={{ width: '100%', padding: '8px', border: '1px solid var(--line)', borderRadius: '4px', background: 'var(--white)', boxSizing: 'border-box' }}
                />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: '4px' }}>Descripción</label>
              <input
                type="text"
                placeholder="Detalle promocional que verá el cliente en la carta"
                value={comboDescripcion}
                onChange={(e) => setComboDescripcion(e.target.value)}
                style={{ width: '100%', padding: '8px', border: '1px solid var(--line)', borderRadius: '4px', background: 'var(--white)', boxSizing: 'border-box' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: '6px' }}>Platos incluidos en el combo:</label>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                <select
                  value={productoSeleccionadoCombo}
                  onChange={(e) => setProductoSeleccionadoCombo(Number(e.target.value))}
                  style={{ flex: 1, minWidth: '220px', padding: '8px', border: '1px solid var(--line)', borderRadius: '4px', background: 'var(--white)' }}
                >
                  {productos.map((p) => (
                    <option key={p.idProducto} value={p.idProducto}>
                      {p.nombre} (S/ {Number(p.precio).toFixed(2)})
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={cantidadProductoCombo}
                  onChange={(e) => setCantidadProductoCombo(Number(e.target.value))}
                  style={{ width: '70px', padding: '8px', border: '1px solid var(--line)', borderRadius: '4px', background: 'var(--white)' }}
                />
                <button
                  type="button"
                  onClick={agregarItemACombo}
                  style={{ background: 'var(--gold)', color: '#fff', border: 'none', borderRadius: '4px', padding: '8px 14px', fontWeight: 600, cursor: 'pointer', fontSize: '0.84rem' }}
                >
                  + Agregar plato
                </button>
              </div>

              {comboItems.length === 0 ? (
                <p style={{ fontSize: '0.8rem', color: 'var(--ink-faint)', margin: '8px 0 0' }}>
                  Aún no has agregado platos a este combo.
                </p>
              ) : (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '10px' }}>
                  {comboItems.map((it) => (
                    <span
                      key={it.idProducto}
                      style={{
                        background: 'var(--white)',
                        border: '1px solid var(--line)',
                        borderRadius: '999px',
                        padding: '4px 12px',
                        fontSize: '0.82rem',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '8px',
                      }}
                    >
                      <strong>{it.cantidad}x</strong> {it.nombreProducto}
                      <button
                        type="button"
                        onClick={() => quitarItemDeCombo(it.idProducto)}
                        style={{ background: 'none', border: 'none', color: '#b91c1c', fontWeight: 700, cursor: 'pointer', padding: 0 }}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', paddingTop: '6px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.84rem', cursor: 'pointer' }}>
                <input type="checkbox" checked={comboActivo} onChange={(e) => setComboActivo(e.target.checked)} />
                Combo activo en carta
              </label>

              <button
                type="submit"
                style={{ background: 'var(--green)', color: '#fff', border: 'none', borderRadius: '4px', padding: '9px 18px', fontWeight: 600, cursor: 'pointer', fontSize: '0.86rem' }}
              >
                {editandoComboId ? 'Guardar Cambios' : 'Crear Combo'}
              </button>
            </div>
          </form>

          {/* Listado de combos existentes */}
          <div style={{ overflowX: 'auto', background: 'var(--white)', border: '1px solid var(--line)', borderRadius: '4px' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ background: 'var(--bg-panel)', textAlign: 'left', borderBottom: '1px solid var(--line)' }}>
                  <th style={{ padding: '10px 12px' }}>Combo</th>
                  <th style={{ padding: '10px 12px' }}>Contenido</th>
                  <th style={{ padding: '10px 12px' }}>Vigencia</th>
                  <th style={{ padding: '10px 12px' }}>Precio</th>
                  <th style={{ padding: '10px 12px' }}>Estado</th>
                  <th style={{ padding: '10px 12px' }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {combos.map((c) => {
                  const items = obtenerItemsCombo(c);
                  return (
                    <tr key={c.idCombo} style={{ borderBottom: '1px solid var(--line)' }}>
                      <td style={{ padding: '10px 12px' }}>
                        <strong>{c.nombre}</strong>
                        {c.descripcion && <div style={{ fontSize: '0.78rem', color: 'var(--ink-soft)' }}>{c.descripcion}</div>}
                      </td>
                      <td style={{ padding: '10px 12px', fontSize: '0.8rem', color: 'var(--ink-soft)' }}>
                        {items.length > 0
                          ? items
                              .map(
                                (i) =>
                                  `${i.cantidad}x ${
                                    i.nombreProducto ||
                                    productos.find((p) => p.idProducto === i.idProducto)?.nombre ||
                                    `#${i.idProducto}`
                                  }`
                              )
                              .join(', ')
                          : '-'}
                      </td>
                      <td style={{ padding: '10px 12px', fontSize: '0.78rem', color: 'var(--ink-soft)' }}>
                        {aFechaInput(c.vigenteDesde ?? c.fechaInicio) || aFechaInput(c.vigenteHasta ?? c.fechaFin)
                          ? `${aFechaInput(c.vigenteDesde ?? c.fechaInicio) || '...'} → ${aFechaInput(c.vigenteHasta ?? c.fechaFin) || '...'}`
                          : 'Permanente'}
                      </td>
                      <td style={{ padding: '10px 12px', fontWeight: 700, color: 'var(--gold)' }}>
                        S/ {Number(c.precio).toFixed(2)}
                      </td>
                      <td style={{ padding: '10px 12px' }}>
                        <span style={{ fontSize: '0.74rem', fontWeight: 700, color: c.activo ? 'var(--green)' : '#991b1b' }}>
                          {c.activo ? 'ACTIVO' : 'INACTIVO'}
                        </span>
                      </td>
                      <td style={{ padding: '10px 12px', display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        <button type="button" onClick={() => iniciarEdicionCombo(c)} style={{ background: 'var(--bg-panel)', border: '1px solid var(--line)', borderRadius: '3px', padding: '4px 9px', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 600 }}>
                          Editar
                        </button>
                        <button type="button" onClick={() => handleCambiarPrecioCombo(c)} style={{ background: 'var(--white)', border: '1px solid var(--gold)', color: 'var(--gold)', borderRadius: '3px', padding: '4px 9px', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 600 }}>
                          Precio
                        </button>
                        <button type="button" onClick={() => handleToggleEstadoCombo(c)} style={{ background: 'transparent', border: '1px solid var(--line)', borderRadius: '3px', padding: '4px 9px', cursor: 'pointer', fontSize: '0.78rem' }}>
                          {c.activo ? 'Desactivar' : 'Activar'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== PESTAÑA 2: PRODUCTOS & PRECIOS ==================== */}
      {tab === 'productos' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <form
            onSubmit={handleGuardarProducto}
            style={{
              background: 'var(--bg-panel)',
              border: '1px solid var(--line)',
              borderRadius: '6px',
              padding: '18px',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ fontFamily: 'var(--font-display)', margin: 0, fontSize: '1.15rem' }}>
                {editandoProductoId ? `Editar Producto #${editandoProductoId}` : 'Nuevo Plato / Bebida'}
              </h2>
              {editandoProductoId && (
                <button type="button" onClick={limpiarFormProducto} style={{ background: 'var(--white)', border: '1px solid var(--line)', borderRadius: '4px', padding: '5px 10px', cursor: 'pointer', fontSize: '0.8rem' }}>
                  Cancelar edición
                </button>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: '4px' }}>Nombre *</label>
                <input
                  type="text"
                  required
                  value={prodNombre}
                  onChange={(e) => setProdNombre(e.target.value)}
                  placeholder="Ej. Ceviche Mixto"
                  style={{ width: '100%', padding: '8px', border: '1px solid var(--line)', borderRadius: '4px', background: 'var(--white)', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: '4px' }}>Precio (S/) *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.1"
                  required
                  value={prodPrecio}
                  onChange={(e) => setProdPrecio(e.target.value)}
                  placeholder="35.00"
                  style={{ width: '100%', padding: '8px', border: '1px solid var(--line)', borderRadius: '4px', background: 'var(--white)', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: '4px' }}>Categoría *</label>
                <select
                  value={prodCategoriaId}
                  onChange={(e) => setProdCategoriaId(Number(e.target.value))}
                  style={{ width: '100%', padding: '8px', border: '1px solid var(--line)', borderRadius: '4px', background: 'var(--white)' }}
                >
                  {categorias.map((c) => (
                    <option key={c.idCategoria} value={c.idCategoria}>
                      {c.nombre}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
              <input
                type="text"
                placeholder="Descripción corta (opcional)"
                value={prodDescripcion}
                onChange={(e) => setProdDescripcion(e.target.value)}
                style={{ flex: 1, minWidth: '220px', padding: '8px', border: '1px solid var(--line)', borderRadius: '4px', background: 'var(--white)' }}
              />
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.84rem' }}>
                <input type="checkbox" checked={prodActivo} onChange={(e) => setProdActivo(e.target.checked)} />
                Activo
              </label>
              <button type="submit" style={{ background: 'var(--green)', color: '#fff', border: 'none', borderRadius: '4px', padding: '9px 16px', fontWeight: 600, cursor: 'pointer' }}>
                {editandoProductoId ? 'Actualizar Producto' : 'Agregar Producto'}
              </button>
            </div>
          </form>

          {/* Filtros de tabla */}
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <input
              type="text"
              placeholder="Buscar producto..."
              value={filtroProducto}
              onChange={(e) => setFiltroProducto(e.target.value)}
              style={{ padding: '7px 10px', border: '1px solid var(--line)', borderRadius: '4px', background: 'var(--white)', minWidth: '220px' }}
            />
            <select
              value={filtroCatProducto}
              onChange={(e) => setFiltroCatProducto(Number(e.target.value))}
              style={{ padding: '7px 10px', border: '1px solid var(--line)', borderRadius: '4px', background: 'var(--white)' }}
            >
              <option value={0}>Todas las categorías</option>
              {categorias.map((c) => (
                <option key={c.idCategoria} value={c.idCategoria}>
                  {c.nombre}
                </option>
              ))}
            </select>
          </div>

          <div style={{ overflowX: 'auto', background: 'var(--white)', border: '1px solid var(--line)', borderRadius: '4px' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ background: 'var(--bg-panel)', textAlign: 'left', borderBottom: '1px solid var(--line)' }}>
                  <th style={{ padding: '10px 12px' }}>Producto</th>
                  <th style={{ padding: '10px 12px' }}>Categoría</th>
                  <th style={{ padding: '10px 12px' }}>Precio</th>
                  <th style={{ padding: '10px 12px' }}>Estado</th>
                  <th style={{ padding: '10px 12px' }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {productosFiltrados.map((p) => (
                  <tr key={p.idProducto} style={{ borderBottom: '1px solid var(--line)' }}>
                    <td style={{ padding: '9px 12px' }}>
                      <strong>{p.nombre}</strong>
                      {p.descripcion && <div style={{ fontSize: '0.78rem', color: 'var(--ink-soft)' }}>{p.descripcion}</div>}
                    </td>
                    <td style={{ padding: '9px 12px', color: 'var(--ink-soft)' }}>{p.nombreCategoria}</td>
                    <td style={{ padding: '9px 12px', fontWeight: 700, color: 'var(--gold)' }}>S/ {Number(p.precio).toFixed(2)}</td>
                    <td style={{ padding: '9px 12px' }}>
                      <span style={{ fontSize: '0.74rem', fontWeight: 700, color: p.activo ? 'var(--green)' : '#991b1b' }}>
                        {p.activo ? 'ACTIVO' : 'INACTIVO'}
                      </span>
                    </td>
                    <td style={{ padding: '9px 12px', display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      <button type="button" onClick={() => iniciarEdicionProducto(p)} style={{ background: 'var(--bg-panel)', border: '1px solid var(--line)', borderRadius: '3px', padding: '4px 9px', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 600 }}>
                        Editar
                      </button>
                      <button type="button" onClick={() => handleCambiarPrecioProducto(p)} style={{ background: 'var(--white)', border: '1px solid var(--gold)', color: 'var(--gold)', borderRadius: '3px', padding: '4px 9px', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 600 }}>
                        Cambiar Precio
                      </button>
                      <button type="button" onClick={() => handleToggleEstadoProducto(p)} style={{ background: 'transparent', border: '1px solid var(--line)', borderRadius: '3px', padding: '4px 9px', cursor: 'pointer', fontSize: '0.78rem' }}>
                        {p.activo ? 'Desactivar' : 'Activar'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== PESTAÑA 3: CATEGORÍAS ==================== */}
      {tab === 'categorias' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <form
            onSubmit={handleGuardarCategoria}
            style={{ background: 'var(--bg-panel)', border: '1px solid var(--line)', borderRadius: '6px', padding: '16px', display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}
          >
            <input
              type="text"
              required
              placeholder="Nombre de categoría"
              value={catNombre}
              onChange={(e) => setCatNombre(e.target.value)}
              style={{ flex: 1, minWidth: '200px', padding: '8px', border: '1px solid var(--line)', borderRadius: '4px', background: 'var(--white)' }}
            />
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.84rem' }}>
              <input type="checkbox" checked={catActivo} onChange={(e) => setCatActivo(e.target.checked)} />
              Activa
            </label>
            <button type="submit" style={{ background: 'var(--green)', color: '#fff', border: 'none', borderRadius: '4px', padding: '8px 16px', fontWeight: 600, cursor: 'pointer' }}>
              {editandoCategoriaId ? 'Actualizar' : 'Crear Categoría'}
            </button>
            {editandoCategoriaId && (
              <button type="button" onClick={limpiarFormCategoria} style={{ background: 'var(--white)', border: '1px solid var(--line)', borderRadius: '4px', padding: '8px 12px', cursor: 'pointer' }}>
                Cancelar
              </button>
            )}
          </form>

          <div style={{ overflowX: 'auto', background: 'var(--white)', border: '1px solid var(--line)', borderRadius: '4px' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ background: 'var(--bg-panel)', textAlign: 'left', borderBottom: '1px solid var(--line)' }}>
                  <th style={{ padding: '10px 12px' }}>#</th>
                  <th style={{ padding: '10px 12px' }}>Nombre</th>
                  <th style={{ padding: '10px 12px' }}>Estado</th>
                  <th style={{ padding: '10px 12px' }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {categorias.map((c) => (
                  <tr key={c.idCategoria} style={{ borderBottom: '1px solid var(--line)' }}>
                    <td style={{ padding: '9px 12px', fontWeight: 600 }}>{c.idCategoria}</td>
                    <td style={{ padding: '9px 12px', fontWeight: 600 }}>{c.nombre}</td>
                    <td style={{ padding: '9px 12px' }}>
                      <span style={{ fontSize: '0.74rem', fontWeight: 700, color: c.activo ? 'var(--green)' : '#991b1b' }}>
                        {c.activo ? 'ACTIVA' : 'INACTIVA'}
                      </span>
                    </td>
                    <td style={{ padding: '9px 12px', display: 'flex', gap: '6px' }}>
                      <button
                        type="button"
                        onClick={() => {
                          setEditandoCategoriaId(c.idCategoria);
                          setCatNombre(c.nombre);
                          setCatActivo(c.activo);
                        }}
                        style={{ background: 'var(--bg-panel)', border: '1px solid var(--line)', borderRadius: '3px', padding: '4px 9px', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 600 }}
                      >
                        Editar
                      </button>
                      <button type="button" onClick={() => handleToggleCategoria(c)} style={{ background: 'transparent', border: '1px solid var(--line)', borderRadius: '3px', padding: '4px 9px', cursor: 'pointer', fontSize: '0.78rem' }}>
                        {c.activo ? 'Desactivar' : 'Activar'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== PESTAÑA 4: MESAS ==================== */}
      {tab === 'mesas' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <form
            onSubmit={handleCrearMesa}
            style={{ background: 'var(--bg-panel)', border: '1px solid var(--line)', borderRadius: '6px', padding: '16px', display: 'flex', gap: '12px', alignItems: 'end', flexWrap: 'wrap' }}
          >
            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: '4px' }}>Número de Mesa *</label>
              <input
                type="number"
                min={1}
                required
                value={mesaNumero}
                onChange={(e) => setMesaNumero(e.target.value)}
                placeholder="Ej. 12"
                style={{ width: '120px', padding: '8px', border: '1px solid var(--line)', borderRadius: '4px', background: 'var(--white)' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: '4px' }}>Capacidad (personas) *</label>
              <input
                type="number"
                min={1}
                max={30}
                required
                value={mesaCapacidad}
                onChange={(e) => setMesaCapacidad(e.target.value)}
                style={{ width: '140px', padding: '8px', border: '1px solid var(--line)', borderRadius: '4px', background: 'var(--white)' }}
              />
            </div>
            <button type="submit" style={{ background: 'var(--green)', color: '#fff', border: 'none', borderRadius: '4px', padding: '9px 16px', fontWeight: 600, cursor: 'pointer' }}>
              Agregar Mesa
            </button>
          </form>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: '12px' }}>
            {mesas.map((m) => (
              <div key={m.idMesa} style={{ background: 'var(--white)', border: '1px solid var(--line)', borderRadius: '6px', padding: '14px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong>Mesa {m.numero}</strong>
                  <span style={{ fontSize: '0.74rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--green)' }}>
                    {m.estado}
                  </span>
                </div>
                <span style={{ fontSize: '0.8rem', color: 'var(--ink-soft)' }}>Capacidad: {m.capacidad} personas</span>
                <select
                  value={m.estado}
                  onChange={(e) => handleEstadoMesa(m, e.target.value)}
                  style={{ padding: '6px', border: '1px solid var(--line)', borderRadius: '4px', background: 'var(--bg-panel)', fontSize: '0.82rem' }}
                >
                  <option value="libre">Libre</option>
                  <option value="ocupada">Ocupada</option>
                  <option value="reservada">Reservada</option>
                  <option value="inactiva">Inactiva</option>
                </select>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================== PESTAÑA 5: REPORTES & BITÁCORA ==================== */}
      {tab === 'reportes' && <ReportesGerencia />}
    </div>
  );
}