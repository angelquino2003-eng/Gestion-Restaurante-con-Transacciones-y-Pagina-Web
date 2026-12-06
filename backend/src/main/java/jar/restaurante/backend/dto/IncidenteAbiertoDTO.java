package jar.restaurante.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record IncidenteAbiertoDTO(
        Integer idIncidente,
        String tipo,
        LocalDateTime fechaIncidente,
        BigDecimal montoPerdida,
        String estado,
        String reportadoPor,
        String empleadoInvolucrado,
        Integer idVenta,
        Integer idCaja,
        String descripcion
) {}