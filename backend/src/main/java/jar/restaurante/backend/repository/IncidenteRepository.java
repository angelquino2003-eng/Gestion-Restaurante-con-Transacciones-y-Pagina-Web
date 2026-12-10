package jar.restaurante.backend.repository;

import jar.restaurante.backend.entity.Incidente;
import jar.restaurante.backend.entity.Incidente.EstadoIncidente;
import jar.restaurante.backend.entity.Incidente.TipoIncidente;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface IncidenteRepository extends JpaRepository<Incidente, Integer> {

    @Query("""
           SELECT i FROM Incidente i
           WHERE (:tipo IS NULL OR i.tipo = :tipo)
             AND (:estado IS NULL OR i.estado = :estado)
             AND (:idVenta IS NULL OR i.idVenta = :idVenta)
             AND (:idCaja IS NULL OR i.idCaja = :idCaja)
           ORDER BY i.fechaIncidente DESC, i.idIncidente DESC
           """)
    List<Incidente> buscarConFiltros(
            @Param("tipo") TipoIncidente tipo,
            @Param("estado") EstadoIncidente estado,
            @Param("idVenta") Integer idVenta,
            @Param("idCaja") Integer idCaja);
}