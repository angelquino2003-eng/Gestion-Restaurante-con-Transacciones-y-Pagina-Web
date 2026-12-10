package jar.restaurante.backend.dto;

import java.math.BigDecimal;

public class ResolverIncidenteRequestDTO {

    private String estado; // en_investigacion, confirmado, descartado, recuperado
    private String resolucion;
    private BigDecimal montoRecuperado;
    private Integer idEmpleadoResuelve;

    public String getEstado() {
        return estado;
    }

    public void setEstado(String estado) {
        this.estado = estado;
    }

    public String getResolucion() {
        return resolucion;
    }

    public void setResolucion(String resolucion) {
        this.resolucion = resolucion;
    }

    public BigDecimal getMontoRecuperado() {
        return montoRecuperado;
    }

    public void setMontoRecuperado(BigDecimal montoRecuperado) {
        this.montoRecuperado = montoRecuperado;
    }

    public Integer getIdEmpleadoResuelve() {
        return idEmpleadoResuelve;
    }

    public void setIdEmpleadoResuelve(Integer idEmpleadoResuelve) {
        this.idEmpleadoResuelve = idEmpleadoResuelve;
    }
}