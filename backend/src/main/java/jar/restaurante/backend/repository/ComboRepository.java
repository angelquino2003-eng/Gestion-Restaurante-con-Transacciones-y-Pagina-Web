package jar.restaurante.backend.repository;

import java.util.List;
import java.util.Optional;
import jar.restaurante.backend.entity.Combo;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ComboRepository extends JpaRepository<Combo, Integer> {

    @Query("SELECT DISTINCT c FROM Combo c LEFT JOIN FETCH c.items cp LEFT JOIN FETCH cp.producto WHERE c.activo = true ORDER BY c.nombre ASC")
    List<Combo> findActivosConProductos();

    @Query("SELECT c FROM Combo c LEFT JOIN FETCH c.items cp LEFT JOIN FETCH cp.producto WHERE c.idCombo = :idCombo")
    Optional<Combo> findByIdConProductos(@Param("idCombo") Integer idCombo);

    boolean existsByNombreIgnoreCase(String nombre);

    boolean existsByNombreIgnoreCaseAndIdComboNot(String nombre, Integer idCombo);
}