package jar.restaurante.backend.dto;

import java.math.BigDecimal;

public class RegistrarIncidenteRequestDTO {

    private String tipo;
    private Integer idVenta;
    private Integer idCaja;
    private Integer idProducto;
    private Integer cantidad;
    private Integer idEmpleadoReporta;
    private Integer idEmpleadoInvolucrado;
    private Integer idRepartidor;
    private BigDecimal montoPerdida;
    private BigDecimal montoRecuperado;
    private String descripcion;

    public String getTipo() {
        return tipo;
    }

    public void setTipo(String tipo) {
        this.tipo = tipo;
    }

    public Integer getIdVenta() {
        return idVenta;
    }

    public void setIdVenta(Integer idVenta) {
        this.idVenta = idVenta;
    }

    public Integer getIdCaja() {
        return idCaja;
    }

    public void setIdCaja(Integer idCaja) {
        this.idCaja = idCaja;
    }

    public Integer getIdProducto() {
        return idProducto;
    }

    public void setIdProducto(Integer idProducto) {
        this.idProducto = idProducto;
    }

    public Integer getCantidad() {
        return cantidad;
    }

    public void setCantidad(Integer cantidad) {
        this.cantidad = cantidad;
    }

    public Integer getIdEmpleadoReporta() {
        return idEmpleadoReporta;
    }

    public void setIdEmpleadoReporta(Integer idEmpleadoReporta) {
        this.idEmpleadoReporta = idEmpleadoReporta;
    }

    public Integer getIdEmpleadoInvolucrado() {
        return idEmpleadoInvolucrado;
    }

    public void setIdEmpleadoInvolucrado(Integer idEmpleadoInvolucrado) {
        this.idEmpleadoInvolucrado = idEmpleadoInvolucrado;
    }

    public Integer getIdRepartidor() {
        return idRepartidor;
    }

    public void setIdRepartidor(Integer idRepartidor) {
        this.idRepartidor = idRepartidor;
    }

    public BigDecimal getMontoPerdida() {
        return montoPerdida;
    }

    public void setMontoPerdida(BigDecimal montoPerdida) {
        this.montoPerdida = montoPerdida;
    }

    public BigDecimal getMontoRecuperado() {
        return montoRecuperado;
    }

    public void setMontoRecuperado(BigDecimal montoRecuperado) {
        this.montoRecuperado = montoRecuperado;
    }

    public String getDescripcion() {
        return descripcion;
    }

    public void setDescripcion(String descripcion) {
        this.descripcion = descripcion;
    }
}