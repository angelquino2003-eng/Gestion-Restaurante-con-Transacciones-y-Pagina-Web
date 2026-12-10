import { useState, useEffect } from "react";
import type { CategoryItem, Dish } from "../types/menu";
import { obtenerImagenPlato, FALLBACK_PLATO_SVG } from "../utils/imagenesPlatos";

interface MenuListProps {
  categories: CategoryItem[];
  dishes: Dish[];
  onAdd: (dish: Dish) => void;
}

export default function MenuList({ categories, dishes, onAdd }: MenuListProps) {
  const [activeCategory, setActiveCategory] = useState<string>(categories[0]?.id ?? "");
  const [platoPreview, setPlatoPreview] = useState<Dish | null>(null);

  useEffect(() => {
    if (categories.length > 0 && !categories.some((c) => c.id === activeCategory)) {
      setActiveCategory(categories[0].id);
    }
  }, [categories, activeCategory]);

  const currentCategory = categories.find((c) => c.id === activeCategory) ?? categories[0];
  const currentDishes = dishes.filter((d) => d.category === activeCategory);

  function fotoDePlato(dish: Dish, categoriaLabel?: string): string {
    return obtenerImagenPlato({
      nombre: dish.name,
      categoria: categoriaLabel ?? currentCategory?.label ?? dish.category,
      imagenUrl: (dish as any).imagenUrl ?? (dish as any).image,
      esCombo:
        dish.category?.toLowerCase().includes("combo") ||
        currentCategory?.id?.toLowerCase().includes("combo"),
    });
  }

  return (
    <div id="menu">
      {/* Corrige las columnas de .dish para que la foto nunca se monte sobre el texto */}
      <style>{`
        #menu .dish.dish-con-foto {
          display: grid !important;
          grid-template-columns: 112px minmax(0, 1fr) auto !important;
          align-items: center !important;
          gap: 16px !important;
        }
        #menu .dish.dish-con-foto .dish-info {
          min-width: 0 !important;
          padding-right: 8px;
        }
        #menu .dish.dish-con-foto .dish-thumb-btn {
          width: 112px;
          height: 86px;
          padding: 0;
          border: 1px solid var(--line);
          border-radius: 8px;
          overflow: hidden;
          background: var(--bg-panel);
          cursor: zoom-in;
          display: block;
        }
        #menu .dish.dish-con-foto .dish-thumb-btn img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
          transition: transform 0.25s ease;
        }
        #menu .dish.dish-con-foto .dish-thumb-btn:hover img {
          transform: scale(1.06);
        }
        @media (max-width: 560px) {
          #menu .dish.dish-con-foto {
            grid-template-columns: 84px minmax(0, 1fr) auto !important;
            gap: 12px !important;
          }
          #menu .dish.dish-con-foto .dish-thumb-btn {
            width: 84px;
            height: 72px;
          }
        }
      `}</style>

      <div className="tabs">
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            className={cat.id === activeCategory ? "on" : ""}
            onClick={() => setActiveCategory(cat.id)}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {currentCategory && (
        <div className="menu-section">
          <h2>{currentCategory.label}</h2>
          {currentCategory.note && <p className="section-note">{currentCategory.note}</p>}

          {currentDishes.map((dish) => {
            const imgSrc = fotoDePlato(dish, currentCategory.label);
            return (
              <div className="dish dish-con-foto" key={dish.id}>
                <button
                  type="button"
                  className="dish-thumb-btn"
                  onClick={() => setPlatoPreview(dish)}
                  title={`Ampliar foto de ${dish.name}`}
                >
                  <img
                    src={imgSrc}
                    alt={dish.name}
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = FALLBACK_PLATO_SVG;
                    }}
                  />
                </button>

                <div className="dish-info">
                  <h3>{dish.name}</h3>
                  <p>{dish.description}</p>
                </div>

                <div className="dish-buy">
                  <span className="dish-price">S/ {dish.price.toFixed(2)}</span>
                  <button
                    type="button"
                    className="add-btn"
                    aria-label={`Agregar ${dish.name}`}
                    onClick={() => onAdd(dish)}
                  >
                    +
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal al hacer clic en la foto del plato */}
      {platoPreview && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="preview-dish-title"
          onClick={() => setPlatoPreview(null)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(17, 24, 21, 0.65)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
            zIndex: 9999,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "460px",
              background: "var(--white)",
              borderRadius: "10px",
              overflow: "hidden",
              border: "1px solid var(--line)",
              boxShadow: "0 20px 45px rgba(0, 0, 0, 0.25)",
            }}
          >
            <div style={{ position: "relative", width: "100%", height: "250px", background: "var(--bg-panel)" }}>
              <img
                src={fotoDePlato(platoPreview)}
                alt={platoPreview.name}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = FALLBACK_PLATO_SVG;
                }}
                style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
              />
              <button
                type="button"
                onClick={() => setPlatoPreview(null)}
                aria-label="Cerrar vista previa"
                style={{
                  position: "absolute",
                  top: "12px",
                  right: "12px",
                  width: "34px",
                  height: "34px",
                  borderRadius: "50%",
                  border: "none",
                  background: "rgba(255, 255, 255, 0.92)",
                  color: "var(--ink)",
                  fontWeight: 700,
                  fontSize: "1rem",
                  cursor: "pointer",
                }}
              >
                ✕
              </button>
            </div>

            <div style={{ padding: "20px", display: "flex", flexDirection: "column", gap: "10px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px" }}>
                <h3
                  id="preview-dish-title"
                  style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: "1.3rem", color: "var(--green)" }}
                >
                  {platoPreview.name}
                </h3>
                <strong style={{ fontSize: "1.15rem", color: "var(--gold)", whiteSpace: "nowrap" }}>
                  S/ {platoPreview.price.toFixed(2)}
                </strong>
              </div>

              {platoPreview.description && (
                <p style={{ margin: 0, fontSize: "0.9rem", lineHeight: 1.55, color: "var(--ink-soft)" }}>
                  {platoPreview.description}
                </p>
              )}

              <button
                type="button"
                onClick={() => {
                  onAdd(platoPreview);
                  setPlatoPreview(null);
                }}
                style={{
                  marginTop: "8px",
                  width: "100%",
                  padding: "11px 16px",
                  background: "var(--green)",
                  color: "var(--white)",
                  border: "none",
                  borderRadius: "6px",
                  fontWeight: 600,
                  fontSize: "0.92rem",
                  cursor: "pointer",
                }}
              >
                Agregar al pedido · S/ {platoPreview.price.toFixed(2)}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}