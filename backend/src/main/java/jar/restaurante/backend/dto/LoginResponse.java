package jar.restaurante.backend.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record LoginResponse(
        String token,
        String tipo,
        String username,
        String rol,
        Integer idUsuario,
        Integer idEmpleado,
        Integer idCliente,
        Integer idRepartidor) {
}