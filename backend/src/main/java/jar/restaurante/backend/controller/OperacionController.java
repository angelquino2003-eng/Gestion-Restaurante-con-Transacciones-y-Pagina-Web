package jar.restaurante.backend.controller;

import jakarta.persistence.EntityManager;
import jar.restaurante.backend.dto.CambioEstadoVentaRequestDTO;
import jar.restaurante.backend.dto.PedidoCocinaDTO;
import jar.restaurante.backend.dto.PedidoListoDTO;
import jar.restaurante.backend.entity.Venta;
import jar.restaurante.backend.repository.VentaRepository;
import jar.restaurante.backend.service.VistasService;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/operacion")
public class OperacionController {

    private final VistasService vistasService;
    private final VentaRepository ventaRepository;
    private final EntityManager entityManager;

    public OperacionController(
            VistasService vistasService,
            VentaRepository ventaRepository,
            EntityManager entityManager) {
        this.vistasService = vistasService;
        this.ventaRepository = ventaRepository;
        this.entityManager = entityManager;
    }

    @GetMapping("/cocina")
    public List<PedidoCocinaDTO> pedidosCocina() {
        return vistasService.listarPedidosCocina();
    }

    @GetMapping("/pedidos-listos")
    public List<PedidoListoDTO> pedidosListos(@RequestParam(required = false) String tipoVenta) {
        return vistasService.listarPedidosListos(tipoVenta);
    }

    @PatchMapping("/cocina/{id}/estado")
    @Transactional
    public Map<String, Object> actualizarEstadoCocina(
            @PathVariable Integer id,
            @RequestBody CambioEstadoVentaRequestDTO request) {

        if (request == null || request.getEstado() == null || request.getEstado().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El campo estado es obligatorio");
        }

        String nuevoEstado = request.getEstado().trim().toLowerCase();
        Venta venta = ventaRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pedido no encontrado: " + id));

        String estadoActual = venta.getEstado() != null ? venta.getEstado().trim().toLowerCase() : "";

        boolean ok = ("pendiente".equals(estadoActual) && ("en_proceso".equals(nuevoEstado) || "listo".equals(nuevoEstado)))
                || ("en_proceso".equals(estadoActual) && "listo".equals(nuevoEstado));
        if (!ok) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Cocina solo puede pasar pedidos de 'pendiente' a 'en_proceso'/'listo' o de 'en_proceso' a 'listo'");
        }

        venta.setEstado(nuevoEstado);
        Venta actualizada = ventaRepository.saveAndFlush(venta);
        entityManager.refresh(actualizada);

        return Map.of(
                "idVenta", actualizada.getIdVenta(),
                "estado", actualizada.getEstado()
        );
    }
}