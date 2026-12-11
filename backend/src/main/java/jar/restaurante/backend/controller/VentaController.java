package jar.restaurante.backend.controller;

import jakarta.persistence.EntityManager;
import jar.restaurante.backend.dto.CambioEstadoVentaRequestDTO;
import jar.restaurante.backend.dto.DetalleVentaRequestDTO;
import jar.restaurante.backend.dto.DetalleVentaResponseDTO;
import jar.restaurante.backend.dto.VentaRequestDTO;
import jar.restaurante.backend.dto.VentaResponseDTO;
import jar.restaurante.backend.entity.Cliente;
import jar.restaurante.backend.entity.Combo;
import jar.restaurante.backend.entity.DetalleVenta;
import jar.restaurante.backend.entity.Mesa;
import jar.restaurante.backend.entity.Producto;
import jar.restaurante.backend.entity.Usuario;
import jar.restaurante.backend.entity.Venta;
import jar.restaurante.backend.repository.ClienteRepository;
import jar.restaurante.backend.repository.ComboRepository;
import jar.restaurante.backend.repository.MesaRepository;
import jar.restaurante.backend.repository.ProductoRepository;
import jar.restaurante.backend.repository.UsuarioRepository;
import jar.restaurante.backend.repository.VentaRepository;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/ventas")
public class VentaController {

    private static final Set<String> ESTADOS_VALIDOS = Set.of(
            "pendiente_pago",
            "pendiente",
            "en_proceso",
            "listo",
            "entregado",
            "finalizada",
            "cancelado",
            "perdida"
    );

    private static final Set<String> ESTADOS_TERMINALES = Set.of(
            "finalizada",
            "cancelado",
            "perdida"
    );

    private final VentaRepository ventaRepository;
    private final MesaRepository mesaRepository;
    private final ProductoRepository productoRepository;
    private final ComboRepository comboRepository;
    private final UsuarioRepository usuarioRepository;
    private final ClienteRepository clienteRepository;
    private final EntityManager entityManager;

    public VentaController(
            VentaRepository ventaRepository,
            MesaRepository mesaRepository,
            ProductoRepository productoRepository,
            ComboRepository comboRepository,
            UsuarioRepository usuarioRepository,
            ClienteRepository clienteRepository,
            EntityManager entityManager) {
        this.ventaRepository = ventaRepository;
        this.mesaRepository = mesaRepository;
        this.productoRepository = productoRepository;
        this.comboRepository = comboRepository;
        this.usuarioRepository = usuarioRepository;
        this.clienteRepository = clienteRepository;
        this.entityManager = entityManager;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public List<VentaResponseDTO> listarVentas(Authentication authentication) {
        List<Venta> ventas;
        if (esSoloCliente(authentication)) {
            Integer idCliente = resolverIdClienteAutenticado(authentication);
            ventas = ventaRepository.findAllWithDetalles().stream()
                    .filter(v -> idCliente.equals(v.getIdCliente()))
                    .toList();
        } else {
            ventas = ventaRepository.findAllWithDetalles();
        }

        List<VentaResponseDTO> resultado = new ArrayList<>();
        for (Venta venta : ventas) {
            resultado.add(toResponseDTO(venta));
        }
        return resultado;
    }

    @GetMapping("/{id}")
    @Transactional(readOnly = true)
    public VentaResponseDTO obtenerVentaPorId(@PathVariable Integer id, Authentication authentication) {
        Venta venta = ventaRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Venta no encontrada: " + id));

        if (esSoloCliente(authentication)) {
            Integer idCliente = resolverIdClienteAutenticado(authentication);
            if (!idCliente.equals(venta.getIdCliente())) {
                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN, "No tienes permiso para consultar esta venta");
            }
        }

        return toResponseDTO(venta);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public VentaResponseDTO crearVenta(@RequestBody VentaRequestDTO request, Authentication authentication) {
        if (request == null || request.getDetalles() == null || request.getDetalles().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La venta debe contener al menos un detalle");
        }

        boolean esCliente = esSoloCliente(authentication);

        String tipoVenta = (request.getTipoVenta() == null || request.getTipoVenta().isBlank())
                ? (esCliente ? "delivery" : "presencial")
                : request.getTipoVenta().trim().toLowerCase();

        if (!"presencial".equals(tipoVenta) && !"delivery".equals(tipoVenta)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "tipoVenta debe ser 'presencial' o 'delivery'");
        }

        if (esCliente && !"delivery".equals(tipoVenta)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "Un cliente web solo puede crear pedidos de tipo 'delivery'");
        }

        BigDecimal descuento = esCliente
                ? BigDecimal.ZERO
                : (request.getDescuento() != null ? request.getDescuento() : BigDecimal.ZERO);

        if (descuento.compareTo(BigDecimal.ZERO) < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El descuento no puede ser negativo");
        }
        if (!esCliente && descuento.compareTo(BigDecimal.ZERO) > 0
                && (request.getMotivoDescuento() == null || request.getMotivoDescuento().isBlank())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "motivoDescuento es obligatorio cuando descuento es mayor a 0");
        }

        Venta venta = new Venta();
        venta.setTipoVenta(tipoVenta);

        String estadoInicial = esCliente
                ? "pendiente"
                : ((request.getEstado() == null || request.getEstado().isBlank())
                        ? "pendiente"
                        : request.getEstado().trim());

        if ("cancelado".equalsIgnoreCase(estadoInicial)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "No se puede crear una venta directamente en estado 'cancelado'");
        }
        venta.setEstado(estadoInicial);

        if ("presencial".equals(tipoVenta)) {
            Integer idEmpleadoEfectivo = esSoloMesero(authentication)
                    ? resolverIdEmpleadoAutenticado(authentication)
                    : request.getIdEmpleado();

            if (request.getIdMesa() == null || idEmpleadoEfectivo == null || request.getIdCaja() == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Una venta 'presencial' requiere idMesa, idEmpleado e idCaja");
            }

            Mesa mesa = mesaRepository.findById(request.getIdMesa())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND, "Mesa no encontrada: " + request.getIdMesa()));
            validarExisteRegistro("empleado", "id_empleado", idEmpleadoEfectivo, "Empleado no encontrado");
            validarExisteRegistro("caja", "id_caja", request.getIdCaja(), "Caja no encontrada");

            venta.setMesa(mesa);
            venta.setIdEmpleado(idEmpleadoEfectivo);
            venta.setIdCaja(request.getIdCaja());
            venta.setCostoDelivery(BigDecimal.ZERO);
        } else {
            Integer idClienteEfectivo;
            if (esCliente) {
                idClienteEfectivo = resolverIdClienteAutenticado(authentication);
                if (request.getIdCliente() != null && !idClienteEfectivo.equals(request.getIdCliente())) {
                    throw new ResponseStatusException(
                            HttpStatus.FORBIDDEN, "No puedes registrar pedidos a nombre de otro cliente");
                }
            } else {
                if (request.getIdCliente() == null) {
                    throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST, "Una venta 'delivery' requiere idCliente");
                }
                idClienteEfectivo = request.getIdCliente();
            }

            if (request.getIdMesa() != null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Una venta 'delivery' no debe incluir idMesa");
            }

            validarExisteRegistro("cliente", "id_cliente", idClienteEfectivo, "Cliente no encontrado");

            BigDecimal costoDelivery = request.getCostoDelivery() != null
                    ? request.getCostoDelivery()
                    : BigDecimal.ZERO;
            if (costoDelivery.compareTo(BigDecimal.ZERO) < 0) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "costoDelivery no puede ser negativo");
            }

            venta.setIdCliente(idClienteEfectivo);
            venta.setCostoDelivery(costoDelivery);

            String dirEntrega = request.getDireccionEntrega() != null && !request.getDireccionEntrega().isBlank()
            ? request.getDireccionEntrega().trim()
            : null;
            String refEntrega = request.getReferenciaEntrega() != null && !request.getReferenciaEntrega().isBlank()
                    ? request.getReferenciaEntrega().trim()
                    : null;

            venta.setDireccionEntrega(dirEntrega);
            venta.setReferenciaEntrega(refEntrega);
        }

        BigDecimal subtotalCalculado = BigDecimal.ZERO;
        for (DetalleVentaRequestDTO detReq : request.getDetalles()) {
            if (detReq.getCantidad() == null || detReq.getCantidad() <= 0) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La cantidad debe ser mayor a 0");
            }

            boolean tieneProducto = detReq.getIdProducto() != null;
            boolean tieneCombo = detReq.getIdCombo() != null;
            if (tieneProducto == tieneCombo) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Cada detalle debe especificar exactamente idProducto o idCombo");
            }

            BigDecimal precioUnitarioEfectivo;
            DetalleVenta detalle = new DetalleVenta();
            detalle.setCantidad(detReq.getCantidad());

            if (tieneProducto) {
                Producto producto = productoRepository.findById(detReq.getIdProducto())
                        .orElseThrow(() -> new ResponseStatusException(
                                HttpStatus.NOT_FOUND, "Producto no encontrado: " + detReq.getIdProducto()));
                precioUnitarioEfectivo = esCliente
                        ? producto.getPrecio()
                        : (detReq.getPrecioUnitario() != null ? detReq.getPrecioUnitario() : producto.getPrecio());
                detalle.setProducto(producto);
            } else {
                Combo combo = comboRepository.findById(detReq.getIdCombo())
                        .orElseThrow(() -> new ResponseStatusException(
                                HttpStatus.NOT_FOUND, "Combo no encontrado: " + detReq.getIdCombo()));
                precioUnitarioEfectivo = esCliente
                        ? combo.getPrecio()
                        : (detReq.getPrecioUnitario() != null ? detReq.getPrecioUnitario() : combo.getPrecio());
                detalle.setCombo(combo);
            }

            if (precioUnitarioEfectivo == null || precioUnitarioEfectivo.compareTo(BigDecimal.ZERO) < 0) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "El precio unitario no puede ser nulo ni negativo");
            }

            detalle.setPrecioUnitario(precioUnitarioEfectivo);
            BigDecimal linea = precioUnitarioEfectivo.multiply(BigDecimal.valueOf(detReq.getCantidad()));
            subtotalCalculado = subtotalCalculado.add(linea);

            venta.agregarDetalle(detalle);
        }

        if (descuento.compareTo(subtotalCalculado) > 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "El descuento no puede ser mayor al monto de los ítems");
        }

        venta.setDescuento(descuento);
        venta.setMotivoDescuento(esCliente ? null : request.getMotivoDescuento());

        Venta guardada = ventaRepository.saveAndFlush(venta);
        entityManager.refresh(guardada);
        for (DetalleVenta det : guardada.getDetalles()) {
            entityManager.refresh(det);
        }

        return toResponseDTO(guardada);
    }

    @PostMapping("/{id}/detalles")
    @Transactional
    public VentaResponseDTO agregarDetallesVenta(
            @PathVariable Integer id,
            @RequestBody List<DetalleVentaRequestDTO> nuevosDetalles,
            Authentication authentication) {

        if (esSoloCliente(authentication)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "Un cliente web no puede modificar pedidos ya registrados");
        }

        if (nuevosDetalles == null || nuevosDetalles.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Debes enviar al menos un plato o combo para agregar");
        }

        Venta venta = ventaRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Venta no encontrada: " + id));

        String estadoActual = venta.getEstado() != null ? venta.getEstado().trim().toLowerCase() : "";
        if (ESTADOS_TERMINALES.contains(estadoActual)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "No se pueden agregar consumos a una venta en estado '" + estadoActual + "'");
        }

        for (DetalleVentaRequestDTO detReq : nuevosDetalles) {
            if (detReq.getCantidad() == null || detReq.getCantidad() <= 0) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La cantidad debe ser mayor a 0");
            }

            boolean tieneProducto = detReq.getIdProducto() != null;
            boolean tieneCombo = detReq.getIdCombo() != null;
            if (tieneProducto == tieneCombo) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Cada detalle debe especificar exactamente idProducto o idCombo");
            }

            DetalleVenta detalle = new DetalleVenta();
            detalle.setCantidad(detReq.getCantidad());
            BigDecimal precioUnitarioEfectivo;

            if (tieneProducto) {
                Producto producto = productoRepository.findById(detReq.getIdProducto())
                        .orElseThrow(() -> new ResponseStatusException(
                                HttpStatus.NOT_FOUND, "Producto no encontrado: " + detReq.getIdProducto()));
                precioUnitarioEfectivo = detReq.getPrecioUnitario() != null
                        ? detReq.getPrecioUnitario()
                        : producto.getPrecio();
                detalle.setProducto(producto);
            } else {
                Combo combo = comboRepository.findById(detReq.getIdCombo())
                        .orElseThrow(() -> new ResponseStatusException(
                                HttpStatus.NOT_FOUND, "Combo no encontrado: " + detReq.getIdCombo()));
                precioUnitarioEfectivo = detReq.getPrecioUnitario() != null
                        ? detReq.getPrecioUnitario()
                        : combo.getPrecio();
                detalle.setCombo(combo);
            }

            if (precioUnitarioEfectivo == null || precioUnitarioEfectivo.compareTo(BigDecimal.ZERO) < 0) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "El precio unitario no puede ser nulo ni negativo");
            }

            detalle.setPrecioUnitario(precioUnitarioEfectivo);
            venta.agregarDetalle(detalle);
        }

        // Regresa la comanda a 'pendiente' para que Cocina prepare los platos recién agregados
        if (!"pendiente".equals(estadoActual) && !"pendiente_pago".equals(estadoActual)) {
            venta.setEstado("pendiente");
        }

        Venta guardada = ventaRepository.saveAndFlush(venta);
        entityManager.refresh(guardada);
        for (DetalleVenta det : guardada.getDetalles()) {
            entityManager.refresh(det);
        }

        return toResponseDTO(guardada);
    }

    @PatchMapping("/{id}/estado")
    @Transactional
    public VentaResponseDTO cambiarEstadoVenta(
            @PathVariable Integer id,
            @RequestBody CambioEstadoVentaRequestDTO request,
            Authentication authentication) {

        if (request == null || request.getEstado() == null || request.getEstado().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El campo estado es obligatorio");
        }

        String nuevoEstado = request.getEstado().trim().toLowerCase();
        if (!ESTADOS_VALIDOS.contains(nuevoEstado)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Estado de venta no válido: " + nuevoEstado);
        }

        Venta venta = ventaRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Venta no encontrada: " + id));

        String estadoActual = venta.getEstado() != null
                ? venta.getEstado().trim().toLowerCase()
                : "";

        if (ESTADOS_TERMINALES.contains(estadoActual)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "No se puede cambiar el estado de una venta ya '" + estadoActual + "'");
        }

        if (estadoActual.equals(nuevoEstado)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "La venta ya se encuentra en estado '" + estadoActual + "'");
        }

        validarTransicionPorRol(authentication, venta, estadoActual, nuevoEstado);

        String motivoCancelacion = request.getMotivoCancelacion() != null
                ? request.getMotivoCancelacion().trim()
                : null;

        if ("cancelado".equals(nuevoEstado)) {
            if (motivoCancelacion == null || motivoCancelacion.isBlank()) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "motivoCancelacion es obligatorio cuando el estado cambia a 'cancelado'");
            }
            venta.setMotivoCancelacion(motivoCancelacion);
        } else if (motivoCancelacion != null && !motivoCancelacion.isBlank()) {
            venta.setMotivoCancelacion(motivoCancelacion);
        }

        venta.setEstado(nuevoEstado);

        Venta actualizada = ventaRepository.saveAndFlush(venta);
        entityManager.refresh(actualizada);
        for (DetalleVenta det : actualizada.getDetalles()) {
            entityManager.refresh(det);
        }

        return toResponseDTO(actualizada);
    }

    private boolean esSoloCliente(Authentication auth) {
        return tieneRol(auth, "ROLE_CLIENTE")
                && !tieneRol(auth, "ROLE_ADMIN")
                && !tieneRol(auth, "ROLE_GERENTE")
                && !tieneRol(auth, "ROLE_CAJERA")
                && !tieneRol(auth, "ROLE_MESERO")
                && !tieneRol(auth, "ROLE_REPARTIDOR");
    }

    private boolean esSoloMesero(Authentication auth) {
        return tieneRol(auth, "ROLE_MESERO")
                && !tieneRol(auth, "ROLE_ADMIN")
                && !tieneRol(auth, "ROLE_GERENTE")
                && !tieneRol(auth, "ROLE_CAJERA");
    }

    private Integer resolverIdClienteAutenticado(Authentication auth) {
        if (auth == null || auth.getName() == null || auth.getName().isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Usuario no autenticado");
        }

        String username = auth.getName();
        Usuario usuario = usuarioRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "Usuario no encontrado: " + username));

        Integer idCliente = usuario.getIdCliente();
        if (idCliente == null) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "El usuario no tiene un perfil de cliente asociado");
        }

        Cliente cliente = clienteRepository.findById(idCliente)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Cliente no encontrado: " + idCliente));

        return cliente.getIdCliente();
    }

    private Integer resolverIdEmpleadoAutenticado(Authentication auth) {
        if (auth == null || auth.getName() == null || auth.getName().isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Usuario no autenticado");
        }

        String username = auth.getName();
        Usuario usuario = usuarioRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "Usuario no encontrado: " + username));

        Integer idEmpleado = usuario.getIdEmpleado();
        if (idEmpleado == null) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "El usuario no tiene un perfil de empleado asociado");
        }

        return idEmpleado;
    }

    private void validarTransicionPorRol(
            Authentication auth,
            Venta venta,
            String estadoActual,
            String nuevoEstado) {

        if (tieneRol(auth, "ROLE_ADMIN") || tieneRol(auth, "ROLE_GERENTE")) {
            return;
        }

        String tipoVenta = venta.getTipoVenta() != null
                ? venta.getTipoVenta().trim().toLowerCase()
                : "";

        if (tieneRol(auth, "ROLE_MESERO")) {
            boolean ok = "presencial".equals(tipoVenta)
                    && "listo".equals(estadoActual)
                    && "entregado".equals(nuevoEstado);
            if (!ok) {
                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Mesero solo puede marcar pedidos presenciales de 'listo' a 'entregado'");
            }

            Integer idEmpleadoAuth = resolverIdEmpleadoAutenticado(auth);
            if (venta.getIdEmpleado() != null && !idEmpleadoAuth.equals(venta.getIdEmpleado())) {
                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Solo el mesero asignado a esta mesa puede marcar el pedido como entregado");
            }
            return;
        }

        if (tieneRol(auth, "ROLE_REPARTIDOR")) {
            boolean ok = "delivery".equals(tipoVenta)
                    && "listo".equals(estadoActual)
                    && "entregado".equals(nuevoEstado);
            if (!ok) {
                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Repartidor solo puede marcar pedidos delivery de 'listo' a 'entregado'");
            }
            return;
        }

        if (tieneRol(auth, "ROLE_CAJERA")) {
            boolean ok = ("pendiente_pago".equals(estadoActual) && ("pendiente".equals(nuevoEstado) || "cancelado".equals(nuevoEstado)))
                    || ("pendiente".equals(estadoActual) && "cancelado".equals(nuevoEstado))
                    || ("listo".equals(estadoActual) && "entregado".equals(nuevoEstado))
                    || ("entregado".equals(estadoActual) && "finalizada".equals(nuevoEstado));
            if (!ok) {
                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Cajera no tiene permiso para cambiar de '" + estadoActual + "' a '" + nuevoEstado + "'");
            }
            return;
        }

        throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Rol no autorizado para cambiar el estado de la venta");
    }

    private boolean tieneRol(Authentication auth, String role) {
        return auth != null && auth.getAuthorities().stream()
                .anyMatch(a -> role.equals(a.getAuthority()));
    }

    private void validarExisteRegistro(String tabla, String columnaId, Integer id, String mensajeNotFound) {
        Number count = (Number) entityManager
                .createNativeQuery("SELECT COUNT(*) FROM " + tabla + " WHERE " + columnaId + " = :id")
                .setParameter("id", id)
                .getSingleResult();
        if (count == null || count.longValue() == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, mensajeNotFound + ": " + id);
        }
    }

    private VentaResponseDTO toResponseDTO(Venta venta) {
        VentaResponseDTO dto = new VentaResponseDTO();
        dto.setIdVenta(venta.getIdVenta());
        dto.setTipoVenta(venta.getTipoVenta());
        dto.setIdMesa(venta.getMesa() != null ? venta.getMesa().getIdMesa() : null);
        dto.setIdCliente(venta.getIdCliente());
        dto.setIdEmpleado(venta.getIdEmpleado());
        dto.setIdCaja(venta.getIdCaja());
        dto.setFechaCreacion(venta.getFechaCreacion());
        dto.setEstado(venta.getEstado());
        dto.setMontoItems(venta.getMontoItems());
        dto.setDescuento(venta.getDescuento());
        dto.setMotivoDescuento(venta.getMotivoDescuento());
        dto.setCostoDelivery(venta.getCostoDelivery());
        dto.setBaseImponible(venta.getBaseImponible());
        dto.setIgv(venta.getIgv());
        dto.setTotal(venta.getTotal());
        dto.setDireccionEntrega(venta.getDireccionEntrega());
        dto.setReferenciaEntrega(venta.getReferenciaEntrega());

        List<DetalleVentaResponseDTO> detallesDto = new ArrayList<>();
        for (DetalleVenta detalle : venta.getDetalles()) {
            DetalleVentaResponseDTO detDto = new DetalleVentaResponseDTO();
            detDto.setIdDetalle(detalle.getIdDetalleVenta());
            detDto.setIdProducto(detalle.getProducto() != null ? detalle.getProducto().getIdProducto() : null);
            detDto.setIdCombo(detalle.getCombo() != null ? detalle.getCombo().getIdCombo() : null);
            detDto.setCantidad(detalle.getCantidad());
            detDto.setPrecioUnitario(detalle.getPrecioUnitario());
            detDto.setSubtotal(detalle.getSubtotal());
            detallesDto.add(detDto);
        }
        dto.setDetalles(detallesDto);
        return dto;
    }
}