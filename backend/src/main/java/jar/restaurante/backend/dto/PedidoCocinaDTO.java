package jar.restaurante.backend.dto;

import java.time.LocalDateTime;

public record PedidoCocinaDTO(
        Integer idVenta,
        String tipoVenta,
        Integer mesa,
        String estado,
        LocalDateTime fecha,
        String pedido
) {}