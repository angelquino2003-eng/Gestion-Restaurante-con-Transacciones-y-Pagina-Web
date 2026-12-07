export type Category = string;

export type Channel = "presencial" | "delivery";

export interface CategoryItem {
  id: string;
  label: string;
  note?: string;
}

export interface Dish {
  id: string;
  idProducto?: number;
  name: string;
  description: string;
  price: number;
  category: Category;
}

export interface CartItem {
  id: string;
  idProducto?: number;
  name: string;
  price: number;
  qty: number;
}

export type Cart = Record<string, CartItem>;
