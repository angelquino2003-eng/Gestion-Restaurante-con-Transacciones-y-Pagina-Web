package jar.restaurante.backend.repository;

import jar.restaurante.backend.entity.Comprobante;
import jar.restaurante.backend.entity.Comprobante.EstadoComprobante;
import jar.restaurante.backend.entity.SerieComprobante.TipoComprobante;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ComprobanteRepository extends JpaRepository<Comprobante, Integer> {

    boolean existsByIdVenta(Integer idVenta);

    @Query("""
           SELECT c FROM Comprobante c
           JOIN FETCH c.serieComprobante
           WHERE c.idComprobante = :id
           """)
    Optional<Comprobante> findByIdWithSerie(@Param("id") Integer id);

    @Query("""
           SELECT c FROM Comprobante c
           JOIN FETCH c.serieComprobante
           WHERE c.idVenta = :idVenta
           """)
    Optional<Comprobante> findByIdVentaWithSerie(@Param("idVenta") Integer idVenta);

    @Query("""
           SELECT c FROM Comprobante c
           JOIN FETCH c.serieComprobante
           WHERE (:tipo IS NULL OR c.tipoComprobante = :tipo)
             AND (:estado IS NULL OR c.estado = :estado)
             AND (:idVenta IS NULL OR c.idVenta = :idVenta)
           ORDER BY c.fechaEmision DESC
           """)
    List<Comprobante> buscarConFiltros(
            @Param("tipo") TipoComprobante tipo,
            @Param("estado") EstadoComprobante estado,
            @Param("idVenta") Integer idVenta);
}