package jar.restaurante.backend.controller;

import jakarta.persistence.EntityManager;
import jar.restaurante.backend.dto.AnularComprobanteRequestDTO;
import jar.restaurante.backend.dto.ComprobanteResponseDTO;
import jar.restaurante.backend.dto.EmitirComprobanteRequestDTO;
import jar.restaurante.backend.dto.SerieComprobanteResponseDTO;
import jar.restaurante.backend.entity.Bitacora;
import jar.restaurante.backend.entity.Bitacora.TipoAccion;
import jar.restaurante.backend.entity.Comprobante;
import jar.restaurante.backend.entity.Comprobante.EstadoComprobante;
import jar.restaurante.backend.entity.SerieComprobante;
import jar.restaurante.backend.entity.SerieComprobante.TipoComprobante;
import jar.restaurante.backend.entity.Venta;
import jar.restaurante.backend.repository.BitacoraRepository;
import jar.restaurante.backend.repository.ComprobanteRepository;
import jar.restaurante.backend.repository.SerieComprobanteRepository;
import jar.restaurante.backend.repository.VentaRepository;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;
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
@RequestMapping("/api/comprobantes")
public class ComprobanteController {

    private static final Pattern PATRON_RUC = Pattern.compile("^[0-9]{11}$");

    private final ComprobanteRepository comprobanteRepository;
    private final SerieComprobanteRepository serieRepository;
    private final VentaRepository ventaRepository;
    private final BitacoraRepository bitacoraRepository;
    private final EntityManager entityManager;

    public ComprobanteController(
            ComprobanteRepository comprobanteRepository,
            SerieComprobanteRepository serieRepository,
            VentaRepository ventaRepository,
            BitacoraRepository bitacoraRepository,
            EntityManager entityManager) {
        this.comprobanteRepository = comprobanteRepository;
        this.serieRepository = serieRepository;
        this.ventaRepository = ventaRepository;
        this.bitacoraRepository = bitacoraRepository;
        this.entityManager = entityManager;
    }

    @GetMapping("/series")
    @Transactional(readOnly = true)
    public List<SerieComprobanteResponseDTO> listarSeriesActivas() {
        List<SerieComprobante> series = serieRepository.findByActivoTrueOrderByIdSerieAsc();
        List<SerieComprobanteResponseDTO> resultado = new ArrayList<>();
        for (SerieComprobante s : series) {
            SerieComprobanteResponseDTO dto = new SerieComprobanteResponseDTO();
            dto.setIdSerie(s.getIdSerie());
            dto.setTipoComprobante(s.getTipoComprobante().name());
            dto.setSerie(s.getSerie());
            dto.setUltimoNumero(s.getUltimoNumero());
            dto.setActivo(s.getActivo());
            resultado.add(dto);
        }
        return resultado;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public List<ComprobanteResponseDTO> listarComprobantes(
            @RequestParam(required = false) String tipo,
            @RequestParam(required = false) String estado,
            @RequestParam(required = false) Integer idVenta) {

        TipoComprobante tipoEnum = parsearTipo(tipo, false);
        EstadoComprobante estadoEnum = parsearEstado(estado);

        List<Comprobante> comprobantes = comprobanteRepository.buscarConFiltros(tipoEnum, estadoEnum, idVenta);
        List<ComprobanteResponseDTO> resultado = new ArrayList<>();
        for (Comprobante c : comprobantes) {
            resultado.add(toResponseDTO(c));
        }
        return resultado;
    }

    @GetMapping("/{id}")
    @Transactional(readOnly = true)
    public ComprobanteResponseDTO obtenerPorId(@PathVariable Integer id) {
        Comprobante comprobante = comprobanteRepository.findByIdWithSerie(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Comprobante no encontrado: " + id));
        return toResponseDTO(comprobante);
    }

    @GetMapping("/venta/{idVenta}")
    @Transactional(readOnly = true)
    public ComprobanteResponseDTO obtenerPorVenta(@PathVariable Integer idVenta) {
        Comprobante comprobante = comprobanteRepository.findByIdVentaWithSerie(idVenta)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "La venta " + idVenta + " no tiene comprobante emitido"));
        return toResponseDTO(comprobante);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public ComprobanteResponseDTO emitirComprobante(
            @RequestBody EmitirComprobanteRequestDTO request,
            Authentication authentication) {

        if (request == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El cuerpo de la petición es obligatorio");
        }
        if (request.getIdVenta() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "idVenta es obligatorio");
        }

        TipoComprobante tipo = parsearTipo(request.getTipoComprobante(), true);

        Integer idEmpleado = resolverIdEmpleado(request.getIdEmpleado(), authentication);
        if (idEmpleado == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "idEmpleado es obligatorio");
        }
        validarExisteEmpleado(idEmpleado);

        Venta venta = ventaRepository.findById(request.getIdVenta())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Venta no encontrada: " + request.getIdVenta()));

        if ("cancelado".equals(venta.getEstado()) || "perdida".equals(venta.getEstado())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "No se emite comprobante para una venta cancelada o perdida");
        }
        if (venta.getTotal() == null || venta.getTotal().compareTo(BigDecimal.ZERO) <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "La venta no tiene un monto mayor a 0 para facturar");
        }
        if (comprobanteRepository.existsByIdVenta(venta.getIdVenta())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "La venta " + venta.getIdVenta() + " ya tiene un comprobante emitido");
        }

        // Resuelve datos del receptor: prioriza datos del request si se envían, o los toma del cliente de la venta
        String receptorDoc = limpiarTexto(request.getReceptorDocumento(), 15, "receptorDocumento");
        String receptorNom = limpiarTexto(request.getReceptorNombre(), 150, "receptorNombre");
        String tipoCliente = null;

        if (venta.getIdCliente() != null) {
            DatosCliente cliente = obtenerDatosCliente(venta.getIdCliente());
            if (cliente != null) {
                tipoCliente = cliente.tipoCliente();
                if (receptorDoc == null) {
                    receptorDoc = cliente.numeroDocumento();
                }
                if (receptorNom == null) {
                    receptorNom = cliente.nombre();
                }
            }
        }

        if (tipo == TipoComprobante.factura) {
            boolean enviadoManual = request.getReceptorDocumento() != null && !request.getReceptorDocumento().isBlank();
            if (!enviadoManual && (tipoCliente == null || !"empresa".equals(tipoCliente))) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "La factura requiere un cliente empresa con RUC o enviar receptorDocumento (11 dígitos) y receptorNombre");
            }
            if (receptorDoc == null || !PATRON_RUC.matcher(receptorDoc).matches()) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "La factura requiere un RUC válido de 11 dígitos numéricos");
            }
            if (receptorNom == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "La factura requiere receptorNombre (razón social)");
            }
        }

        SerieComprobante serie = serieRepository
                .findFirstByTipoComprobanteAndActivoTrueOrderByIdSerieAsc(tipo)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.CONFLICT, "No hay una serie activa para tipo: " + tipo.name()));

        int nuevoCorrelativo = serie.getUltimoNumero() + 1;
        serie.setUltimoNumero(nuevoCorrelativo);
        serieRepository.saveAndFlush(serie);

        BigDecimal tasaIgv = venta.getTasaIgv() != null ? venta.getTasaIgv() : new BigDecimal("18.00");

        Comprobante comprobante = new Comprobante();
        comprobante.setIdVenta(venta.getIdVenta());
        comprobante.setTipoComprobante(tipo);
        comprobante.setSerieComprobante(serie);
        comprobante.setNumero(nuevoCorrelativo);
        comprobante.setReceptorDocumento(receptorDoc);
        comprobante.setReceptorNombre(receptorNom);
        comprobante.setTasaIgv(tasaIgv);
        comprobante.setBaseImponible(venta.getBaseImponible());
        comprobante.setIgv(venta.getIgv());
        comprobante.setTotal(venta.getTotal());
        comprobante.setEstado(EstadoComprobante.emitido);
        comprobante.setIdEmpleado(idEmpleado);

        Comprobante guardado = comprobanteRepository.saveAndFlush(comprobante);

        String codigoFormateado = formatearNumero(serie.getSerie(), nuevoCorrelativo);
        registrarBitacora(
                idEmpleado,
                venta.getIdVenta(),
                TipoAccion.emision_comprobante,
                tipo.name() + " " + codigoFormateado + " emitida por S/ " + venta.getTotal());

        return toResponseDTO(guardado);
    }

    @PatchMapping("/{id}/anular")
    @Transactional
    public ComprobanteResponseDTO anularComprobante(
            @PathVariable Integer id,
            @RequestBody AnularComprobanteRequestDTO request,
            Authentication authentication) {

        if (request == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El cuerpo de la petición es obligatorio");
        }

        String motivo = limpiarTexto(request.getMotivoAnulacion(), 150, "motivoAnulacion");
        if (motivo == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "motivoAnulacion es obligatorio");
        }

        Comprobante comprobante = comprobanteRepository.findByIdWithSerie(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Comprobante no encontrado: " + id));

        if (comprobante.getEstado() == EstadoComprobante.anulado) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El comprobante ya se encuentra anulado");
        }

        Integer idEmpleado = resolverIdEmpleado(request.getIdEmpleado(), authentication);
        if (idEmpleado == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "idEmpleado es obligatorio");
        }
        validarExisteEmpleado(idEmpleado);

        comprobante.setEstado(EstadoComprobante.anulado);
        comprobante.setMotivoAnulacion(motivo);

        Comprobante anulado = comprobanteRepository.saveAndFlush(comprobante);

        String codigoFormateado = formatearNumero(
                anulado.getSerieComprobante().getSerie(), anulado.getNumero());
        registrarBitacora(
                idEmpleado,
                anulado.getIdVenta(),
                TipoAccion.anulacion_comprobante,
                anulado.getTipoComprobante().name() + " " + codigoFormateado + " anulada: " + motivo);

        return toResponseDTO(anulado);
    }

    // --- Helpers internos ---

    private record DatosCliente(String tipoCliente, String numeroDocumento, String nombre) {
    }

    @SuppressWarnings("unchecked")
    private DatosCliente obtenerDatosCliente(Integer idCliente) {
        List<Object[]> filas = entityManager
                .createNativeQuery("SELECT tipo_cliente, numero_documento, nombre FROM cliente WHERE id_cliente = :id")
                .setParameter("id", idCliente)
                .getResultList();
        if (filas.isEmpty()) {
            return null;
        }
        Object[] fila = filas.get(0);
        String tipo = fila[0] != null ? fila[0].toString() : null;
        String doc = fila[1] != null ? fila[1].toString() : null;
        String nom = fila[2] != null ? fila[2].toString() : null;
        return new DatosCliente(tipo, doc, nom);
    }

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

    private TipoComprobante parsearTipo(String valor, boolean obligatorio) {
        if (valor == null || valor.isBlank()) {
            if (obligatorio) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "tipoComprobante es obligatorio (boleta o factura)");
            }
            return null;
        }
        try {
            return TipoComprobante.valueOf(valor.trim().toLowerCase());
        } catch (IllegalArgumentException ex) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "tipoComprobante inválido. Valores permitidos: boleta, factura");
        }
    }

    private EstadoComprobante parsearEstado(String valor) {
        if (valor == null || valor.isBlank()) {
            return null;
        }
        try {
            return EstadoComprobante.valueOf(valor.trim().toLowerCase());
        } catch (IllegalArgumentException ex) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "estado inválido. Valores permitidos: emitido, anulado");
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

    private String formatearNumero(String serie, Integer numero) {
        return serie + "-" + String.format("%08d", numero);
    }

    private ComprobanteResponseDTO toResponseDTO(Comprobante c) {
        ComprobanteResponseDTO dto = new ComprobanteResponseDTO();
        dto.setIdComprobante(c.getIdComprobante());
        dto.setIdVenta(c.getIdVenta());
        dto.setTipoComprobante(c.getTipoComprobante().name());
        dto.setIdSerie(c.getSerieComprobante().getIdSerie());
        dto.setSerie(c.getSerieComprobante().getSerie());
        dto.setNumero(c.getNumero());
        dto.setNumeroFormateado(formatearNumero(c.getSerieComprobante().getSerie(), c.getNumero()));
        dto.setFechaEmision(c.getFechaEmision());
        dto.setReceptorDocumento(c.getReceptorDocumento());
        dto.setReceptorNombre(c.getReceptorNombre());
        dto.setTasaIgv(c.getTasaIgv());
        dto.setBaseImponible(c.getBaseImponible());
        dto.setIgv(c.getIgv());
        dto.setTotal(c.getTotal());
        dto.setEstado(c.getEstado().name());
        dto.setMotivoAnulacion(c.getMotivoAnulacion());
        dto.setIdEmpleado(c.getIdEmpleado());
        return dto;
    }
}