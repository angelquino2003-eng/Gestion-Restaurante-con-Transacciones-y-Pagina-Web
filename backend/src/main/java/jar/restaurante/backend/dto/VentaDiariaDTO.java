package jar.restaurante.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record VentaDiariaDTO(
        LocalDate dia,
        String tipoVenta,
        Long numVentas,
        BigDecimal baseImponible,
        BigDecimal igv,
        BigDecimal total
) {}