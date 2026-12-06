
package jar.restaurante.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record ResumenCajaDTO(
        Integer idCaja,
        String cajero,
        String estado,
        LocalDateTime fechaApertura,
        LocalDateTime fechaCierre,
        BigDecimal montoInicial,
        BigDecimal efectivoCobrado,
        BigDecimal montoEsperado,
        BigDecimal montoFinal,
        BigDecimal diferencia
) {}