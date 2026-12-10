package jar.restaurante.backend.dto;

import java.math.BigDecimal;

public class RegistrarPagoRequestDTO {

    private Integer idVenta;
    private Integer idMetodo;
    private Integer idCaja;
    private Integer idEmpleado;
    private BigDecimal monto;
    private BigDecimal montoRecibido;
    private String codigoOperacion;
    // true (por defecto para personal) confirma al instante; false lo deja pendiente de revisión
    private Boolean confirmar;

    public Integer getIdVenta() {
        return idVenta;
    }

    public void setIdVenta(Integer idVenta) {
        this.idVenta = idVenta;
    }

    public Integer getIdMetodo() {
        return idMetodo;
    }

    public void setIdMetodo(Integer idMetodo) {
        this.idMetodo = idMetodo;
    }

    public Integer getIdCaja() {
        return idCaja;
    }

    public void setIdCaja(Integer idCaja) {
        this.idCaja = idCaja;
    }

    public Integer getIdEmpleado() {
        return idEmpleado;
    }

    public void setIdEmpleado(Integer idEmpleado) {
        this.idEmpleado = idEmpleado;
    }

    public BigDecimal getMonto() {
        return monto;
    }

    public void setMonto(BigDecimal monto) {
        this.monto = monto;
    }

    public BigDecimal getMontoRecibido() {
        return montoRecibido;
    }

    public void setMontoRecibido(BigDecimal montoRecibido) {
        this.montoRecibido = montoRecibido;
    }

    public String getCodigoOperacion() {
        return codigoOperacion;
    }

    public void setCodigoOperacion(String codigoOperacion) {
        this.codigoOperacion = codigoOperacion;
    }

    public Boolean getConfirmar() {
        return confirmar;
    }

    public void setConfirmar(Boolean confirmar) {
        this.confirmar = confirmar;
    }
}