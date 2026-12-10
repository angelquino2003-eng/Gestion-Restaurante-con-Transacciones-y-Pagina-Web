package jar.restaurante.backend.controller;

import jakarta.persistence.EntityManager;
import jar.restaurante.backend.dto.AbrirCajaRequestDTO;
import jar.restaurante.backend.dto.CajaResponseDTO;
import jar.restaurante.backend.dto.CerrarCajaRequestDTO;
import jar.restaurante.backend.entity.Caja;
import jar.restaurante.backend.entity.Caja.EstadoCaja;
import jar.restaurante.backend.repository.CajaRepository;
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
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/cajas")
public class CajaController {

    private final CajaRepository cajaRepository;
    private final EntityManager entityManager;

    public CajaController(CajaRepository cajaRepository, EntityManager entityManager) {
        this.cajaRepository = cajaRepository;
        this.entityManager = entityManager;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public List<CajaResponseDTO> listarCajas() {
        List<Caja> cajas = cajaRepository.findAllByOrderByFechaAperturaDesc();
        List<CajaResponseDTO> resultado = new ArrayList<>();
        for (Caja caja : cajas) {
            resultado.add(toResponseDTO(caja));
        }
        return resultado;
    }

    @GetMapping("/{id}")
    @Transactional(readOnly = true)
    public CajaResponseDTO obtenerCajaPorId(@PathVariable Integer id) {
        Caja caja = cajaRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Caja no encontrada: " + id));
        return toResponseDTO(caja);
    }

    @GetMapping("/activa/empleado/{idEmpleado}")
    @Transactional(readOnly = true)
    public CajaResponseDTO obtenerCajaActivaPorEmpleado(@PathVariable Integer idEmpleado) {
        Caja caja = cajaRepository.findByIdEmpleadoAndEstado(idEmpleado, EstadoCaja.abierta)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "El empleado " + idEmpleado + " no tiene una caja abierta"));
        return toResponseDTO(caja);
    }

    @PostMapping("/abrir")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public CajaResponseDTO abrirCaja(
            @RequestBody AbrirCajaRequestDTO request,
            Authentication authentication) {

        if (request == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El cuerpo de la petición es obligatorio");
        }

        Integer idEmpleado = resolverIdEmpleado(request.getIdEmpleado(), authentication);
        if (idEmpleado == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "idEmpleado es obligatorio");
        }

        if (request.getMontoInicial() == null || request.getMontoInicial().compareTo(BigDecimal.ZERO) < 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "montoInicial es obligatorio y no puede ser negativo");
        }

        String observaciones = limpiarObservaciones(request.getObservaciones());

        validarExisteEmpleado(idEmpleado);

        if (cajaRepository.existsByIdEmpleadoAndEstado(idEmpleado, EstadoCaja.abierta)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "El empleado " + idEmpleado + " ya tiene una caja abierta");
        }

        Caja caja = new Caja();
        caja.setIdEmpleado(idEmpleado);
        caja.setMontoInicial(request.getMontoInicial());
        caja.setEstado(EstadoCaja.abierta);
        caja.setObservaciones(observaciones);

        Caja guardada = cajaRepository.saveAndFlush(caja);
        entityManager.refresh(guardada);

        return toResponseDTO(guardada);
    }

    @PatchMapping("/{id}/cerrar")
    @Transactional
    public CajaResponseDTO cerrarCaja(
            @PathVariable Integer id,
            @RequestBody CerrarCajaRequestDTO request,
            Authentication authentication) {

        if (request == null || request.getMontoFinal() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "montoFinal es obligatorio");
        }
        if (request.getMontoFinal().compareTo(BigDecimal.ZERO) < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "montoFinal no puede ser negativo");
        }

        Caja caja = cajaRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Caja no encontrada: " + id));

        if (caja.getEstado() != EstadoCaja.abierta) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La caja ya se encuentra cerrada");
        }

        // Si el JWT trae idEmpleado y es CAJERA, solo puede cerrar su propia caja
        Integer idEmpleadoToken = extraerIdEmpleadoDeJwt(authentication);
        if (idEmpleadoToken != null
                && !tieneRol(authentication, "ROLE_ADMIN")
                && !tieneRol(authentication, "ROLE_GERENTE")
                && !idEmpleadoToken.equals(caja.getIdEmpleado())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "Solo puedes cerrar tu propia caja");
        }

        BigDecimal efectivoCobrado = obtenerEfectivoCobrado(caja.getIdCaja());
        BigDecimal montoEsperado = caja.getMontoInicial().add(efectivoCobrado);

        String observaciones = limpiarObservaciones(request.getObservaciones());
        if (observaciones != null) {
            caja.setObservaciones(observaciones);
        }

        caja.setMontoEsperado(montoEsperado);
        caja.setMontoFinal(request.getMontoFinal());
        caja.setFechaCierre(LocalDateTime.now());
        caja.setEstado(EstadoCaja.cerrada);

        Caja cerrada = cajaRepository.saveAndFlush(caja);
        entityManager.refresh(cerrada);

        return toResponseDTO(cerrada, efectivoCobrado);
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

    private void validarExisteEmpleado(Integer idEmpleado) {
        Number count = (Number) entityManager
                .createNativeQuery("SELECT COUNT(*) FROM empleado WHERE id_empleado = :id")
                .setParameter("id", idEmpleado)
                .getSingleResult();
        if (count == null || count.longValue() == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Empleado no encontrado: " + idEmpleado);
        }
    }

    private String limpiarObservaciones(String observaciones) {
        if (observaciones == null || observaciones.isBlank()) {
            return null;
        }
        String limpia = observaciones.trim();
        if (limpia.length() > 200) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "observaciones no puede superar los 200 caracteres");
        }
        return limpia;
    }

    private BigDecimal obtenerEfectivoCobrado(Integer idCaja) {
        BigDecimal cobrado = cajaRepository.calcularEfectivoCobrado(idCaja);
        return cobrado != null ? cobrado : BigDecimal.ZERO;
    }

    private CajaResponseDTO toResponseDTO(Caja caja) {
        return toResponseDTO(caja, obtenerEfectivoCobrado(caja.getIdCaja()));
    }

    private CajaResponseDTO toResponseDTO(Caja caja, BigDecimal efectivoCobrado) {
        CajaResponseDTO dto = new CajaResponseDTO();
        dto.setIdCaja(caja.getIdCaja());
        dto.setIdEmpleado(caja.getIdEmpleado());
        dto.setEstado(caja.getEstado() != null ? caja.getEstado().name() : null);
        dto.setFechaApertura(caja.getFechaApertura());
        dto.setFechaCierre(caja.getFechaCierre());
        dto.setMontoInicial(caja.getMontoInicial());
        dto.setEfectivoCobrado(efectivoCobrado);
        dto.setMontoEsperado(caja.getMontoEsperado());
        dto.setMontoFinal(caja.getMontoFinal());
        dto.setDiferencia(caja.getDiferencia());
        dto.setObservaciones(caja.getObservaciones());
        return dto;
    }
}