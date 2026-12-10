package jar.restaurante.backend.dto;

import java.math.BigDecimal;

public class AbrirCajaRequestDTO {

    private Integer idEmpleado;
    private BigDecimal montoInicial;
    private String observaciones;

    public Integer getIdEmpleado() { return idEmpleado; }
    public void setIdEmpleado(Integer idEmpleado) { this.idEmpleado = idEmpleado; }

    public BigDecimal getMontoInicial() { return montoInicial; }
    public void setMontoInicial(BigDecimal montoInicial) { this.montoInicial = montoInicial; }

    public String getObservaciones() { return observaciones; }
    public void setObservaciones(String observaciones) { this.observaciones = observaciones; }
}