package jar.restaurante.backend.repository;

import jar.restaurante.backend.entity.Bitacora;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BitacoraRepository extends JpaRepository<Bitacora, Integer> {
}