package jar.restaurante.backend.dto;

import java.math.BigDecimal;

public class CerrarCajaRequestDTO {

    private BigDecimal montoFinal;
    private String observaciones;

    public BigDecimal getMontoFinal() { return montoFinal; }
    public void setMontoFinal(BigDecimal montoFinal) { this.montoFinal = montoFinal; }

    public String getObservaciones() { return observaciones; }
    public void setObservaciones(String observaciones) { this.observaciones = observaciones; }
}