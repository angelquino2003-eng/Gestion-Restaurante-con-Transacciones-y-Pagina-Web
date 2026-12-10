package jar.restaurante.backend.repository;

import jar.restaurante.backend.entity.Cliente;
import jar.restaurante.backend.entity.Cliente.TipoCliente;
import jar.restaurante.backend.entity.Cliente.TipoDocumento;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ClienteRepository extends JpaRepository<Cliente, Integer> {

    boolean existsByEmail(String email);

    Optional<Cliente> findByEmailIgnoreCase(String email);

    Optional<Cliente> findByTipoDocumentoAndNumeroDocumento(
            TipoDocumento tipoDocumento, String numeroDocumento);

    @Query("""
           SELECT c FROM Cliente c
           WHERE (:tipoCliente IS NULL OR c.tipoCliente = :tipoCliente)
             AND (:documento IS NULL OR c.numeroDocumento LIKE CONCAT('%', :documento, '%'))
             AND (:busqueda IS NULL OR LOWER(c.nombre) LIKE LOWER(CONCAT('%', :busqueda, '%'))
                  OR LOWER(c.email) LIKE LOWER(CONCAT('%', :busqueda, '%'))
                  OR c.numeroDocumento LIKE CONCAT('%', :busqueda, '%'))
           ORDER BY c.idCliente DESC
           """)
    List<Cliente> buscarConFiltros(
            @Param("tipoCliente") TipoCliente tipoCliente,
            @Param("documento") String documento,
            @Param("busqueda") String busqueda);
}