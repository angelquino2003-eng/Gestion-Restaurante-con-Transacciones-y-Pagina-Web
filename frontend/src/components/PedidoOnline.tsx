import { useState, useEffect, useCallback } from "react";
import MenuList from "./MenuList";
import CartSidebar from "./CartSidebar";
import { categories as fallbackCategories, dishes as fallbackDishes } from "../data/menuData";
import {
  getCategorias,
  getProductos,
  getCombos,
  getVentas,
  getMetodosPago,
  crearVenta,
  registrarPago,
  getSession,
  type VentaResponseDTO,
  type MetodoPagoDTO,
} from "../services/api";
import type { Cart, CategoryItem, Channel, Dish } from "../types/menu";

export default function PedidoOnline() {
  const [categories, setCategories] = useState<CategoryItem[]>(fallbackCategories);
  const [dishes, setDishes] = useState<Dish[]>(fallbackDishes);
  const [cart, setCart] = useState<Cart>({});
  const [channel, setChannel] = useState<Channel>("delivery");
  const [address, setAddress] = useState("");
  const [costoDelivery, setCostoDelivery] = useState(5);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  // Seguimiento de pedidos del cliente autenticado
  const [misPedidos, setMisPedidos] = useState<VentaResponseDTO[]>([]);
  const [metodosPago, setMetodosPago] = useState<MetodoPagoDTO[]>([]);
  const [pagoVentaId, setPagoVentaId] = useState<number | null>(null);
  const [idMetodoSeleccionado, setIdMetodoSeleccionado] = useState<number>(0);
  const [codigoOperacion, setCodigoOperacion] = useState("");

  const session = getSession();
  const esCliente = session?.rol === "CLIENTE";

  const cargarMisPedidos = useCallback(async () => {
    if (!esCliente) return;
    try {
      const [ventasData, metodosData] = await Promise.all([
        getVentas(),
        getMetodosPago().catch(() => []),
      ]);
      setMisPedidos(ventasData);
      const digitales = metodosData.filter((m) => !m.esEfectivo);
      setMetodosPago(digitales);
      if (digitales.length > 0 && idMetodoSeleccionado === 0) {
        setIdMetodoSeleccionado(digitales[0].idMetodo);
      }
    } catch {
      // Silencioso si expira sesión
    }
  }, [esCliente, idMetodoSeleccionado]);

  useEffect(() => {
    let active = true;

    async function loadMenu() {
      try {
        const [cats, prods, combos] = await Promise.all([
          getCategorias(),
          getProductos(),
          getCombos().catch(() => []),
        ]);
        if (!active || prods.length === 0) return;

        const catList: CategoryItem[] = cats.map((c) => ({
          id: String(c.idCategoria),
          label: c.nombre,
        }));

        const dishList: Dish[] = prods.map((p) => ({
          id: String(p.idProducto),
          idProducto: p.idProducto,
          name: p.nombre,
          description: p.descripcion || "",
          price: Number(p.precio),
          category: String(p.idCategoria),
        }));

        if (combos.length > 0) {
          catList.push({ id: "combos", label: "Combos" });
          combos.forEach((c) => {
            dishList.push({
              id: `combo-${c.idCombo}`,
              idProducto: c.idCombo,
              name: c.nombre,
              description: c.descripcion || "Combo especial de la casa",
              price: Number(c.precio),
              category: "combos",
            });
          });
        }

        setCategories(catList);
        setDishes(dishList);
      } catch {
        // Mantiene el catálogo local si el backend no responde
      }
    }

    loadMenu();
    cargarMisPedidos();
    return () => {
      active = false;
    };
  }, [cargarMisPedidos]);

  function handleAdd(dish: Dish) {
    setFeedback(null);
    setError(null);
    setCart((prev) => {
      const existing = prev[dish.id];
      return {
        ...prev,
        [dish.id]: existing
          ? { ...existing, qty: existing.qty + 1 }
          : { id: dish.id, idProducto: dish.idProducto, name: dish.name, price: dish.price, qty: 1 },
      };
    });
  }

  function handleRemove(dishId: string) {
    setFeedback(null);
    setCart((prev) => {
      const existing = prev[dishId];
      if (!existing) return prev;
      if (existing.qty <= 1) {
        const copy = { ...prev };
        delete copy[dishId];
        return copy;
      }
      return {
        ...prev,
        [dishId]: { ...existing, qty: existing.qty - 1 },
      };
    });
  }

  async function handleCheckout() {
    const items = Object.values(cart);
    if (items.length === 0) return;
    setError(null);
    setFeedback(null);

    if (!session) {
      window.location.href = "/login";
      return;
    }

    if (session.rol !== "CLIENTE") {
      setError("Estás conectado con una cuenta de personal. Para registrar pedidos de salón usa el Panel de Mesero.");
      return;
    }

    if (channel !== "delivery") {
      setChannel("delivery");
      setError("Los pedidos desde la web se procesan únicamente en modalidad Delivery. Ingresa tu dirección y confirma.");
      return;
    }

    const direccionLimpia = address.trim();
    if (!direccionLimpia) {
      setError("Ingresa tu dirección de entrega antes de confirmar el pedido.");
      return;
    }

    setEnviando(true);
    try {
      const detalles = items.map((item) =>
        item.id.startsWith("combo-")
          ? { idCombo: Number(item.id.replace("combo-", "")), cantidad: item.qty }
          : { idProducto: item.idProducto, cantidad: item.qty }
      );

      const venta = await crearVenta({
        tipoVenta: "delivery",
        costoDelivery,
        direccionEntrega: direccionLimpia,
        detalles,
      });

      setCart({});
      setFeedback(
        `¡Pedido #${venta.idVenta} enviado a cocina! Total: S/ ${Number(venta.total).toFixed(2)} (incluye delivery S/ ${Number(venta.costoDelivery).toFixed(2)}) para "${venta.direccionEntrega || direccionLimpia}".`
      );
      await cargarMisPedidos();
    } catch (err: any) {
      setError(err?.message || "No se pudo registrar tu pedido.");
    } finally {
      setEnviando(false);
    }
  }

  async function handleReportarPago(venta: VentaResponseDTO) {
    if (!idMetodoSeleccionado || !codigoOperacion.trim()) {
      setError("Selecciona el método digital e ingresa el número de operación.");
      return;
    }
    setError(null);
    try {
      await registrarPago({
        idVenta: venta.idVenta,
        idMetodo: idMetodoSeleccionado,
        monto: Number(venta.total),
        codigoOperacion: codigoOperacion.trim(),
        confirmar: false,
      });
      setCodigoOperacion("");
      setPagoVentaId(null);
      setFeedback(`Pago reportado para el pedido #${venta.idVenta}. Caja lo verificará en breve.`);
    } catch (err: any) {
      setError(err?.message || "No se pudo reportar el pago.");
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "36px" }}>
      <div className="layout">
        <MenuList categories={categories} dishes={dishes} onAdd={handleAdd} />
        <div>
          {!session && (
            <div
              style={{
                marginBottom: "12px",
                padding: "10px 12px",
                background: "var(--bg-panel)",
                border: "1px solid var(--line)",
                borderRadius: "var(--radius-s)",
                fontSize: "0.82rem",
                color: "var(--ink-soft)",
              }}
            >
              Para enviar tu pedido por delivery,{" "}
              <a href="/login" style={{ color: "var(--green)", fontWeight: 700 }}>
                inicia sesión con tu cuenta de cliente
              </a>
              .
            </div>
          )}

          {channel === "delivery" && (
            <div
              style={{
                marginBottom: "10px",
                padding: "8px 12px",
                background: "var(--white)",
                border: "1px solid var(--line)",
                borderRadius: "var(--radius-s)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                fontSize: "0.82rem",
              }}
            >
              <span>Tarifa de envío Delivery:</span>
              <strong style={{ color: "var(--gold)" }}>S/ {costoDelivery.toFixed(2)}</strong>
            </div>
          )}

          <CartSidebar
            cart={cart}
            channel={channel}
            onChannelChange={setChannel}
            address={address}
            onAddressChange={setAddress}
            onAdd={handleAdd}
            onRemove={handleRemove}
            onCheckout={handleCheckout}
          />

          {enviando && (
            <p style={{ marginTop: "10px", fontSize: "0.82rem", color: "var(--ink-soft)" }}>
              Enviando pedido a cocina...
            </p>
          )}

          {error && (
            <p
              style={{
                marginTop: "12px",
                padding: "10px 12px",
                background: "#fee2e2",
                border: "1px solid #ef4444",
                borderRadius: "var(--radius-s)",
                fontSize: "0.82rem",
                color: "#991b1b",
              }}
            >
              {error}
            </p>
          )}

          {feedback && (
            <p
              style={{
                marginTop: "12px",
                padding: "10px 12px",
                background: "var(--green-tint)",
                border: "1px solid var(--green)",
                borderRadius: "var(--radius-s)",
                fontSize: "0.82rem",
                color: "var(--green-deep)",
              }}
            >
              {feedback}
            </p>
          )}
        </div>
      </div>

      {esCliente && (
        <section
          id="mis-pedidos"
          style={{
            background: "var(--bg-panel)",
            border: "1px solid var(--line)",
            borderRadius: "6px",
            padding: "22px",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
            <h2 style={{ fontFamily: "var(--font-display)", margin: 0, fontSize: "1.3rem", color: "var(--green)" }}>
              Mis Pedidos
            </h2>
            <button
              type="button"
              onClick={cargarMisPedidos}
              style={{
                background: "var(--white)",
                border: "1px solid var(--line)",
                padding: "6px 12px",
                borderRadius: "4px",
                cursor: "pointer",
                fontSize: "0.8rem",
                fontWeight: 600,
              }}
            >
              Actualizar estado
            </button>
          </div>

          {misPedidos.length === 0 ? (
            <p style={{ color: "var(--ink-soft)", fontSize: "0.88rem", margin: 0 }}>
              Aún no tienes pedidos registrados con esta cuenta.
            </p>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(290px, 1fr))", gap: "14px" }}>
              {misPedidos.map((v) => {
                const activo = !["finalizada", "cancelado", "perdida"].includes(v.estado);
                return (
                  <div
                    key={v.idVenta}
                    style={{
                      background: "var(--white)",
                      border: "1px solid var(--line)",
                      borderRadius: "4px",
                      padding: "14px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "8px",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <strong>Pedido #{v.idVenta}</strong>
                      <span
                        style={{
                          fontSize: "0.72rem",
                          fontWeight: 700,
                          textTransform: "uppercase",
                          padding: "3px 8px",
                          borderRadius: "999px",
                          background: "var(--green-tint)",
                          color: "var(--green)",
                        }}
                      >
                        {v.estado.replace("_", " ")}
                      </span>
                    </div>
                    {v.direccionEntrega && (
                      <div style={{ fontSize: "0.8rem", color: "var(--ink)" }}>
                        <strong>Entrega:</strong> {v.direccionEntrega}
                      </div>
                    )}
                    <div style={{ fontSize: "0.82rem", color: "var(--ink-soft)" }}>
                      Ítems: {v.detalles.reduce((s, d) => s + d.cantidad, 0)} · Delivery: S/{" "}
                      {Number(v.costoDelivery).toFixed(2)}
                    </div>
                    <div style={{ fontWeight: 700, color: "var(--gold)", fontSize: "0.95rem" }}>
                      Total: S/ {Number(v.total).toFixed(2)}
                    </div>

                    {activo && metodosPago.length > 0 && (
                      <>
                        {pagoVentaId === v.idVenta ? (
                          <div style={{ display: "flex", flexDirection: "column", gap: "6px", marginTop: "6px", borderTop: "1px dashed var(--line)", paddingTop: "8px" }}>
                            <select
                              value={idMetodoSeleccionado}
                              onChange={(e) => setIdMetodoSeleccionado(Number(e.target.value))}
                              style={{ padding: "6px", border: "1px solid var(--line)", borderRadius: "4px", fontSize: "0.82rem" }}
                            >
                              {metodosPago.map((m) => (
                                <option key={m.idMetodo} value={m.idMetodo}>
                                  {m.nombre}
                                </option>
                              ))}
                            </select>
                            <input
                              type="text"
                              placeholder="N° de operación Yape / Plin"
                              value={codigoOperacion}
                              onChange={(e) => setCodigoOperacion(e.target.value)}
                              style={{ padding: "6px 8px", border: "1px solid var(--line)", borderRadius: "4px", fontSize: "0.82rem" }}
                            />
                            <div style={{ display: "flex", gap: "6px" }}>
                              <button
                                type="button"
                                onClick={() => handleReportarPago(v)}
                                style={{ flex: 1, background: "var(--green)", color: "#fff", border: "none", borderRadius: "4px", padding: "6px", fontSize: "0.78rem", fontWeight: 600, cursor: "pointer" }}
                              >
                                Enviar código
                              </button>
                              <button
                                type="button"
                                onClick={() => setPagoVentaId(null)}
                                style={{ background: "transparent", border: "1px solid var(--line)", borderRadius: "4px", padding: "6px 10px", fontSize: "0.78rem", cursor: "pointer" }}
                              >
                                Cerrar
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setPagoVentaId(v.idVenta)}
                            style={{ marginTop: "4px", background: "var(--bg-panel)", border: "1px solid var(--line)", borderRadius: "4px", padding: "6px", fontSize: "0.78rem", fontWeight: 600, cursor: "pointer" }}
                          >
                            Reportar pago Yape / Plin
                          </button>
                        )}
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}