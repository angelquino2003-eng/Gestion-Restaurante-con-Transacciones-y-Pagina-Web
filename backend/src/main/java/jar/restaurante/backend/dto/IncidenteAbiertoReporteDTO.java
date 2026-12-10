package jar.restaurante.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public class IncidenteAbiertoReporteDTO {

    private Integer idIncidente;
    private String tipo;
    private LocalDateTime fechaIncidente;
    private BigDecimal montoPerdida;
    private String estado;
    private String reportadoPor;
    private String empleadoInvolucrado;
    private Integer idVenta;
    private Integer idCaja;
    private String descripcion;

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

    public LocalDateTime getFechaIncidente() {
        return fechaIncidente;
    }

    public void setFechaIncidente(LocalDateTime fechaIncidente) {
        this.fechaIncidente = fechaIncidente;
    }

    public BigDecimal getMontoPerdida() {
        return montoPerdida;
    }

    public void setMontoPerdida(BigDecimal montoPerdida) {
        this.montoPerdida = montoPerdida;
    }

    public String getEstado() {
        return estado;
    }

    public void setEstado(String estado) {
        this.estado = estado;
    }

    public String getReportadoPor() {
        return reportadoPor;
    }

    public void setReportadoPor(String reportadoPor) {
        this.reportadoPor = reportadoPor;
    }

    public String getEmpleadoInvolucrado() {
        return empleadoInvolucrado;
    }

    public void setEmpleadoInvolucrado(String empleadoInvolucrado) {
        this.empleadoInvolucrado = empleadoInvolucrado;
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

    public String getDescripcion() {
        return descripcion;
    }

    public void setDescripcion(String descripcion) {
        this.descripcion = descripcion;
    }
}