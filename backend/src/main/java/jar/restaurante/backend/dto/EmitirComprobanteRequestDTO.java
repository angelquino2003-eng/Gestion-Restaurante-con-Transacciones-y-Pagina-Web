package jar.restaurante.backend.dto;

public class EmitirComprobanteRequestDTO {

    private Integer idVenta;
    private String tipoComprobante; // "boleta" o "factura"
    private String receptorDocumento; // opcional si la venta ya tiene cliente
    private String receptorNombre;    // opcional si la venta ya tiene cliente
    private Integer idEmpleado;       // opcional si viene en el JWT

    public Integer getIdVenta() {
        return idVenta;
    }

    public void setIdVenta(Integer idVenta) {
        this.idVenta = idVenta;
    }

    public String getTipoComprobante() {
        return tipoComprobante;
    }

    public void setTipoComprobante(String tipoComprobante) {
        this.tipoComprobante = tipoComprobante;
    }

    public String getReceptorDocumento() {
        return receptorDocumento;
    }

    public void setReceptorDocumento(String receptorDocumento) {
        this.receptorDocumento = receptorDocumento;
    }

    public String getReceptorNombre() {
        return receptorNombre;
    }

    public void setReceptorNombre(String receptorNombre) {
        this.receptorNombre = receptorNombre;
    }

    public Integer getIdEmpleado() {
        return idEmpleado;
    }

    public void setIdEmpleado(Integer idEmpleado) {
        this.idEmpleado = idEmpleado;
    }
}