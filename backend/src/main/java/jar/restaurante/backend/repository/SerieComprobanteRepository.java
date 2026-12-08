package jar.restaurante.backend.repository;

import jakarta.persistence.LockModeType;
import jar.restaurante.backend.entity.SerieComprobante;
import jar.restaurante.backend.entity.SerieComprobante.TipoComprobante;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;

public interface SerieComprobanteRepository extends JpaRepository<SerieComprobante, Integer> {

    List<SerieComprobante> findByActivoTrueOrderByIdSerieAsc();

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<SerieComprobante> findFirstByTipoComprobanteAndActivoTrueOrderByIdSerieAsc(
            TipoComprobante tipoComprobante);
}