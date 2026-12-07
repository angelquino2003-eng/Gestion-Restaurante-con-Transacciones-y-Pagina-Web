const API_BASE = import.meta.env.PUBLIC_API_URL ?? "/api";

export interface SessionData {
  token: string;
  tipo: string;
  username: string;
  rol: string;
}

export interface CategoriaDTO {
  idCategoria: number;
  nombre: string;
  activo: boolean;
}

export interface ProductoDTO {
  idProducto: number;
  nombre: string;
  descripcion: string;
  precio: number;
  activo: boolean;
  idCategoria: number;
  nombreCategoria: string;
}

export interface MesaDTO {
  idMesa: number;
  numero: number;
  capacidad: number;
  estado: "libre" | "ocupada" | "reservada" | "inactiva";
}

export interface PedidoCocinaDTO {
  idVenta: number;
  tipoVenta: string;
  mesa: number | null;
  estado: string;
  fecha: string;
  pedido: string;
}

export interface PedidoListoDTO {
  idVenta: number;
  tipoVenta: string;
  mesa: number | null;
  mesero: string | null;
  horaListo: string | null;
}

export interface DetalleVentaRequest {
  idProducto?: number;
  idCombo?: number;
  cantidad: number;
  precioUnitario: number;
}

export interface VentaRequest {
  tipoVenta: "presencial" | "delivery";
  idMesa?: number;
  idEmpleado?: number;
  idCaja?: number;
  idCliente?: number;
  costoDelivery?: number;
  detalles: DetalleVentaRequest[];
}

export interface DetalleVentaDTO {
  idDetalle: number;
  idProducto: number | null;
  idCombo: number | null;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}

export interface VentaResponseDTO {
  idVenta: number;
  tipoVenta: string;
  idMesa: number | null;
  idCliente: number | null;
  idEmpleado: number | null;
  idCaja: number | null;
  fechaCreacion: string;
  estado: string;
  montoItems: number;
  descuento: number;
  costoDelivery: number;
  baseImponible: number;
  igv: number;
  total: number;
  detalles: DetalleVentaDTO[];
}

export interface ResumenCajaDTO {
  idCaja: number;
  cajero: string;
  estado: string;
  fechaApertura: string;
  fechaCierre: string | null;
  montoInicial: number;
  efectivoCobrado: number;
  montoEsperado: number | null;
  montoFinal: number | null;
  diferencia: number | null;
}

export function getSession(): SessionData | null {
  if (typeof window === "undefined") return null;
  const token = localStorage.getItem("token");
  const username = localStorage.getItem("username");
  const rol = localStorage.getItem("rol");
  if (!token || !username || !rol) return null;
  return { token, tipo: "Bearer", username, rol };
}

export function saveSession(data: SessionData) {
  localStorage.setItem("token", data.token);
  localStorage.setItem("username", data.username);
  localStorage.setItem("rol", data.rol);
}

export function clearSession() {
  localStorage.removeItem("token");
  localStorage.removeItem("username");
  localStorage.removeItem("rol");
}

function authHeaders(): Record<string, string> {
  const session = getSession();
  return session ? { Authorization: `Bearer ${session.token}` } : {};
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...authHeaders(),
      ...(options.headers ?? {}),
    },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => null);
    const msg = body?.message || body?.detail || `Error ${res.status}`;
    throw new Error(msg);
  }

  return res.json();
}

export async function login(username: string, password: string): Promise<SessionData> {
  const data = await request<SessionData>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });
  saveSession(data);
  return data;
}

export function getCategorias() {
  return request<CategoriaDTO[]>("/categorias");
}

export function getProductos() {
  return request<ProductoDTO[]>("/productos");
}

export function getMesas() {
  return request<MesaDTO[]>("/mesas");
}

export function getVentas() {
  return request<VentaResponseDTO[]>("/ventas");
}

export function crearVenta(payload: VentaRequest) {
  return request<VentaResponseDTO>("/ventas", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function cambiarEstadoVenta(idVenta: number, estado: string, motivoCancelacion?: string) {
  return request<VentaResponseDTO>(`/ventas/${idVenta}/estado`, {
    method: "PATCH",
    body: JSON.stringify({
      estado,
      ...(motivoCancelacion ? { motivoCancelacion } : {}),
    }),
  });
}

export function getPedidosCocina() {
  return request<PedidoCocinaDTO[]>("/operacion/cocina");
}

export function actualizarEstadoCocina(idVenta: number, estado: string) {
  return request<{ idVenta: number; estado: string }>(`/operacion/cocina/${idVenta}/estado`, {
    method: "PATCH",
    body: JSON.stringify({ estado }),
  });
}

export function getPedidosListos(tipoVenta?: string) {
  const query = tipoVenta ? `?tipoVenta=${encodeURIComponent(tipoVenta)}` : "";
  return request<PedidoListoDTO[]>(`/operacion/pedidos-listos${query}`);
}

export function getResumenCajas(estado?: string) {
  const query = estado ? `?estado=${encodeURIComponent(estado)}` : "";
  return request<ResumenCajaDTO[]>(`/reportes/cajas${query}`);
}
