package jar.restaurante.backend.controller;

import jakarta.validation.Valid;
import java.util.List;
import jar.restaurante.backend.dto.CambioPrecioDTO;
import jar.restaurante.backend.dto.ProductoDTO;
import jar.restaurante.backend.dto.ProductoRequestDTO;
import jar.restaurante.backend.entity.Categoria;
import jar.restaurante.backend.entity.Producto;
import jar.restaurante.backend.repository.CategoriaRepository;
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
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/productos")
public class ProductoController {

    private final ProductoRepository productoRepository;
    private final CategoriaRepository categoriaRepository;

    public ProductoController(
            ProductoRepository productoRepository,
            CategoriaRepository categoriaRepository) {
        this.productoRepository = productoRepository;
        this.categoriaRepository = categoriaRepository;
    }

    @GetMapping
    public List<ProductoDTO> listarActivos() {
        return productoRepository.findActivosConCategoria()
                .stream()
                .map(ProductoDTO::fromEntity)
                .toList();
    }

    @GetMapping("/categoria/{idCategoria}")
    public List<ProductoDTO> listarPorCategoria(@PathVariable Integer idCategoria) {
        return productoRepository.findActivosPorCategoria(idCategoria)
                .stream()
                .map(ProductoDTO::fromEntity)
                .toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public ProductoDTO crear(@Valid @RequestBody ProductoRequestDTO request) {
        Categoria categoria = buscarCategoria(request.idCategoria());

        Producto producto = new Producto();
        producto.setNombre(request.nombre().trim());
        producto.setDescripcion(request.descripcion() != null ? request.descripcion().trim() : null);
        producto.setPrecio(request.precio());
        producto.setCategoria(categoria);
        producto.setActivo(request.activo() != null ? request.activo() : true);

        return ProductoDTO.fromEntity(productoRepository.save(producto));
    }

    @PutMapping("/{idProducto}")
    @Transactional
    public ProductoDTO actualizar(
            @PathVariable Integer idProducto,
            @Valid @RequestBody ProductoRequestDTO request) {
        Producto producto = buscarProducto(idProducto);
        Categoria categoria = buscarCategoria(request.idCategoria());

        producto.setNombre(request.nombre().trim());
        producto.setDescripcion(request.descripcion() != null ? request.descripcion().trim() : null);
        producto.setPrecio(request.precio());
        producto.setCategoria(categoria);
        if (request.activo() != null) {
            producto.setActivo(request.activo());
        }

        return ProductoDTO.fromEntity(productoRepository.save(producto));
    }

    @PatchMapping("/{idProducto}/precio")
    @Transactional
    public ProductoDTO cambiarPrecio(
            @PathVariable Integer idProducto,
            @Valid @RequestBody CambioPrecioDTO request) {
        Producto producto = buscarProducto(idProducto);
        producto.setPrecio(request.precio());
        return ProductoDTO.fromEntity(productoRepository.save(producto));
    }

    private Categoria buscarCategoria(Integer idCategoria) {
        return categoriaRepository.findById(idCategoria)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Categoría no encontrada con id " + idCategoria));
    }

    private Producto buscarProducto(Integer idProducto) {
        return productoRepository.findById(idProducto)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Producto no encontrado con id " + idProducto));
    }
}