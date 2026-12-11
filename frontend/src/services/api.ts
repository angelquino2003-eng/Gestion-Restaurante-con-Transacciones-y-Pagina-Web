const API_BASE = import.meta.env.PUBLIC_API_URL ?? "/api";

export interface SessionData {
  token: string;
  tipo: string;
  username: string;
  rol: string;
}

export interface TokenClaims {
  sub?: string;
  idEmpleado?: number;
  id_empleado?: number;
  idCliente?: number;
  id_cliente?: number;
  rol?: string;
  roles?: string[] | string;
  authorities?: string[] | string;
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

export interface ComboItemDTO {
  idProducto: number;
  nombreProducto?: string;
  cantidad: number;
}

export interface ComboDTO {
  idCombo: number;
  nombre: string;
  descripcion?: string;
  precio: number;
  activo: boolean;
  vigenteDesde?: string | null;
  vigenteHasta?: string | null;
  fechaInicio?: string | null;
  fechaFin?: string | null;
  items?: ComboItemDTO[];
  productos?: ComboItemDTO[];
  detalles?: ComboItemDTO[];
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
  precioUnitario?: number;
}

export interface VentaRequest {
  tipoVenta: "presencial" | "delivery";
  idMesa?: number;
  idEmpleado?: number;
  idCaja?: number;
  idCliente?: number;
  costoDelivery?: number;
  direccionEntrega?: string | null;
  referenciaEntrega?: string | null;
  descuento?: number;
  motivoDescuento?: string;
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
  direccionEntrega?: string | null;
  referenciaEntrega?: string | null;
  baseImponible: number;
  igv: number;
  total: number;
  detalles: DetalleVentaDTO[];
}

export interface ClienteDTO {
  idCliente: number;
  tipoCliente: "natural" | "empresa";
  nombre: string;
  tipoDocumento?: string | null;
  numeroDocumento?: string | null;
  contacto?: string | null;
  telefono?: string | null;
  email?: string | null;
  direccionDefault?: string | null;
  fechaRegistro?: string;
}

export interface ActualizarClienteRequest {
  tipoCliente?: "natural" | "empresa";
  nombre?: string;
  tipoDocumento?: string | null;
  numeroDocumento?: string | null;
  contacto?: string | null;
  telefono?: string | null;
  email?: string | null;
  direccionDefault?: string | null;
}

export interface CajaDTO {
  idCaja: number;
  idEmpleado: number;
  estado: "abierta" | "cerrada";
  fechaApertura: string;
  fechaCierre: string | null;
  montoInicial: number;
  efectivoCobrado: number;
  montoEsperado: number | null;
  montoFinal: number | null;
  diferencia: number | null;
  observaciones: string | null;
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

export interface VentaDiariaDTO {
  dia: string | number[];
  tipoVenta: string;
  numVentas: number;
  baseImponible: number;
  igv: number;
  total: number;
}

export interface IncidenteAbiertoDTO {
  idIncidente: number;
  tipo: string;
  fechaIncidente: string | number[];
  montoPerdida: number | null;
  estado: string;
  reportadoPor: string;
  empleadoInvolucrado: string | null;
  idVenta: number | null;
  idCaja: number | null;
  descripcion: string;
}

export interface TopVendidoDTO {
  tipoItem: string;
  idItem: number;
  nombre: string;
  categoria: string;
  unidadesVendidas: number;
  totalRecaudado: number;
}

export interface BitacoraDTO {
  idBitacora: number;
  idEmpleado: number;
  empleado: string;
  idVenta: number | null;
  tipoAccion: string;
  descripcion: string;
  fecha: string | number[];
}

export interface MetodoPagoDTO {
  idMetodo: number;
  nombre: string;
  esEfectivo: boolean;
  activo: boolean;
}

export interface PagoDTO {
  idPago: number;
  idVenta: number;
  idMetodo: number;
  nombreMetodo: string;
  esEfectivo: boolean;
  idCaja: number | null;
  monto: number;
  montoRecibido: number | null;
  vuelto: number;
  estado: "pendiente" | "confirmado" | "rechazado" | "reembolsado";
  codigoOperacion: string | null;
  motivoRechazo: string | null;
  idEmpleado: number | null;
  fechaPago: string;
  fechaRevision: string | null;
}

export interface ResumenPagosVentaDTO {
  idVenta: number;
  estadoVenta: string;
  totalVenta: number;
  totalPagado: number;
  saldoPendiente: number;
  pagadoCompleto: boolean;
  pagos: PagoDTO[];
}

export interface RegistrarPagoRequest {
  idVenta: number;
  idMetodo: number;
  idCaja?: number;
  idEmpleado?: number;
  monto: number;
  montoRecibido?: number;
  codigoOperacion?: string;
  confirmar?: boolean;
}

export interface ComprobanteDTO {
  idComprobante: number;
  idVenta: number;
  tipoComprobante: "boleta" | "factura";
  idSerie: number;
  serie: string;
  numero: number;
  numeroFormateado: string;
  fechaEmision: string;
  receptorDocumento: string | null;
  receptorNombre: string | null;
  tasaIgv: number;
  baseImponible: number;
  igv: number;
  total: number;
  estado: "emitido" | "anulado";
  motivoAnulacion: string | null;
  idEmpleado: number;
}

export interface EmitirComprobanteRequest {
  idVenta: number;
  tipoComprobante: "boleta" | "factura";
  idEmpleado?: number;
  receptorDocumento?: string;
  receptorNombre?: string;
}

export interface CategoriaRequest {
  nombre: string;
  activo?: boolean;
}

export interface ProductoRequest {
  nombre: string;
  descripcion?: string;
  precio: number;
  idCategoria: number;
  activo?: boolean;
}

export interface ComboRequest {
  nombre: string;
  descripcion?: string;
  precio: number;
  activo?: boolean;
  vigenteDesde?: string | null;
  vigenteHasta?: string | null;
  items: { idProducto: number; cantidad: number }[];
}

export function getSession(): SessionData | null {
  if (typeof window === "undefined") return null;
  const token = localStorage.getItem("token");
  const username = localStorage.getItem("username");
  const rol = localStorage.getItem("rol");
  if (!token || !username || !rol) return null;
  return { token, tipo: "Bearer", username, rol };
}

export function getTokenClaims(): TokenClaims | null {
  const session = getSession();
  if (!session) return null;
  try {
    const payload = session.token.split(".")[1];
    if (!payload) return null;
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(base64));
  } catch {
    return null;
  }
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
    const detalleCampos =
      body?.errors || body?.errores || body?.fieldErrors
        ? " → " + JSON.stringify(body.errors || body.errores || body.fieldErrors)
        : "";
    const msg = (body?.message || body?.detail || `Error ${res.status}`) + detalleCampos;
    throw new Error(msg);
  }

  if (res.status === 204) return undefined as T;
  return res.json();
}

// --- Auth ---
export async function login(username: string, password: string): Promise<SessionData> {
  const data = await request<SessionData>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });
  saveSession(data);
  return data;
}

export interface RegisterClienteRequest {
  nombre: string;
  telefono: string;
  direccionDefault: string;
  email: string;
  username: string;
  password: string;
}

export async function registerCliente(payload: RegisterClienteRequest): Promise<SessionData> {
  const data = await request<SessionData>("/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  if (data?.token) {
    saveSession(data);
  }
  return data;
}

// --- Clientes ---
export function getClientePorId(idCliente: number) {
  return request<ClienteDTO>(`/clientes/${idCliente}`);
}

export function actualizarCliente(idCliente: number, payload: ActualizarClienteRequest) {
  return request<ClienteDTO>(`/clientes/${idCliente}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

// --- Catálogo & Mesas ---
export function getCategorias() {
  return request<CategoriaDTO[]>("/categorias");
}

export function getProductos() {
  return request<ProductoDTO[]>("/productos");
}

export function getCombos() {
  return request<ComboDTO[]>("/combos");
}

export function getMesas() {
  return request<MesaDTO[]>("/mesas");
}

// --- Ventas ---
export function getVentas() {
  return request<VentaResponseDTO[]>("/ventas");
}

export function crearVenta(payload: VentaRequest) {
  return request<VentaResponseDTO>("/ventas", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function agregarDetallesVenta(
  idVenta: number,
  detalles: { idProducto?: number; idCombo?: number; cantidad: number; precioUnitario?: number }[]
) {
  return request<VentaResponseDTO>(`/ventas/${idVenta}/detalles`, {
    method: "POST",
    body: JSON.stringify(detalles),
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

// --- Operación / Cocina ---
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

// --- Cajas ---
export function getCajas() {
  return request<CajaDTO[]>("/cajas");
}

export function getResumenCajas(estado?: string) {
  const query = estado ? `?estado=${encodeURIComponent(estado)}` : "";
  return request<ResumenCajaDTO[]>(`/reportes/cajas${query}`);
}

export function abrirCaja(payload: { idEmpleado?: number; montoInicial: number; observaciones?: string }) {
  return request<CajaDTO>("/cajas/abrir", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function cerrarCaja(idCaja: number, payload: { montoFinal: number; observaciones?: string }) {
  return request<CajaDTO>(`/cajas/${idCaja}/cerrar`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

// --- Reportes & Auditoría (Gerencia) ---
export function getVentasDiarias(desde?: string, hasta?: string) {
  const params = new URLSearchParams();
  if (desde) params.set("desde", desde);
  if (hasta) params.set("hasta", hasta);
  const qs = params.toString();
  return request<VentaDiariaDTO[]>(`/reportes/ventas-diarias${qs ? `?${qs}` : ""}`);
}

export function getIncidentesAbiertos() {
  return request<IncidenteAbiertoDTO[]>("/reportes/incidentes-abiertos");
}

export function getTopVendidos(desde?: string, hasta?: string, limite = 15) {
  const params = new URLSearchParams({ limite: String(limite) });
  if (desde) params.set("desde", desde);
  if (hasta) params.set("hasta", hasta);
  return request<TopVendidoDTO[]>(`/reportes/top-vendidos?${params.toString()}`);
}

export function getBitacora(params?: { tipoAccion?: string; desde?: string; hasta?: string; limite?: number }) {
  const search = new URLSearchParams();
  if (params?.tipoAccion) search.set("tipoAccion", params.tipoAccion);
  if (params?.desde) search.set("desde", params.desde);
  if (params?.hasta) search.set("hasta", params.hasta);
  if (params?.limite) search.set("limite", String(params.limite));
  const qs = search.toString();
  return request<BitacoraDTO[]>(`/reportes/bitacora${qs ? `?${qs}` : ""}`);
}

// --- Métodos de Pago & Pagos ---
export function getMetodosPago() {
  return request<MetodoPagoDTO[]>("/metodos-pago");
}

export function getPagos(params?: { idVenta?: number; idCaja?: number; estado?: string }) {
  const search = new URLSearchParams();
  if (params?.idVenta != null) search.set("idVenta", String(params.idVenta));
  if (params?.idCaja != null) search.set("idCaja", String(params.idCaja));
  if (params?.estado) search.set("estado", params.estado);
  const qs = search.toString();
  return request<PagoDTO[]>(`/pagos${qs ? `?${qs}` : ""}`);
}

export function getResumenPagosVenta(idVenta: number) {
  return request<ResumenPagosVentaDTO>(`/pagos/venta/${idVenta}`);
}

export function registrarPago(payload: RegistrarPagoRequest) {
  return request<PagoDTO>("/pagos", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function confirmarPago(idPago: number, payload?: { idCaja?: number; idEmpleado?: number }) {
  return request<PagoDTO>(`/pagos/${idPago}/confirmar`, {
    method: "PATCH",
    body: JSON.stringify(payload ?? {}),
  });
}

export function rechazarPago(idPago: number, motivoRechazo: string, idEmpleado?: number) {
  return request<PagoDTO>(`/pagos/${idPago}/rechazar`, {
    method: "PATCH",
    body: JSON.stringify({ motivoRechazo, ...(idEmpleado ? { idEmpleado } : {}) }),
  });
}

// --- Comprobantes ---
export function getComprobantePorVenta(idVenta: number) {
  return request<ComprobanteDTO>(`/comprobantes/venta/${idVenta}`);
}

export function emitirComprobante(payload: EmitirComprobanteRequest) {
  return request<ComprobanteDTO>("/comprobantes", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

// --- CRUD Gerencia: Categorías ---
export function crearCategoria(payload: CategoriaRequest) {
  return request<CategoriaDTO>("/categorias", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function actualizarCategoria(idCategoria: number, payload: CategoriaRequest) {
  return request<CategoriaDTO>(`/categorias/${idCategoria}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

// --- CRUD Gerencia: Productos ---
export function crearProducto(payload: ProductoRequest) {
  return request<ProductoDTO>("/productos", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function actualizarProducto(idProducto: number, payload: ProductoRequest) {
  return request<ProductoDTO>(`/productos/${idProducto}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function cambiarPrecioProducto(producto: ProductoDTO, nuevoPrecio: number) {
  try {
    return await request<ProductoDTO>(`/productos/${producto.idProducto}/precio`, {
      method: "PATCH",
      body: JSON.stringify({ precio: nuevoPrecio }),
    });
  } catch {
    return actualizarProducto(producto.idProducto, {
      nombre: producto.nombre,
      descripcion: producto.descripcion,
      precio: nuevoPrecio,
      idCategoria: producto.idCategoria,
      activo: producto.activo,
    });
  }
}

export async function cambiarEstadoProducto(producto: ProductoDTO, activo: boolean) {
  try {
    return await request<ProductoDTO>(`/productos/${producto.idProducto}/estado`, {
      method: "PATCH",
      body: JSON.stringify({ activo }),
    });
  } catch {
    return actualizarProducto(producto.idProducto, {
      nombre: producto.nombre,
      descripcion: producto.descripcion,
      precio: Number(producto.precio),
      idCategoria: producto.idCategoria,
      activo,
    });
  }
}

// --- CRUD Gerencia: Combos ---
export function crearCombo(payload: ComboRequest) {
  return request<ComboDTO>("/combos", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function actualizarCombo(idCombo: number, payload: ComboRequest) {
  return request<ComboDTO>(`/combos/${idCombo}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function cambiarPrecioCombo(idCombo: number, precio: number) {
  return request<ComboDTO>(`/combos/${idCombo}/precio`, {
    method: "PATCH",
    body: JSON.stringify({ precio }),
  });
}

export function cambiarEstadoCombo(idCombo: number, activo: boolean) {
  return request<ComboDTO>(`/combos/${idCombo}/estado?activo=${activo}`, {
    method: "PATCH",
  });
}

// --- CRUD Gerencia: Mesas ---
export function crearMesa(payload: { numero: number; capacidad: number }) {
  return request<MesaDTO>("/mesas", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function cambiarEstadoMesa(idMesa: number, estado: string) {
  return request<MesaDTO>(`/mesas/${idMesa}/estado`, {
    method: "PATCH",
    body: JSON.stringify({ estado }),
  });
}

// --- Control de Roles y Permisos UI ---
export type RolSistema = "ADMIN" | "GERENTE" | "CAJERA" | "MESERO" | "COCINA" | "REPARTIDOR" | "CLIENTE";

export function getRolesUsuario(): RolSistema[] {
  const claims = getTokenClaims();
  const session = getSession();
  const raw = claims?.roles ?? claims?.rol ?? claims?.authorities ?? session?.rol ?? [];
  const lista = Array.isArray(raw) ? raw : typeof raw === "string" ? [raw] : [];
  return lista
    .map((r) => String(r).replace(/^ROLE_/, "").trim().toUpperCase())
    .filter(Boolean) as RolSistema[];
}

export function tieneAlgunRol(...rolesPermitidos: RolSistema[]): boolean {
  const roles = getRolesUsuario();
  return rolesPermitidos.some((rol) => roles.includes(rol));
}

export const PANELES_POR_ROL: { href: string; label: string; roles: RolSistema[] }[] = [
  { href: "/panel/gerente", label: "Gerencia", roles: ["ADMIN", "GERENTE"] },
  { href: "/panel/mesero", label: "Mesero", roles: ["ADMIN", "GERENTE", "MESERO"] },
  { href: "/panel/cocina", label: "Cocina", roles: ["ADMIN", "GERENTE", "COCINA"] },
  { href: "/panel/delivery", label: "Delivery", roles: ["ADMIN", "GERENTE", "REPARTIDOR"] },
  { href: "/panel/caja", label: "Caja", roles: ["ADMIN", "GERENTE", "CAJERA"] },
];

// --- Incidentes ---
export type TipoIncidente =
  | "robo_efectivo"
  | "robo_producto"
  | "cliente_sin_pago"
  | "delivery_no_entregado"
  | "faltante_caja"
  | "merma"
  | "otro";

export type EstadoIncidente =
  | "reportado"
  | "en_investigacion"
  | "confirmado"
  | "descartado"
  | "recuperado";

export interface IncidenteResponseDTO {
  idIncidente: number;
  tipo: TipoIncidente;
  idVenta: number | null;
  idCaja: number | null;
  idProducto: number | null;
  cantidad: number | null;
  idEmpleadoReporta: number;
  idEmpleadoInvolucrado: number | null;
  idRepartidor: number | null;
  montoPerdida: number;
  montoRecuperado: number;
  perdidaNeta: number;
  descripcion: string;
  fechaIncidente: string | number[];
  estado: EstadoIncidente;
  idEmpleadoResuelve: number | null;
  fechaResolucion: string | number[] | null;
  resolucion: string | null;
}

export interface RegistrarIncidenteRequest {
  tipo: TipoIncidente;
  idVenta?: number;
  idCaja?: number;
  idProducto?: number;
  cantidad?: number;
  idEmpleadoReporta?: number;
  idEmpleadoInvolucrado?: number;
  idRepartidor?: number;
  montoPerdida: number;
  montoRecuperado?: number;
  descripcion: string;
}

export interface ResolverIncidenteRequest {
  estado: Exclude<EstadoIncidente, "reportado">;
  montoRecuperado?: number;
  resolucion?: string;
  idEmpleadoResuelve?: number;
}

export function getIncidentes(params?: { tipo?: string; estado?: string; idVenta?: number; idCaja?: number }) {
  const search = new URLSearchParams();
  if (params?.tipo) search.set("tipo", params.tipo);
  if (params?.estado) search.set("estado", params.estado);
  if (params?.idVenta != null) search.set("idVenta", String(params.idVenta));
  if (params?.idCaja != null) search.set("idCaja", String(params.idCaja));
  const qs = search.toString();
  return request<IncidenteResponseDTO[]>(`/incidentes${qs ? `?${qs}` : ""}`);
}

export function registrarIncidente(payload: RegistrarIncidenteRequest) {
  return request<IncidenteResponseDTO>("/incidentes", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function resolverIncidente(idIncidente: number, payload: ResolverIncidenteRequest) {
  return request<IncidenteResponseDTO>(`/incidentes/${idIncidente}/resolver`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}