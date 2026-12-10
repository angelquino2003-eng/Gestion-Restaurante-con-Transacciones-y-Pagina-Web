package jar.restaurante.backend.service;

import jar.restaurante.backend.dto.IncidenteAbiertoDTO;
import jar.restaurante.backend.dto.MesaLibreDTO;
import jar.restaurante.backend.dto.OperacionActualReporteDTO;
import jar.restaurante.backend.dto.PedidoCocinaDTO;
import jar.restaurante.backend.dto.PedidoListoDTO;
import jar.restaurante.backend.dto.ResumenCajaDTO;
import jar.restaurante.backend.dto.VentaDiariaDTO;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class VistasService {

    private final JdbcClient jdbcClient;

    public VistasService(JdbcClient jdbcClient) {
        this.jdbcClient = jdbcClient;
    }

    public List<MesaLibreDTO> listarMesasLibres() {
        return jdbcClient.sql("""
                SELECT id_mesa, numero, capacidad
                FROM v_mesas_libres
                ORDER BY numero ASC
                """)
                .query(MesaLibreDTO.class)
                .list();
    }

    public List<PedidoCocinaDTO> listarPedidosCocina() {
        return jdbcClient.sql("""
                SELECT id_venta, tipo_venta, mesa, estado, fecha, pedido
                FROM v_pedidos_cocina
                ORDER BY fecha ASC
                """)
                .query(PedidoCocinaDTO.class)
                .list();
    }

    public List<PedidoListoDTO> listarPedidosListos(String tipoVenta) {
        StringBuilder sql = new StringBuilder("""
                SELECT id_venta, tipo_venta, mesa, mesero, hora_listo
                FROM v_pedidos_listos
                WHERE 1 = 1
                """);
        Map<String, Object> params = new HashMap<>();

        if (tipoVenta != null && !tipoVenta.isBlank()) {
            sql.append(" AND tipo_venta = :tipoVenta");
            params.put("tipoVenta", tipoVenta.trim().toLowerCase());
        }
        sql.append(" ORDER BY hora_listo ASC");

        return jdbcClient.sql(sql.toString())
                .params(params)
                .query(PedidoListoDTO.class)
                .list();
    }

    public OperacionActualReporteDTO obtenerOperacionActual() {
        OperacionActualReporteDTO dto = new OperacionActualReporteDTO();
        dto.setMesasLibres(listarMesasLibres());
        dto.setPedidosCocina(listarPedidosCocina());
        dto.setPedidosListos(listarPedidosListos(null));
        return dto;
    }

    public List<ResumenCajaDTO> listarResumenCajas(String estado) {
        StringBuilder sql = new StringBuilder("""
                SELECT id_caja, cajero, estado, fecha_apertura, fecha_cierre,
                       monto_inicial, efectivo_cobrado, monto_esperado, monto_final, diferencia
                FROM v_resumen_caja
                WHERE 1 = 1
                """);
        Map<String, Object> params = new HashMap<>();

        if (estado != null && !estado.isBlank()) {
            sql.append(" AND estado = :estado");
            params.put("estado", estado.trim().toLowerCase());
        }
        sql.append(" ORDER BY fecha_apertura DESC");

        return jdbcClient.sql(sql.toString())
                .params(params)
                .query(ResumenCajaDTO.class)
                .list();
    }

    public List<VentaDiariaDTO> listarVentasDiarias(LocalDate desde, LocalDate hasta) {
        StringBuilder sql = new StringBuilder("""
                SELECT dia, tipo_venta, num_ventas, base_imponible, igv, total
                FROM v_ventas_diarias
                WHERE 1 = 1
                """);
        Map<String, Object> params = new HashMap<>();

        if (desde != null) {
            sql.append(" AND dia >= :desde");
            params.put("desde", desde);
        }
        if (hasta != null) {
            sql.append(" AND dia <= :hasta");
            params.put("hasta", hasta);
        }
        sql.append(" ORDER BY dia DESC, tipo_venta ASC");

        return jdbcClient.sql(sql.toString())
                .params(params)
                .query(VentaDiariaDTO.class)
                .list();
    }

    public List<IncidenteAbiertoDTO> listarIncidentesAbiertos() {
        return jdbcClient.sql("""
                SELECT id_incidente, tipo, fecha_incidente, monto_perdida, estado,
                       reportado_por, empleado_involucrado, id_venta, id_caja, descripcion
                FROM v_incidentes_abiertos
                ORDER BY fecha_incidente DESC
                """)
                .query(IncidenteAbiertoDTO.class)
                .list();
    }
}