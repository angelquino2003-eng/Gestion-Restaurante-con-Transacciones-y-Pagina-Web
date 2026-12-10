package jar.restaurante.backend.dto;

import java.math.BigDecimal;

public class TopVendidoDTO {
    private String tipoItem;
    private Integer idItem;
    private String nombre;
    private String categoria;
    private Long unidadesVendidas;
    private BigDecimal totalRecaudado;

    public String getTipoItem() { return tipoItem; }
    public void setTipoItem(String tipoItem) { this.tipoItem = tipoItem; }

    public Integer getIdItem() { return idItem; }
    public void setIdItem(Integer idItem) { this.idItem = idItem; }

    public String getNombre() { return nombre; }
    public void setNombre(String nombre) { this.nombre = nombre; }

    public String getCategoria() { return categoria; }
    public void setCategoria(String categoria) { this.categoria = categoria; }

    public Long getUnidadesVendidas() { return unidadesVendidas; }
    public void setUnidadesVendidas(Long unidadesVendidas) { this.unidadesVendidas = unidadesVendidas; }

    public BigDecimal getTotalRecaudado() { return totalRecaudado; }
    public void setTotalRecaudado(BigDecimal totalRecaudado) { this.totalRecaudado = totalRecaudado; }
}