package jar.restaurante.backend.controller;

import jakarta.persistence.EntityManager;
import jakarta.persistence.Query;
import jar.restaurante.backend.dto.BitacoraDTO;
import jar.restaurante.backend.dto.IncidenteAbiertoDTO;
import jar.restaurante.backend.dto.OperacionActualReporteDTO;
import jar.restaurante.backend.dto.ResumenCajaDTO;
import jar.restaurante.backend.dto.TopVendidoDTO;
import jar.restaurante.backend.dto.VentaDiariaDTO;
import jar.restaurante.backend.service.VistasService;
import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/reportes")
public class ReporteController {

    private final VistasService vistasService;
    private final EntityManager entityManager;

    public ReporteController(VistasService vistasService, EntityManager entityManager) {
        this.vistasService = vistasService;
        this.entityManager = entityManager;
    }

    // Vista v_resumen_caja
    @GetMapping("/cajas")
    public List<ResumenCajaDTO> resumenCajas(@RequestParam(required = false) String estado) {
        return vistasService.listarResumenCajas(estado);
    }

    // Vista v_ventas_diarias
    @GetMapping("/ventas-diarias")
    public List<VentaDiariaDTO> ventasDiarias(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate desde,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate hasta) {
        return vistasService.listarVentasDiarias(desde, hasta);
    }

    // Vista v_incidentes_abiertos
    @GetMapping("/incidentes-abiertos")
    public List<IncidenteAbiertoDTO> incidentesAbiertos() {
        return vistasService.listarIncidentesAbiertos();
    }

    // Vistas v_mesas_libres + v_pedidos_cocina + v_pedidos_listos
    @GetMapping("/operacion-actual")
    public OperacionActualReporteDTO operacionActual() {
        return vistasService.obtenerOperacionActual();
    }

    // Ranking de platos y combos más vendidos
    @GetMapping("/top-vendidos")
    public List<TopVendidoDTO> topVendidos(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate desde,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate hasta,
            @RequestParam(defaultValue = "15") int limite) {

        StringBuilder sql = new StringBuilder("""
            SELECT
                CASE WHEN dv.id_producto IS NOT NULL THEN 'producto' ELSE 'combo' END AS tipo_item,
                COALESCE(dv.id_producto, dv.id_combo) AS id_item,
                COALESCE(p.nombre, CONCAT('[Combo] ', c.nombre)) AS nombre,
                COALESCE(cat.nombre, 'Combos') AS categoria,
                SUM(dv.cantidad) AS unidades_vendidas,
                SUM(dv.cantidad * dv.precio_unitario) AS total_recaudado
            FROM detalle_venta dv
            JOIN venta v ON v.id_venta = dv.id_venta
            LEFT JOIN producto p ON p.id_producto = dv.id_producto
            LEFT JOIN categoria cat ON cat.id_categoria = p.id_categoria
            LEFT JOIN combo c ON c.id_combo = dv.id_combo
            WHERE v.estado NOT IN ('cancelado', 'perdida')
            """);

        if (desde != null) {
            sql.append(" AND v.fecha_venta >= :desdeTs ");
        }
        if (hasta != null) {
            sql.append(" AND v.fecha_venta < :hastaTs ");
        }

        sql.append("""
            GROUP BY
                dv.id_producto,
                dv.id_combo,
                p.nombre,
                c.nombre,
                cat.nombre
            ORDER BY unidades_vendidas DESC, total_recaudado DESC
            """);

        Query query = entityManager.createNativeQuery(sql.toString());
        if (desde != null) {
            query.setParameter("desdeTs", Timestamp.valueOf(desde.atStartOfDay()));
        }
        if (hasta != null) {
            query.setParameter("hastaTs", Timestamp.valueOf(hasta.plusDays(1).atStartOfDay()));
        }
        query.setMaxResults(Math.max(1, Math.min(limite, 100)));

        @SuppressWarnings("unchecked")
        List<Object[]> rows = query.getResultList();

        List<TopVendidoDTO> resultado = new ArrayList<>();
        for (Object[] r : rows) {
            TopVendidoDTO dto = new TopVendidoDTO();
            dto.setTipoItem(r[0] != null ? r[0].toString() : "producto");
            dto.setIdItem(r[1] != null ? ((Number) r[1]).intValue() : null);
            dto.setNombre(r[2] != null ? r[2].toString() : "Ítem");
            dto.setCategoria(r[3] != null ? r[3].toString() : "General");
            dto.setUnidadesVendidas(r[4] != null ? ((Number) r[4]).longValue() : 0L);
            dto.setTotalRecaudado(r[5] != null ? new BigDecimal(r[5].toString()) : BigDecimal.ZERO);
            resultado.add(dto);
        }
        return resultado;
    }

    // Logs de auditoría desde la tabla bitacora
    @GetMapping("/bitacora")
    public List<BitacoraDTO> listarBitacora(
            @RequestParam(required = false) String tipoAccion,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate desde,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate hasta,
            @RequestParam(defaultValue = "100") int limite) {

        StringBuilder sql = new StringBuilder("""
            SELECT
                b.id_bitacora,
                b.id_empleado,
                COALESCE(e.nombre, 'Sistema') AS empleado,
                b.id_venta,
                CAST(b.tipo_accion AS CHAR) AS tipo_accion,
                b.descripcion,
                b.fecha
            FROM bitacora b
            LEFT JOIN empleado e ON e.id_empleado = b.id_empleado
            WHERE 1 = 1
            """);

        if (tipoAccion != null && !tipoAccion.isBlank()) {
            sql.append(" AND b.tipo_accion = :tipoAccion ");
        }
        if (desde != null) {
            sql.append(" AND b.fecha >= :desdeTs ");
        }
        if (hasta != null) {
            sql.append(" AND b.fecha < :hastaTs ");
        }

        sql.append(" ORDER BY b.fecha DESC, b.id_bitacora DESC ");

        Query query = entityManager.createNativeQuery(sql.toString());
        if (tipoAccion != null && !tipoAccion.isBlank()) {
            query.setParameter("tipoAccion", tipoAccion.trim());
        }
        if (desde != null) {
            query.setParameter("desdeTs", Timestamp.valueOf(desde.atStartOfDay()));
        }
        if (hasta != null) {
            query.setParameter("hastaTs", Timestamp.valueOf(hasta.plusDays(1).atStartOfDay()));
        }
        query.setMaxResults(Math.max(1, Math.min(limite, 300)));

        @SuppressWarnings("unchecked")
        List<Object[]> rows = query.getResultList();

        List<BitacoraDTO> resultado = new ArrayList<>();
        for (Object[] r : rows) {
            BitacoraDTO dto = new BitacoraDTO();
            dto.setIdBitacora(r[0] != null ? ((Number) r[0]).intValue() : null);
            dto.setIdEmpleado(r[1] != null ? ((Number) r[1]).intValue() : null);
            dto.setEmpleado(r[2] != null ? r[2].toString() : "Sistema");
            dto.setIdVenta(r[3] != null ? ((Number) r[3]).intValue() : null);
            dto.setTipoAccion(r[4] != null ? r[4].toString() : "otro");
            dto.setDescripcion(r[5] != null ? r[5].toString() : "");
            dto.setFecha(convertirFecha(r[6]));
            resultado.add(dto);
        }
        return resultado;
    }

    private LocalDateTime convertirFecha(Object valor) {
        if (valor == null) return null;
        if (valor instanceof Timestamp ts) return ts.toLocalDateTime();
        if (valor instanceof LocalDateTime ldt) return ldt;
        if (valor instanceof OffsetDateTime odt) return odt.toLocalDateTime();
        if (valor instanceof Instant inst) return LocalDateTime.ofInstant(inst, ZoneId.systemDefault());
        if (valor instanceof Date date) return new Timestamp(date.getTime()).toLocalDateTime();
        String texto = valor.toString().trim().replace(" ", "T");
        if (texto.length() > 19) {
            texto = texto.substring(0, 19);
        }
        return LocalDateTime.parse(texto);
    }
}