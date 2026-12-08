package jar.restaurante.backend.controller;

import jakarta.persistence.EntityManager;
import jar.restaurante.backend.dto.IncidenteResponseDTO;
import jar.restaurante.backend.dto.RegistrarIncidenteRequestDTO;
import jar.restaurante.backend.dto.ResolverIncidenteRequestDTO;
import jar.restaurante.backend.entity.Bitacora;
import jar.restaurante.backend.entity.Bitacora.TipoAccion;
import jar.restaurante.backend.entity.Incidente;
import jar.restaurante.backend.entity.Incidente.EstadoIncidente;
import jar.restaurante.backend.entity.Incidente.TipoIncidente;
import jar.restaurante.backend.repository.BitacoraRepository;
import jar.restaurante.backend.repository.IncidenteRepository;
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
@RequestMapping("/api/incidentes")
public class IncidenteController {

    private final IncidenteRepository incidenteRepository;
    private final BitacoraRepository bitacoraRepository;
    private final EntityManager entityManager;

    public IncidenteController(
            IncidenteRepository incidenteRepository,
            BitacoraRepository bitacoraRepository,
            EntityManager entityManager) {
        this.incidenteRepository = incidenteRepository;
        this.bitacoraRepository = bitacoraRepository;
        this.entityManager = entityManager;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public List<IncidenteResponseDTO> listarIncidentes(
            @RequestParam(required = false) String tipo,
            @RequestParam(required = false) String estado,
            @RequestParam(required = false) Integer idVenta,
            @RequestParam(required = false) Integer idCaja) {

        TipoIncidente tipoEnum = parsearTipo(tipo, false);
        EstadoIncidente estadoEnum = parsearEstado(estado, false);

        List<Incidente> incidentes = incidenteRepository.buscarConFiltros(tipoEnum, estadoEnum, idVenta, idCaja);
        List<IncidenteResponseDTO> resultado = new ArrayList<>();
        for (Incidente i : incidentes) {
            resultado.add(toResponseDTO(i));
        }
        return resultado;
    }

    @GetMapping("/{id}")
    @Transactional(readOnly = true)
    public IncidenteResponseDTO obtenerPorId(@PathVariable Integer id) {
        Incidente incidente = incidenteRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Incidente no encontrado: " + id));
        return toResponseDTO(incidente);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public IncidenteResponseDTO registrarIncidente(
            @RequestBody RegistrarIncidenteRequestDTO request,
            Authentication authentication) {

        if (request == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El cuerpo de la petición es obligatorio");
        }

        TipoIncidente tipo = parsearTipo(request.getTipo(), true);

        String descripcion = limpiarTexto(request.getDescripcion(), 255, "descripcion");
        if (descripcion == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "descripcion es obligatoria");
        }

        BigDecimal montoPerdida = request.getMontoPerdida();
        if (montoPerdida == null || montoPerdida.compareTo(BigDecimal.ZERO) < 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "montoPerdida es obligatorio y debe ser mayor o igual a 0");
        }

        BigDecimal montoRecuperado = request.getMontoRecuperado() != null
                ? request.getMontoRecuperado()
                : BigDecimal.ZERO;
        if (montoRecuperado.compareTo(BigDecimal.ZERO) < 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "montoRecuperado no puede ser negativo");
        }
        if (montoRecuperado.compareTo(montoPerdida) > 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "montoRecuperado no puede superar montoPerdida");
        }

        if (request.getCantidad() != null && request.getCantidad() <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "cantidad debe ser mayor a 0");
        }

        // Reglas de negocio de la tabla incidente
        if (tipo == TipoIncidente.faltante_caja && request.getIdCaja() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "idCaja es obligatorio para incidentes de tipo faltante_caja");
        }
        if ((tipo == TipoIncidente.cliente_sin_pago || tipo == TipoIncidente.delivery_no_entregado)
                && request.getIdVenta() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "idVenta es obligatorio para incidentes de tipo " + tipo.name());
        }

        Integer idEmpleadoReporta = resolverIdEmpleado(request.getIdEmpleadoReporta(), authentication);
        if (idEmpleadoReporta == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "idEmpleadoReporta es obligatorio");
        }
        validarExisteRegistro("empleado", "id_empleado", idEmpleadoReporta, "Empleado que reporta");

        if (request.getIdEmpleadoInvolucrado() != null) {
            validarExisteRegistro(
                    "empleado", "id_empleado", request.getIdEmpleadoInvolucrado(), "Empleado involucrado");
        }
        if (request.getIdRepartidor() != null) {
            validarExisteRegistro("repartidor", "id_repartidor", request.getIdRepartidor(), "Repartidor");
        }
        if (request.getIdVenta() != null) {
            validarExisteRegistro("venta", "id_venta", request.getIdVenta(), "Venta");
        }
        if (request.getIdCaja() != null) {
            validarExisteRegistro("caja", "id_caja", request.getIdCaja(), "Caja");
        }
        if (request.getIdProducto() != null) {
            validarExisteRegistro("producto", "id_producto", request.getIdProducto(), "Producto");
        }

        Incidente incidente = new Incidente();
        incidente.setTipo(tipo);
        incidente.setIdVenta(request.getIdVenta());
        incidente.setIdCaja(request.getIdCaja());
        incidente.setIdProducto(request.getIdProducto());
        incidente.setCantidad(request.getCantidad());
        incidente.setIdEmpleadoReporta(idEmpleadoReporta);
        incidente.setIdEmpleadoInvolucrado(request.getIdEmpleadoInvolucrado());
        incidente.setIdRepartidor(request.getIdRepartidor());
        incidente.setMontoPerdida(montoPerdida);
        incidente.setMontoRecuperado(montoRecuperado);
        incidente.setDescripcion(descripcion);
        incidente.setEstado(EstadoIncidente.reportado);

        // saveAndFlush dispara de inmediato trg_incidente_ai (y trg_venta_au si aplica)
        Incidente guardado = incidenteRepository.saveAndFlush(incidente);

        // Si hubo monto recuperado inicial, dejamos traza adicional en bitacora
        if (montoRecuperado.compareTo(BigDecimal.ZERO) > 0) {
            registrarBitacora(
                    idEmpleadoReporta,
                    guardado.getIdVenta(),
                    TipoAccion.incidente,
                    "Incidente #" + guardado.getIdIncidente() + " registró recuperación inicial de S/ " + montoRecuperado);
        }

        return toResponseDTO(guardado);
    }

    @PatchMapping("/{id}/resolver")
    @Transactional
    public IncidenteResponseDTO resolverIncidente(
            @PathVariable Integer id,
            @RequestBody ResolverIncidenteRequestDTO request,
            Authentication authentication) {

        if (request == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El cuerpo de la petición es obligatorio");
        }

        EstadoIncidente nuevoEstado = parsearEstado(request.getEstado(), true);
        if (nuevoEstado == EstadoIncidente.reportado) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Use en_investigacion, confirmado, descartado o recuperado al resolver/actualizar");
        }

        Incidente incidente = incidenteRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Incidente no encontrado: " + id));

        BigDecimal nuevoRecuperado = request.getMontoRecuperado() != null
                ? request.getMontoRecuperado()
                : incidente.getMontoRecuperado();
        if (nuevoRecuperado.compareTo(BigDecimal.ZERO) < 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "montoRecuperado no puede ser negativo");
        }
        if (nuevoRecuperado.compareTo(incidente.getMontoPerdida()) > 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "montoRecuperado no puede superar montoPerdida");
        }

        String resolucion = limpiarTexto(request.getResolucion(), 255, "resolucion");
        boolean esEstadoFinal = nuevoEstado == EstadoIncidente.confirmado
                || nuevoEstado == EstadoIncidente.descartado
                || nuevoEstado == EstadoIncidente.recuperado;

        Integer idEmpleadoResuelve = resolverIdEmpleado(request.getIdEmpleadoResuelve(), authentication);

        if (esEstadoFinal) {
            if (idEmpleadoResuelve == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "idEmpleadoResuelve es obligatorio al cerrar el incidente");
            }
            validarExisteRegistro("empleado", "id_empleado", idEmpleadoResuelve, "Empleado que resuelve");
            if (resolucion == null) {
                resolucion = "Resuelto con estado " + nuevoEstado.name();
            }
            incidente.setIdEmpleadoResuelve(idEmpleadoResuelve);
            incidente.setFechaResolucion(LocalDateTime.now());
        } else if (idEmpleadoResuelve != null) {
            validarExisteRegistro("empleado", "id_empleado", idEmpleadoResuelve, "Empleado");
        }

        incidente.setEstado(nuevoEstado);
        incidente.setMontoRecuperado(nuevoRecuperado);
        if (resolucion != null) {
            incidente.setResolucion(resolucion);
        }

        Incidente actualizado = incidenteRepository.saveAndFlush(incidente);

        Integer actorBitacora = idEmpleadoResuelve != null
                ? idEmpleadoResuelve
                : incidente.getIdEmpleadoReporta();
        registrarBitacora(
                actorBitacora,
                actualizado.getIdVenta(),
                TipoAccion.incidente,
                "Incidente #" + actualizado.getIdIncidente()
                        + " -> " + actualizado.getEstado().name()
                        + (actualizado.getResolucion() != null ? ": " + actualizado.getResolucion() : ""));

        return toResponseDTO(actualizado);
    }

    // --- Helpers internos ---

    private void registrarBitacora(Integer idEmpleado, Integer idVenta, TipoAccion accion, String descripcion) {
        Bitacora registro = new Bitacora();
        registro.setIdEmpleado(idEmpleado);
        registro.setIdVenta(idVenta);
        registro.setTipoAccion(accion);
        if (descripcion != null && descripcion.length() > 255) {
            registro.setDescripcion(descripcion.substring(0, 255));
        } else {
            registro.setDescripcion(descripcion);
        }
        bitacoraRepository.save(registro);
    }

    private void validarExisteRegistro(String tabla, String columnaId, Integer id, String etiqueta) {
        Number count = (Number) entityManager
                .createNativeQuery("SELECT COUNT(*) FROM " + tabla + " WHERE " + columnaId + " = :id")
                .setParameter("id", id)
                .getSingleResult();
        if (count == null || count.longValue() == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, etiqueta + " no encontrado: " + id);
        }
    }

    private TipoIncidente parsearTipo(String valor, boolean obligatorio) {
        if (valor == null || valor.isBlank()) {
            if (obligatorio) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "tipo es obligatorio");
            }
            return null;
        }
        try {
            return TipoIncidente.valueOf(valor.trim().toLowerCase());
        } catch (IllegalArgumentException ex) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "tipo inválido. Valores permitidos: robo_efectivo, robo_producto, cliente_sin_pago, "
                            + "delivery_no_entregado, faltante_caja, merma, otro");
        }
    }

    private EstadoIncidente parsearEstado(String valor, boolean obligatorio) {
        if (valor == null || valor.isBlank()) {
            if (obligatorio) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "estado es obligatorio");
            }
            return null;
        }
        try {
            return EstadoIncidente.valueOf(valor.trim().toLowerCase());
        } catch (IllegalArgumentException ex) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "estado inválido. Valores permitidos: reportado, en_investigacion, "
                            + "confirmado, descartado, recuperado");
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

    private IncidenteResponseDTO toResponseDTO(Incidente i) {
        IncidenteResponseDTO dto = new IncidenteResponseDTO();
        dto.setIdIncidente(i.getIdIncidente());
        dto.setTipo(i.getTipo().name());
        dto.setIdVenta(i.getIdVenta());
        dto.setIdCaja(i.getIdCaja());
        dto.setIdProducto(i.getIdProducto());
        dto.setCantidad(i.getCantidad());
        dto.setIdEmpleadoReporta(i.getIdEmpleadoReporta());
        dto.setIdEmpleadoInvolucrado(i.getIdEmpleadoInvolucrado());
        dto.setIdRepartidor(i.getIdRepartidor());
        dto.setMontoPerdida(i.getMontoPerdida());
        dto.setMontoRecuperado(i.getMontoRecuperado());
        BigDecimal perdida = i.getMontoPerdida() != null ? i.getMontoPerdida() : BigDecimal.ZERO;
        BigDecimal recuperado = i.getMontoRecuperado() != null ? i.getMontoRecuperado() : BigDecimal.ZERO;
        dto.setPerdidaNeta(perdida.subtract(recuperado));
        dto.setDescripcion(i.getDescripcion());
        dto.setFechaIncidente(i.getFechaIncidente());
        dto.setEstado(i.getEstado().name());
        dto.setIdEmpleadoResuelve(i.getIdEmpleadoResuelve());
        dto.setFechaResolucion(i.getFechaResolucion());
        dto.setResolucion(i.getResolucion());
        return dto;
    }
}