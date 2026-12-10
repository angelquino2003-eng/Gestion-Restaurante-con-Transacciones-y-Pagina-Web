package jar.restaurante.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public class IncidenteResponseDTO {

    private Integer idIncidente;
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
    private BigDecimal perdidaNeta;
    private String descripcion;
    private LocalDateTime fechaIncidente;
    private String estado;
    private Integer idEmpleadoResuelve;
    private LocalDateTime fechaResolucion;
    private String resolucion;

    public Integer getIdIncidente() {
        return idIncidente;
    }

    public void setIdIncidente(Integer idIncidente) {
        this.idIncidente = idIncidente;
    }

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

    public BigDecimal getPerdidaNeta() {
        return perdidaNeta;
    }

    public void setPerdidaNeta(BigDecimal perdidaNeta) {
        this.perdidaNeta = perdidaNeta;
    }

    public String getDescripcion() {
        return descripcion;
    }

    public void setDescripcion(String descripcion) {
        this.descripcion = descripcion;
    }

    public LocalDateTime getFechaIncidente() {
        return fechaIncidente;
    }

    public void setFechaIncidente(LocalDateTime fechaIncidente) {
        this.fechaIncidente = fechaIncidente;
    }

    public String getEstado() {
        return estado;
    }

    public void setEstado(String estado) {
        this.estado = estado;
    }

    public Integer getIdEmpleadoResuelve() {
        return idEmpleadoResuelve;
    }

    public void setIdEmpleadoResuelve(Integer idEmpleadoResuelve) {
        this.idEmpleadoResuelve = idEmpleadoResuelve;
    }

    public LocalDateTime getFechaResolucion() {
        return fechaResolucion;
    }

    public void setFechaResolucion(LocalDateTime fechaResolucion) {
        this.fechaResolucion = fechaResolucion;
    }

    public String getResolucion() {
        return resolucion;
    }

    public void setResolucion(String resolucion) {
        this.resolucion = resolucion;
    }
}