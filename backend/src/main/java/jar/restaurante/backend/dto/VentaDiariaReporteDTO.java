package jar.restaurante.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public class VentaDiariaReporteDTO {

    private LocalDate dia;
    private String tipoVenta;
    private Long numVentas;
    private BigDecimal baseImponible;
    private BigDecimal igv;
    private BigDecimal total;

    public LocalDate getDia() {
        return dia;
    }

    public void setDia(LocalDate dia) {
        this.dia = dia;
    }

    public String getTipoVenta() {
        return tipoVenta;
    }

    public void setTipoVenta(String tipoVenta) {
        this.tipoVenta = tipoVenta;
    }

    public Long getNumVentas() {
        return numVentas;
    }

    public void setNumVentas(Long numVentas) {
        this.numVentas = numVentas;
    }

    public BigDecimal getBaseImponible() {
        return baseImponible;
    }

    public void setBaseImponible(BigDecimal baseImponible) {
        this.baseImponible = baseImponible;
    }

    public BigDecimal getIgv() {
        return igv;
    }

    public void setIgv(BigDecimal igv) {
        this.igv = igv;
    }

    public BigDecimal getTotal() {
        return total;
    }

    public void setTotal(BigDecimal total) {
        this.total = total;
    }
}