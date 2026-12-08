package jar.restaurante.backend.dto;

public class MetodoPagoResponseDTO {

    private Integer idMetodo;
    private String nombre;
    private Boolean esEfectivo;
    private Boolean activo;

    public Integer getIdMetodo() {
        return idMetodo;
    }

    public void setIdMetodo(Integer idMetodo) {
        this.idMetodo = idMetodo;
    }

    public String getNombre() {
        return nombre;
    }

    public void setNombre(String nombre) {
        this.nombre = nombre;
    }

    public Boolean getEsEfectivo() {
        return esEfectivo;
    }

    public void setEsEfectivo(Boolean esEfectivo) {
        this.esEfectivo = esEfectivo;
    }

    public Boolean getActivo() {
        return activo;
    }

    public void setActivo(Boolean activo) {
        this.activo = activo;
    }
}