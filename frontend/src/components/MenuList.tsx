import { useState, useEffect } from "react";
import type { CategoryItem, Dish } from "../types/menu";

interface MenuListProps {
  categories: CategoryItem[];
  dishes: Dish[];
  onAdd: (dish: Dish) => void;
}

export default function MenuList({ categories, dishes, onAdd }: MenuListProps) {
  const [activeCategory, setActiveCategory] = useState<string>(categories[0]?.id ?? "");

  useEffect(() => {
    if (categories.length > 0 && !categories.some((c) => c.id === activeCategory)) {
      setActiveCategory(categories[0].id);
    }
  }, [categories, activeCategory]);

  const currentCategory = categories.find((c) => c.id === activeCategory) ?? categories[0];
  const currentDishes = dishes.filter((d) => d.category === activeCategory);

  return (
    <div id="menu">
      <div className="tabs">
        {categories.map((cat) => (
          <button
            key={cat.id}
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

          {currentDishes.map((dish) => (
            <div className="dish" key={dish.id}>
              <div className="dish-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="var(--green)" strokeWidth="1.5">
                  <circle cx="12" cy="12" r="8" />
                </svg>
              </div>
              <div className="dish-info">
                <h3>{dish.name}</h3>
                <p>{dish.description}</p>
              </div>
              <div className="dish-buy">
                <span className="dish-price">S/ {dish.price.toFixed(2)}</span>
                <button
                  className="add-btn"
                  aria-label={`Agregar ${dish.name}`}
                  onClick={() => onAdd(dish)}
                >
                  +
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
