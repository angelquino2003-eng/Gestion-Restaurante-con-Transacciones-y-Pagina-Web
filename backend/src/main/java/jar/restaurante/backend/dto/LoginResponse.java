package jar.restaurante.backend.dto;

public record LoginResponse(String token, String tipo, String username, String rol) {
}