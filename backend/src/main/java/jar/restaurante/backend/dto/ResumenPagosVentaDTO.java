package jar.restaurante.backend.dto;

import java.math.BigDecimal;
import java.util.List;

public class ResumenPagosVentaDTO {

    private Integer idVenta;
    private String estadoVenta;
    private BigDecimal totalVenta;
    private BigDecimal totalPagado;
    private BigDecimal saldoPendiente;
    private boolean pagadoCompleto;
    private List<PagoResponseDTO> pagos;

    public Integer getIdVenta() {
        return idVenta;
    }

    public void setIdVenta(Integer idVenta) {
        this.idVenta = idVenta;
    }

    public String getEstadoVenta() {
        return estadoVenta;
    }

    public void setEstadoVenta(String estadoVenta) {
        this.estadoVenta = estadoVenta;
    }

    public BigDecimal getTotalVenta() {
        return totalVenta;
    }

    public void setTotalVenta(BigDecimal totalVenta) {
        this.totalVenta = totalVenta;
    }

    public BigDecimal getTotalPagado() {
        return totalPagado;
    }

    public void setTotalPagado(BigDecimal totalPagado) {
        this.totalPagado = totalPagado;
    }

    public BigDecimal getSaldoPendiente() {
        return saldoPendiente;
    }

    public void setSaldoPendiente(BigDecimal saldoPendiente) {
        this.saldoPendiente = saldoPendiente;
    }

    public boolean isPagadoCompleto() {
        return pagadoCompleto;
    }

    public void setPagadoCompleto(boolean pagadoCompleto) {
        this.pagadoCompleto = pagadoCompleto;
    }

    public List<PagoResponseDTO> getPagos() {
        return pagos;
    }

    public void setPagos(List<PagoResponseDTO> pagos) {
        this.pagos = pagos;
    }
}