import { useState, useEffect } from "react";
import MenuList from "./MenuList";
import CartSidebar from "./CartSidebar";
import { categories as fallbackCategories, dishes as fallbackDishes } from "../data/menuData";
import { getCategorias, getProductos } from "../services/api";
import type { Cart, CategoryItem, Channel, Dish } from "../types/menu";

export default function PedidoOnline() {
  const [categories, setCategories] = useState<CategoryItem[]>(fallbackCategories);
  const [dishes, setDishes] = useState<Dish[]>(fallbackDishes);
  const [cart, setCart] = useState<Cart>({});
  const [channel, setChannel] = useState<Channel>("presencial");
  const [address, setAddress] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadMenu() {
      try {
        const [cats, prods] = await Promise.all([getCategorias(), getProductos()]);
        if (!active || prods.length === 0) return;

        setCategories(
          cats.map((c) => ({
            id: String(c.idCategoria),
            label: c.nombre,
          }))
        );
        setDishes(
          prods.map((p) => ({
            id: String(p.idProducto),
            idProducto: p.idProducto,
            name: p.nombre,
            description: p.descripcion || "",
            price: Number(p.precio),
            category: String(p.idCategoria),
          }))
        );
      } catch {
        // Si el backend pide autenticación o no está disponible, se mantiene el catálogo local
      }
    }

    loadMenu();
    return () => {
      active = false;
    };
  }, []);

  function handleAdd(dish: Dish) {
    setFeedback(null);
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

  function handleCheckout() {
    const items = Object.values(cart);
    if (items.length === 0) return;

    const totalItems = items.reduce((s, i) => s + i.qty, 0);
    setFeedback(
      channel === "delivery"
        ? `Pedido de ${totalItems} plato(s) listo para delivery a "${address}". Para enviarlo al sistema, el backend debe habilitar pedidos de clientes.`
        : `Pedido de ${totalItems} plato(s) listo para recojo en salón. Para registrarlo en caja, acércate al mostrador o inicia sesión como personal.`
    );
  }

  return (
    <div className="layout">
      <MenuList categories={categories} dishes={dishes} onAdd={handleAdd} />
      <div>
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
  );
}
