package jar.restaurante.backend.controller;

import jar.restaurante.backend.dto.MetodoPagoResponseDTO;
import jar.restaurante.backend.entity.MetodoPago;
import jar.restaurante.backend.repository.MetodoPagoRepository;
import java.util.ArrayList;
import java.util.List;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/metodos-pago")
public class MetodoPagoController {

    private final MetodoPagoRepository metodoPagoRepository;

    public MetodoPagoController(MetodoPagoRepository metodoPagoRepository) {
        this.metodoPagoRepository = metodoPagoRepository;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public List<MetodoPagoResponseDTO> listarActivos() {
        List<MetodoPago> metodos = metodoPagoRepository.findByActivoTrueOrderByIdMetodoAsc();
        List<MetodoPagoResponseDTO> resultado = new ArrayList<>();
        for (MetodoPago metodo : metodos) {
            MetodoPagoResponseDTO dto = new MetodoPagoResponseDTO();
            dto.setIdMetodo(metodo.getIdMetodo());
            dto.setNombre(metodo.getNombre());
            dto.setEsEfectivo(metodo.getEsEfectivo());
            dto.setActivo(metodo.getActivo());
            resultado.add(dto);
        }
        return resultado;
    }
}