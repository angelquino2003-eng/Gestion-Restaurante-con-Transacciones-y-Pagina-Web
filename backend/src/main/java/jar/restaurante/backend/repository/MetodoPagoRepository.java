package jar.restaurante.backend.repository;

import jar.restaurante.backend.entity.MetodoPago;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MetodoPagoRepository extends JpaRepository<MetodoPago, Integer> {

    List<MetodoPago> findByActivoTrueOrderByIdMetodoAsc();
}