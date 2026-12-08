package jar.restaurante.backend.dto;

import jakarta.validation.constraints.NotBlank;

public class CambiarEstadoMesaDTO {

    @NotBlank(message = "El estado es obligatorio")
    private String estado;

    public String getEstado() {
        return estado;
    }

    public void setEstado(String estado) {
        this.estado = estado;
    }
}