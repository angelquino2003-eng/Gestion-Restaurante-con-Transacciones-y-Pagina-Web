package jar.restaurante.backend.service;

import java.util.List;
import jar.restaurante.backend.dto.CambiarEstadoMesaDTO;
import jar.restaurante.backend.dto.MesaRequestDTO;
import jar.restaurante.backend.dto.MesaResponseDTO;
import jar.restaurante.backend.entity.EstadoMesa;
import jar.restaurante.backend.entity.Mesa;
import jar.restaurante.backend.repository.MesaRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class MesaService {

    private final MesaRepository mesaRepository;

    public MesaService(MesaRepository mesaRepository) {
        this.mesaRepository = mesaRepository;
    }

    @Transactional(readOnly = true)
    public List<MesaResponseDTO> listarMesas(String estado) {
        List<Mesa> mesas;
        if (estado != null && !estado.isBlank()) {
            EstadoMesa estadoEnum = parseEstado(estado);
            mesas = mesaRepository.findByEstadoOrderByNumeroAsc(estadoEnum);
        } else {
            mesas = mesaRepository.findAllByOrderByNumeroAsc();
        }
        return mesas.stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public MesaResponseDTO obtenerPorId(Integer idMesa) {
        return toResponse(buscarMesa(idMesa));
    }

    @Transactional
    public MesaResponseDTO crearMesa(MesaRequestDTO request) {
        if (mesaRepository.existsByNumero(request.getNumero())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Ya existe una mesa con el número " + request.getNumero());
        }

        Mesa mesa = new Mesa();
        mesa.setNumero(request.getNumero());
        mesa.setCapacidad(request.getCapacidad());
        mesa.setEstado(EstadoMesa.libre);

        return toResponse(mesaRepository.save(mesa));
    }

    @Transactional
    public MesaResponseDTO actualizarMesa(Integer idMesa, MesaRequestDTO request) {
        Mesa mesa = buscarMesa(idMesa);

        if (mesaRepository.existsByNumeroAndIdMesaNot(request.getNumero(), idMesa)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Ya existe otra mesa con el número " + request.getNumero());
        }

        mesa.setNumero(request.getNumero());
        mesa.setCapacidad(request.getCapacidad());

        return toResponse(mesaRepository.save(mesa));
    }

    @Transactional
    public MesaResponseDTO cambiarEstado(Integer idMesa, CambiarEstadoMesaDTO request) {
        Mesa mesa = buscarMesa(idMesa);
        EstadoMesa nuevoEstado = parseEstado(request.getEstado());

        if (mesa.getEstado() == EstadoMesa.ocupada
                && nuevoEstado != EstadoMesa.libre
                && nuevoEstado != EstadoMesa.ocupada) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "No se puede cambiar una mesa ocupada a '" + nuevoEstado.name() + "' directamente");
        }

        mesa.setEstado(nuevoEstado);
        return toResponse(mesaRepository.save(mesa));
    }

    private EstadoMesa parseEstado(String rawEstado) {
        String limpio = rawEstado.trim().toLowerCase();
        try {
            return EstadoMesa.valueOf(limpio);
        } catch (IllegalArgumentException ex) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Estado de mesa inválido. Valores permitidos: libre, ocupada, reservada, inactiva");
        }
    }

    private Mesa buscarMesa(Integer idMesa) {
        return mesaRepository.findById(idMesa)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Mesa no encontrada con id " + idMesa));
    }

    private MesaResponseDTO toResponse(Mesa mesa) {
        MesaResponseDTO dto = new MesaResponseDTO();
        dto.setIdMesa(mesa.getIdMesa());
        dto.setNumero(mesa.getNumero());
        dto.setCapacidad(mesa.getCapacidad());
        dto.setEstado(mesa.getEstado() != null ? mesa.getEstado().name() : null);
        return dto;
    }
}