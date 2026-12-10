package jar.restaurante.backend.controller;

import jakarta.validation.Valid;
import java.util.List;
import jar.restaurante.backend.dto.CategoriaRequestDTO;
import jar.restaurante.backend.entity.Categoria;
import jar.restaurante.backend.repository.CategoriaRepository;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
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
@RequestMapping("/api/categorias")
public class CategoriaController {

    private final CategoriaRepository categoriaRepository;

    public CategoriaController(CategoriaRepository categoriaRepository) {
        this.categoriaRepository = categoriaRepository;
    }

    @GetMapping
    public List<Categoria> listar(@RequestParam(defaultValue = "false") boolean incluirInactivas) {
        if (incluirInactivas) {
            return categoriaRepository.findAllByOrderByNombreAsc();
        }
        return categoriaRepository.findByActivoTrueOrderByNombreAsc();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Categoria crear(@Valid @RequestBody CategoriaRequestDTO request) {
        String nombreLimpio = request.nombre().trim();
        if (categoriaRepository.existsByNombreIgnoreCase(nombreLimpio)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Ya existe una categoría con el nombre '" + nombreLimpio + "'");
        }

        Categoria categoria = new Categoria();
        categoria.setNombre(nombreLimpio);
        categoria.setActivo(request.activo() != null ? request.activo() : true);
        return categoriaRepository.save(categoria);
    }

    @PutMapping("/{idCategoria}")
    public Categoria actualizar(
            @PathVariable Integer idCategoria,
            @Valid @RequestBody CategoriaRequestDTO request) {
        Categoria categoria = categoriaRepository.findById(idCategoria)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Categoría no encontrada con id " + idCategoria));

        String nombreLimpio = request.nombre().trim();
        if (categoriaRepository.existsByNombreIgnoreCaseAndIdCategoriaNot(nombreLimpio, idCategoria)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Ya existe otra categoría con el nombre '" + nombreLimpio + "'");
        }

        categoria.setNombre(nombreLimpio);
        if (request.activo() != null) {
            categoria.setActivo(request.activo());
        }
        return categoriaRepository.save(categoria);
    }
}