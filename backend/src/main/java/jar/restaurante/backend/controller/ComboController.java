package jar.restaurante.backend.controller;

import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import jar.restaurante.backend.dto.CambioPrecioDTO;
import jar.restaurante.backend.dto.ComboDTO;
import jar.restaurante.backend.dto.ComboItemRequestDTO;
import jar.restaurante.backend.dto.ComboRequestDTO;
import jar.restaurante.backend.entity.Combo;
import jar.restaurante.backend.entity.ComboProducto;
import jar.restaurante.backend.entity.Producto;
import jar.restaurante.backend.repository.ComboRepository;
import jar.restaurante.backend.repository.ProductoRepository;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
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
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/combos")
public class ComboController {

    private final ComboRepository comboRepository;
    private final ProductoRepository productoRepository;

    public ComboController(ComboRepository comboRepository, ProductoRepository productoRepository) {
        this.comboRepository = comboRepository;
        this.productoRepository = productoRepository;
    }

    @GetMapping
    public List<ComboDTO> listarActivos() {
        return comboRepository.findActivosConProductos()
                .stream()
                .map(ComboDTO::fromEntity)
                .toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public ComboDTO crear(@Valid @RequestBody ComboRequestDTO request) {
        String nombreLimpio = request.nombre().trim();
        if (comboRepository.existsByNombreIgnoreCase(nombreLimpio)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Ya existe un combo con el nombre '" + nombreLimpio + "'");
        }
        validarVigencia(request.vigenteDesde(), request.vigenteHasta());

        Combo combo = new Combo();
        combo.setNombre(nombreLimpio);
        combo.setDescripcion(request.descripcion() != null ? request.descripcion().trim() : null);
        combo.setPrecio(request.precio());
        combo.setVigenteDesde(request.vigenteDesde());
        combo.setVigenteHasta(request.vigenteHasta());
        combo.setActivo(request.activo() != null ? request.activo() : true);

        asignarItems(combo, request.items());
        Combo guardado = comboRepository.save(combo);
        Combo comboCompleto = comboRepository.findByIdConProductos(guardado.getIdCombo())
                .orElse(guardado);
        return ComboDTO.fromEntity(comboCompleto);
    }

    @PutMapping("/{idCombo}")
    @Transactional
    public ComboDTO actualizar(
            @PathVariable Integer idCombo,
            @Valid @RequestBody ComboRequestDTO request) {
        Combo combo = comboRepository.findByIdConProductos(idCombo)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Combo no encontrado con id " + idCombo));

        String nombreLimpio = request.nombre().trim();
        if (comboRepository.existsByNombreIgnoreCaseAndIdComboNot(nombreLimpio, idCombo)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Ya existe otro combo con el nombre '" + nombreLimpio + "'");
        }
        validarVigencia(request.vigenteDesde(), request.vigenteHasta());

        combo.setNombre(nombreLimpio);
        combo.setDescripcion(request.descripcion() != null ? request.descripcion().trim() : null);
        combo.setPrecio(request.precio());
        combo.setVigenteDesde(request.vigenteDesde());
        combo.setVigenteHasta(request.vigenteHasta());
        if (request.activo() != null) {
            combo.setActivo(request.activo());
        }

        combo.getItems().clear();
        comboRepository.flush();
        asignarItems(combo, request.items());

        Combo actualizado = comboRepository.save(combo);
        Combo comboCompleto = comboRepository.findByIdConProductos(actualizado.getIdCombo())
                .orElse(actualizado);
        return ComboDTO.fromEntity(comboCompleto);
    }

    @PatchMapping("/{idCombo}/precio")
    @Transactional
    public ComboDTO cambiarPrecio(
            @PathVariable Integer idCombo,
            @Valid @RequestBody CambioPrecioDTO request) {
        Combo combo = comboRepository.findByIdConProductos(idCombo)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Combo no encontrado con id " + idCombo));
        combo.setPrecio(request.precio());
        Combo actualizado = comboRepository.save(combo);
        return ComboDTO.fromEntity(actualizado);
    }

    @PatchMapping("/{idCombo}/estado")
    @Transactional
    public ComboDTO cambiarEstado(
            @PathVariable Integer idCombo,
            @RequestParam boolean activo) {
        Combo combo = comboRepository.findByIdConProductos(idCombo)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Combo no encontrado con id " + idCombo));
        combo.setActivo(activo);
        Combo actualizado = comboRepository.save(combo);
        return ComboDTO.fromEntity(actualizado);
    }

    private void validarVigencia(LocalDate desde, LocalDate hasta) {
        if (desde != null && hasta != null && hasta.isBefore(desde)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "La fecha 'vigenteHasta' no puede ser anterior a 'vigenteDesde'");
        }
    }

    private void asignarItems(Combo combo, List<ComboItemRequestDTO> itemsRequest) {
        Map<Integer, Integer> cantidadesPorProducto = new LinkedHashMap<>();
        for (ComboItemRequestDTO itemReq : itemsRequest) {
            cantidadesPorProducto.merge(itemReq.idProducto(), itemReq.cantidad(), Integer::sum);
        }

        for (Map.Entry<Integer, Integer> entry : cantidadesPorProducto.entrySet()) {
            Integer idProducto = entry.getKey();
            Producto producto = productoRepository.findById(idProducto)
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND, "Producto no encontrado con id " + idProducto));

            ComboProducto cp = new ComboProducto();
            cp.setCombo(combo);
            cp.setProducto(producto);
            cp.setCantidad(entry.getValue());
            combo.getItems().add(cp);
        }
    }
}