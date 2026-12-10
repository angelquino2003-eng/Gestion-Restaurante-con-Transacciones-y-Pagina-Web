package jar.restaurante.backend.repository;

import jar.restaurante.backend.entity.Caja;
import jar.restaurante.backend.entity.Caja.EstadoCaja;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

public interface CajaRepository extends JpaRepository<Caja, Integer> {

    Optional<Caja> findByIdEmpleadoAndEstado(Integer idEmpleado, EstadoCaja estado);

    boolean existsByIdEmpleadoAndEstado(Integer idEmpleado, EstadoCaja estado);

    List<Caja> findAllByOrderByFechaAperturaDesc();

    @Query(value = """
        SELECT COALESCE(SUM(p.monto), 0)
        FROM pago p
        JOIN metodo_pago mp ON mp.id_metodo = p.id_metodo
        WHERE p.id_caja = :idCaja
          AND p.estado = 'confirmado'
          AND mp.es_efectivo = 1
        """, nativeQuery = true)
    BigDecimal calcularEfectivoCobrado(@Param("idCaja") Integer idCaja);
}