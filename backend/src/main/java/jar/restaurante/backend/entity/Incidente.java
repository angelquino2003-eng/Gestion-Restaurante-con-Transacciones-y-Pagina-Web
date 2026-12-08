package jar.restaurante.backend.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "incidente")
public class Incidente {

    public enum TipoIncidente {
        robo_efectivo,
        robo_producto,
        cliente_sin_pago,
        delivery_no_entregado,
        faltante_caja,
        merma,
        otro
    }

    public enum EstadoIncidente {
        reportado,
        en_investigacion,
        confirmado,
        descartado,
        recuperado
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_incidente")
    private Integer idIncidente;

    @Enumerated(EnumType.STRING)
    @Column(name = "tipo", nullable = false)
    private TipoIncidente tipo;

    @Column(name = "id_venta")
    private Integer idVenta;

    @Column(name = "id_caja")
    private Integer idCaja;

    @Column(name = "id_producto")
    private Integer idProducto;

    @Column(name = "cantidad")
    private Integer cantidad;

    @Column(name = "id_empleado_reporta", nullable = false)
    private Integer idEmpleadoReporta;

    @Column(name = "id_empleado_involucrado")
    private Integer idEmpleadoInvolucrado;

    @Column(name = "id_repartidor")
    private Integer idRepartidor;

    @Column(name = "monto_perdida", nullable = false, precision = 10, scale = 2)
    private BigDecimal montoPerdida;

    @Column(name = "monto_recuperado", nullable = false, precision = 10, scale = 2)
    private BigDecimal montoRecuperado = BigDecimal.ZERO;

    @Column(name = "descripcion", nullable = false, length = 255)
    private String descripcion;

    @Column(name = "fecha_incidente", nullable = false, updatable = false)
    private LocalDateTime fechaIncidente;

    @Enumerated(EnumType.STRING)
    @Column(name = "estado", nullable = false)
    private EstadoIncidente estado = EstadoIncidente.reportado;

    @Column(name = "id_empleado_resuelve")
    private Integer idEmpleadoResuelve;

    @Column(name = "fecha_resolucion")
    private LocalDateTime fechaResolucion;

    @Column(name = "resolucion", length = 255)
    private String resolucion;

    public Incidente() {
    }

    @PrePersist
    protected void onCreate() {
        if (this.fechaIncidente == null) {
            this.fechaIncidente = LocalDateTime.now();
        }
        if (this.estado == null) {
            this.estado = EstadoIncidente.reportado;
        }
        if (this.montoRecuperado == null) {
            this.montoRecuperado = BigDecimal.ZERO;
        }
    }

    public Integer getIdIncidente() {
        return idIncidente;
    }

    public void setIdIncidente(Integer idIncidente) {
        this.idIncidente = idIncidente;
    }

    public TipoIncidente getTipo() {
        return tipo;
    }

    public void setTipo(TipoIncidente tipo) {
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

    public LocalDateTime getFechaIncidente() {
        return fechaIncidente;
    }

    public void setFechaIncidente(LocalDateTime fechaIncidente) {
        this.fechaIncidente = fechaIncidente;
    }

    public EstadoIncidente getEstado() {
        return estado;
    }

    public void setEstado(EstadoIncidente estado) {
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