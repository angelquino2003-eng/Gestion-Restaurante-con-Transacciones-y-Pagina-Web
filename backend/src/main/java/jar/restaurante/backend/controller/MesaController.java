package jar.restaurante.backend.controller;

import jakarta.validation.Valid;
import java.util.List;
import jar.restaurante.backend.dto.CambiarEstadoMesaDTO;
import jar.restaurante.backend.dto.MesaRequestDTO;
import jar.restaurante.backend.dto.MesaResponseDTO;
import jar.restaurante.backend.service.MesaService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/mesas")
public class MesaController {

    private final MesaService mesaService;

    public MesaController(MesaService mesaService) {
        this.mesaService = mesaService;
    }

    // Opcional: ?estado=libre | ocupada | reservada | inactiva
    @GetMapping
    public List<MesaResponseDTO> listar(@RequestParam(required = false) String estado) {
        return mesaService.listarMesas(estado);
    }

    @GetMapping("/{idMesa}")
    public MesaResponseDTO obtener(@PathVariable Integer idMesa) {
        return mesaService.obtenerPorId(idMesa);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public MesaResponseDTO crear(@Valid @RequestBody MesaRequestDTO request) {
        return mesaService.crearMesa(request);
    }

    @PutMapping("/{idMesa}")
    public MesaResponseDTO actualizar(
            @PathVariable Integer idMesa,
            @Valid @RequestBody MesaRequestDTO request) {
        return mesaService.actualizarMesa(idMesa, request);
    }

    @PatchMapping("/{idMesa}/estado")
    public MesaResponseDTO cambiarEstado(
            @PathVariable Integer idMesa,
            @Valid @RequestBody CambiarEstadoMesaDTO request) {
        return mesaService.cambiarEstado(idMesa, request);
    }
}