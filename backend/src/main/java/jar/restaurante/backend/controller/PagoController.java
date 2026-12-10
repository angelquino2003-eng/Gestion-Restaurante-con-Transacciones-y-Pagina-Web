package jar.restaurante.backend.controller;

import jakarta.persistence.EntityManager;
import jar.restaurante.backend.dto.PagoResponseDTO;
import jar.restaurante.backend.dto.RegistrarPagoRequestDTO;
import jar.restaurante.backend.dto.ResumenPagosVentaDTO;
import jar.restaurante.backend.dto.RevisionPagoRequestDTO;
import jar.restaurante.backend.entity.Caja;
import jar.restaurante.backend.entity.Caja.EstadoCaja;
import jar.restaurante.backend.entity.MetodoPago;
import jar.restaurante.backend.entity.Pago;
import jar.restaurante.backend.entity.Pago.EstadoPago;
import jar.restaurante.backend.entity.Venta;
import jar.restaurante.backend.repository.CajaRepository;
import jar.restaurante.backend.repository.MetodoPagoRepository;
import jar.restaurante.backend.repository.PagoRepository;
import jar.restaurante.backend.repository.VentaRepository;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/pagos")
public class PagoController {

    private final PagoRepository pagoRepository;
    private final MetodoPagoRepository metodoPagoRepository;
    private final VentaRepository ventaRepository;
    private final CajaRepository cajaRepository;
    private final EntityManager entityManager;

    public PagoController(
            PagoRepository pagoRepository,
            MetodoPagoRepository metodoPagoRepository,
            VentaRepository ventaRepository,
            CajaRepository cajaRepository,
            EntityManager entityManager) {
        this.pagoRepository = pagoRepository;
        this.metodoPagoRepository = metodoPagoRepository;
        this.ventaRepository = ventaRepository;
        this.cajaRepository = cajaRepository;
        this.entityManager = entityManager;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public List<PagoResponseDTO> listarPagos(
            @RequestParam(required = false) Integer idVenta,
            @RequestParam(required = false) Integer idCaja,
            @RequestParam(required = false) String estado) {

        EstadoPago estadoEnum = null;
        if (estado != null && !estado.isBlank()) {
            try {
                estadoEnum = EstadoPago.valueOf(estado.trim().toLowerCase());
            } catch (IllegalArgumentException ex) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Estado inválido. Valores permitidos: pendiente, confirmado, rechazado, reembolsado");
            }
        }

        List<Pago> pagos = pagoRepository.buscarConFiltros(idVenta, idCaja, estadoEnum);
        List<PagoResponseDTO> resultado = new ArrayList<>();
        for (Pago pago : pagos) {
            resultado.add(toResponseDTO(pago));
        }
        return resultado;
    }

    @GetMapping("/{id}")
    @Transactional(readOnly = true)
    public PagoResponseDTO obtenerPorId(@PathVariable Integer id) {
        Pago pago = pagoRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pago no encontrado: " + id));
        return toResponseDTO(pago);
    }

    @GetMapping("/venta/{idVenta}")
    @Transactional(readOnly = true)
    public ResumenPagosVentaDTO resumenPorVenta(@PathVariable Integer idVenta) {
        Venta venta = ventaRepository.findById(idVenta)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Venta no encontrada: " + idVenta));

        List<Pago> pagos = pagoRepository.findByIdVentaWithMetodo(idVenta);
        BigDecimal totalVenta = venta.getTotal() != null ? venta.getTotal() : BigDecimal.ZERO;
        BigDecimal totalPagado = obtenerTotalConfirmado(idVenta);
        BigDecimal saldoPendiente = totalVenta.subtract(totalPagado);
        if (saldoPendiente.compareTo(BigDecimal.ZERO) < 0) {
            saldoPendiente = BigDecimal.ZERO;
        }

        List<PagoResponseDTO> listaDto = new ArrayList<>();
        for (Pago pago : pagos) {
            listaDto.add(toResponseDTO(pago));
        }

        ResumenPagosVentaDTO resumen = new ResumenPagosVentaDTO();
        resumen.setIdVenta(venta.getIdVenta());
        resumen.setEstadoVenta(venta.getEstado());
        resumen.setTotalVenta(totalVenta);
        resumen.setTotalPagado(totalPagado);
        resumen.setSaldoPendiente(saldoPendiente);
        resumen.setPagadoCompleto(totalVenta.compareTo(BigDecimal.ZERO) > 0
                && totalPagado.compareTo(totalVenta) >= 0);
        resumen.setPagos(listaDto);
        return resumen;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public PagoResponseDTO registrarPago(
            @RequestBody RegistrarPagoRequestDTO request,
            Authentication authentication) {

        if (request == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El cuerpo de la petición es obligatorio");
        }
        if (request.getIdVenta() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "idVenta es obligatorio");
        }
        if (request.getIdMetodo() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "idMetodo es obligatorio");
        }
        if (request.getMonto() == null || request.getMonto().compareTo(BigDecimal.ZERO) <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "monto es obligatorio y debe ser mayor a 0");
        }
        if (request.getMontoRecibido() != null
                && request.getMontoRecibido().compareTo(request.getMonto()) < 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "montoRecibido no puede ser menor que monto");
        }

        Venta venta = ventaRepository.findById(request.getIdVenta())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Venta no encontrada: " + request.getIdVenta()));

        validarVentaCobrable(venta);

        MetodoPago metodo = metodoPagoRepository.findById(request.getIdMetodo())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Método de pago no encontrado: " + request.getIdMetodo()));

        if (!Boolean.TRUE.equals(metodo.getActivo())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El método de pago está inactivo");
        }

        BigDecimal saldoPendiente = calcularSaldoPendiente(venta);
        if (request.getMonto().compareTo(saldoPendiente) > 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "El monto (" + request.getMonto() + ") supera el saldo pendiente de la venta (" + saldoPendiente + ")");
        }

        String codigoOperacion = limpiarTexto(request.getCodigoOperacion(), 30, "codigoOperacion");
        if (codigoOperacion != null
                && pagoRepository.existsByMetodoPagoIdMetodoAndCodigoOperacion(metodo.getIdMetodo(), codigoOperacion)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Ya existe un pago con ese codigoOperacion para " + metodo.getNombre());
        }

        // Un CLIENTE nunca puede auto-confirmar su pago
        boolean esSoloCliente = tieneRol(authentication, "ROLE_CLIENTE")
                && !tieneRol(authentication, "ROLE_ADMIN")
                && !tieneRol(authentication, "ROLE_GERENTE")
                && !tieneRol(authentication, "ROLE_CAJERA")
                && !tieneRol(authentication, "ROLE_MESERO");

        boolean confirmarAhora = !esSoloCliente && !Boolean.FALSE.equals(request.getConfirmar());

        Integer idCaja = request.getIdCaja() != null ? request.getIdCaja() : venta.getIdCaja();
        if (Boolean.TRUE.equals(metodo.getEsEfectivo()) && idCaja == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Los pagos en efectivo requieren una caja abierta (idCaja)");
        }
        if (idCaja != null) {
            validarCajaAbierta(idCaja);
        }

        Pago pago = new Pago();
        pago.setIdVenta(venta.getIdVenta());
        pago.setMetodoPago(metodo);
        pago.setIdCaja(idCaja);
        pago.setMonto(request.getMonto());
        pago.setMontoRecibido(request.getMontoRecibido());
        pago.setCodigoOperacion(codigoOperacion);

        if (confirmarAhora) {
            Integer idEmpleado = resolverIdEmpleado(request.getIdEmpleado(), authentication);
            if (idEmpleado == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "idEmpleado es obligatorio para confirmar un pago");
            }
            validarExisteEmpleado(idEmpleado);
            pago.setEstado(EstadoPago.confirmado);
            pago.setIdEmpleado(idEmpleado);
            pago.setFechaRevision(LocalDateTime.now());
        } else {
            pago.setEstado(EstadoPago.pendiente);
            pago.setIdEmpleado(null);
            pago.setFechaRevision(null);
        }

        Pago guardado = pagoRepository.saveAndFlush(pago);

        if (confirmarAhora) {
            actualizarEstadoVentaSiPagada(venta);
        }

        return toResponseDTO(guardado);
    }

    @PatchMapping("/{id}/confirmar")
    @Transactional
    public PagoResponseDTO confirmarPago(
            @PathVariable Integer id,
            @RequestBody(required = false) RevisionPagoRequestDTO request,
            Authentication authentication) {

        Pago pago = pagoRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pago no encontrado: " + id));

        if (pago.getEstado() != EstadoPago.pendiente) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Solo se pueden confirmar pagos en estado pendiente");
        }

        Venta venta = ventaRepository.findById(pago.getIdVenta())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Venta no encontrada: " + pago.getIdVenta()));

        validarVentaCobrable(venta);

        BigDecimal saldoPendiente = calcularSaldoPendiente(venta);
        if (pago.getMonto().compareTo(saldoPendiente) > 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "No se puede confirmar: el monto (" + pago.getMonto()
                            + ") supera el saldo pendiente actual (" + saldoPendiente + ")");
        }

        Integer idCaja = (request != null && request.getIdCaja() != null)
                ? request.getIdCaja()
                : (pago.getIdCaja() != null ? pago.getIdCaja() : venta.getIdCaja());

        if (Boolean.TRUE.equals(pago.getMetodoPago().getEsEfectivo()) && idCaja == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Para confirmar un pago en efectivo debes indicar una caja abierta");
        }
        if (idCaja != null) {
            validarCajaAbierta(idCaja);
            pago.setIdCaja(idCaja);
        }

        Integer idEmpleadoReq = request != null ? request.getIdEmpleado() : null;
        Integer idEmpleado = resolverIdEmpleado(idEmpleadoReq, authentication);
        if (idEmpleado == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "idEmpleado es obligatorio para confirmar el pago");
        }
        validarExisteEmpleado(idEmpleado);

        pago.setEstado(EstadoPago.confirmado);
        pago.setIdEmpleado(idEmpleado);
        pago.setFechaRevision(LocalDateTime.now());
        pago.setMotivoRechazo(null);

        Pago confirmado = pagoRepository.saveAndFlush(pago);
        actualizarEstadoVentaSiPagada(venta);

        return toResponseDTO(confirmado);
    }

    @PatchMapping("/{id}/rechazar")
    @Transactional
    public PagoResponseDTO rechazarPago(
            @PathVariable Integer id,
            @RequestBody RevisionPagoRequestDTO request,
            Authentication authentication) {

        if (request == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El cuerpo de la petición es obligatorio");
        }

        String motivo = limpiarTexto(request.getMotivoRechazo(), 100, "motivoRechazo");
        if (motivo == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "motivoRechazo es obligatorio");
        }

        Pago pago = pagoRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pago no encontrado: " + id));

        if (pago.getEstado() != EstadoPago.pendiente) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Solo se pueden rechazar pagos en estado pendiente");
        }

        Integer idEmpleado = resolverIdEmpleado(request.getIdEmpleado(), authentication);
        if (idEmpleado == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "idEmpleado es obligatorio para rechazar el pago");
        }
        validarExisteEmpleado(idEmpleado);

        pago.setEstado(EstadoPago.rechazado);
        pago.setMotivoRechazo(motivo);
        pago.setIdEmpleado(idEmpleado);
        pago.setFechaRevision(LocalDateTime.now());

        Pago rechazado = pagoRepository.saveAndFlush(pago);
        return toResponseDTO(rechazado);
    }

    @PatchMapping("/{id}/reembolsar")
    @Transactional
    public PagoResponseDTO reembolsarPago(
            @PathVariable Integer id,
            @RequestBody(required = false) RevisionPagoRequestDTO request,
            Authentication authentication) {

        Pago pago = pagoRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pago no encontrado: " + id));

        if (pago.getEstado() != EstadoPago.confirmado) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Solo se pueden reembolsar pagos confirmados");
        }

        Integer idEmpleadoReq = request != null ? request.getIdEmpleado() : null;
        Integer idEmpleado = resolverIdEmpleado(idEmpleadoReq, authentication);
        if (idEmpleado == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "idEmpleado es obligatorio para reembolsar el pago");
        }
        validarExisteEmpleado(idEmpleado);

        pago.setEstado(EstadoPago.reembolsado);
        pago.setIdEmpleado(idEmpleado);
        pago.setFechaRevision(LocalDateTime.now());

        Pago reembolsado = pagoRepository.saveAndFlush(pago);
        return toResponseDTO(reembolsado);
    }

    // --- Helpers internos ---

    private void validarVentaCobrable(Venta venta) {
        String estado = venta.getEstado();
        if ("cancelado".equals(estado) || "perdida".equals(estado) || "finalizada".equals(estado)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "No se pueden registrar ni confirmar pagos en una venta en estado: " + estado);
        }
        if (venta.getTotal() == null || venta.getTotal().compareTo(BigDecimal.ZERO) <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "La venta no tiene un total válido mayor a 0 para cobrar");
        }
    }

    private BigDecimal obtenerTotalConfirmado(Integer idVenta) {
        BigDecimal total = pagoRepository.sumarConfirmadoPorVenta(idVenta);
        return total != null ? total : BigDecimal.ZERO;
    }

    private BigDecimal calcularSaldoPendiente(Venta venta) {
        BigDecimal confirmado = obtenerTotalConfirmado(venta.getIdVenta());
        BigDecimal saldo = venta.getTotal().subtract(confirmado);
        return saldo.compareTo(BigDecimal.ZERO) < 0 ? BigDecimal.ZERO : saldo;
    }

    private void actualizarEstadoVentaSiPagada(Venta venta) {
        BigDecimal totalPagado = obtenerTotalConfirmado(venta.getIdVenta());
        if (totalPagado.compareTo(venta.getTotal()) >= 0) {
            if ("pendiente_pago".equals(venta.getEstado())) {
                venta.setEstado("pendiente");
                ventaRepository.saveAndFlush(venta);
            } else if ("entregado".equals(venta.getEstado())) {
                // Al pasar a finalizada, el trigger trg_venta_au libera la mesa automáticamente
                venta.setEstado("finalizada");
                ventaRepository.saveAndFlush(venta);
            }
        }
    }

    private void validarCajaAbierta(Integer idCaja) {
        Caja caja = cajaRepository.findById(idCaja)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Caja no encontrada: " + idCaja));
        if (caja.getEstado() != EstadoCaja.abierta) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La caja " + idCaja + " no está abierta");
        }
    }

    private void validarExisteEmpleado(Integer idEmpleado) {
        Number count = (Number) entityManager
                .createNativeQuery("SELECT COUNT(*) FROM empleado WHERE id_empleado = :id")
                .setParameter("id", idEmpleado)
                .getSingleResult();
        if (count == null || count.longValue() == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Empleado no encontrado: " + idEmpleado);
        }
    }

    private Integer resolverIdEmpleado(Integer idRequest, Authentication auth) {
        Integer idToken = extraerIdEmpleadoDeJwt(auth);
        if (idToken != null && !tieneRol(auth, "ROLE_ADMIN") && !tieneRol(auth, "ROLE_GERENTE")) {
            return idToken;
        }
        return idRequest != null ? idRequest : idToken;
    }

    private Integer extraerIdEmpleadoDeJwt(Authentication auth) {
        if (auth != null && auth.getPrincipal() instanceof Jwt jwt) {
            Object claim = jwt.getClaim("idEmpleado");
            if (claim == null) {
                claim = jwt.getClaim("id_empleado");
            }
            if (claim instanceof Number num) {
                return num.intValue();
            }
            if (claim instanceof String str && !str.isBlank()) {
                try {
                    return Integer.parseInt(str);
                } catch (NumberFormatException ignored) {
                    return null;
                }
            }
        }
        return null;
    }

    private boolean tieneRol(Authentication auth, String role) {
        return auth != null && auth.getAuthorities().stream()
                .anyMatch(a -> role.equals(a.getAuthority()));
    }

    private String limpiarTexto(String valor, int maxLen, String campo) {
        if (valor == null || valor.isBlank()) {
            return null;
        }
        String limpio = valor.trim();
        if (limpio.length() > maxLen) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, campo + " no puede superar los " + maxLen + " caracteres");
        }
        return limpio;
    }

    private PagoResponseDTO toResponseDTO(Pago pago) {
        PagoResponseDTO dto = new PagoResponseDTO();
        dto.setIdPago(pago.getIdPago());
        dto.setIdVenta(pago.getIdVenta());
        dto.setIdMetodo(pago.getMetodoPago().getIdMetodo());
        dto.setNombreMetodo(pago.getMetodoPago().getNombre());
        dto.setEsEfectivo(pago.getMetodoPago().getEsEfectivo());
        dto.setIdCaja(pago.getIdCaja());
        dto.setMonto(pago.getMonto());
        dto.setMontoRecibido(pago.getMontoRecibido());

        if (pago.getMontoRecibido() != null && pago.getMonto() != null) {
            dto.setVuelto(pago.getMontoRecibido().subtract(pago.getMonto()));
        } else {
            dto.setVuelto(BigDecimal.ZERO);
        }

        dto.setEstado(pago.getEstado() != null ? pago.getEstado().name() : null);
        dto.setCodigoOperacion(pago.getCodigoOperacion());
        dto.setMotivoRechazo(pago.getMotivoRechazo());
        dto.setIdEmpleado(pago.getIdEmpleado());
        dto.setFechaPago(pago.getFechaPago());
        dto.setFechaRevision(pago.getFechaRevision());
        return dto;
    }
}