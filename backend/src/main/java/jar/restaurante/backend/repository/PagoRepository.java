package jar.restaurante.backend.repository;

import jar.restaurante.backend.entity.Pago;
import jar.restaurante.backend.entity.Pago.EstadoPago;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PagoRepository extends JpaRepository<Pago, Integer> {

    @Query("""
           SELECT p FROM Pago p
           JOIN FETCH p.metodoPago
           WHERE (:idVenta IS NULL OR p.idVenta = :idVenta)
             AND (:idCaja IS NULL OR p.idCaja = :idCaja)
             AND (:estado IS NULL OR p.estado = :estado)
           ORDER BY p.fechaPago DESC
           """)
    List<Pago> buscarConFiltros(
            @Param("idVenta") Integer idVenta,
            @Param("idCaja") Integer idCaja,
            @Param("estado") EstadoPago estado);

    @Query("""
           SELECT p FROM Pago p
           JOIN FETCH p.metodoPago
           WHERE p.idVenta = :idVenta
           ORDER BY p.fechaPago ASC
           """)
    List<Pago> findByIdVentaWithMetodo(@Param("idVenta") Integer idVenta);

    @Query("""
           SELECT COALESCE(SUM(p.monto), 0)
           FROM Pago p
           WHERE p.idVenta = :idVenta
             AND p.estado = jar.restaurante.backend.entity.Pago$EstadoPago.confirmado
           """)
    BigDecimal sumarConfirmadoPorVenta(@Param("idVenta") Integer idVenta);

    boolean existsByMetodoPagoIdMetodoAndCodigoOperacion(Integer idMetodo, String codigoOperacion);
}