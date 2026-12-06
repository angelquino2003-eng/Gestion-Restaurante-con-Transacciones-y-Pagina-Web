package jar.restaurante.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record LoginRequest(
        @NotBlank @Size(max = 80) String username,
        // BCrypt solo admite hasta 72 bytes de clave
        @NotBlank @Size(max = 72) String password) {
}