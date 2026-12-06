package jar.restaurante.backend.dto;

import java.time.LocalDateTime;

public record PedidoListoDTO(
        Integer idVenta,
        String tipoVenta,
        Integer mesa,
        String mesero,
        LocalDateTime horaListo
) {}