package jar.restaurante.backend.dto;

public class GuardarClienteRequestDTO {

    private String tipoCliente; // "natural" o "empresa" (por defecto "natural" al crear)
    private String nombre;
    private String tipoDocumento; // "DNI", "CE", "PASAPORTE", "RUC"
    private String numeroDocumento;
    private String contacto;
    private String telefono;
    private String email;
    private String direccionDefault;

    public String getTipoCliente() {
        return tipoCliente;
    }

    public void setTipoCliente(String tipoCliente) {
        this.tipoCliente = tipoCliente;
    }

    public String getNombre() {
        return nombre;
    }

    public void setNombre(String nombre) {
        this.nombre = nombre;
    }

    public String getTipoDocumento() {
        return tipoDocumento;
    }

    public void setTipoDocumento(String tipoDocumento) {
        this.tipoDocumento = tipoDocumento;
    }

    public String getNumeroDocumento() {
        return numeroDocumento;
    }

    public void setNumeroDocumento(String numeroDocumento) {
        this.numeroDocumento = numeroDocumento;
    }

    public String getContacto() {
        return contacto;
    }

    public void setContacto(String contacto) {
        this.contacto = contacto;
    }

    public String getTelefono() {
        return telefono;
    }

    public void setTelefono(String telefono) {
        this.telefono = telefono;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getDireccionDefault() {
        return direccionDefault;
    }

    public void setDireccionDefault(String direccionDefault) {
        this.direccionDefault = direccionDefault;
    }
}