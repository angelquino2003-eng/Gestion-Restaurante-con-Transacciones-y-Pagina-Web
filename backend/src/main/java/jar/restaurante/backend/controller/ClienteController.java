package jar.restaurante.backend.controller;

import jar.restaurante.backend.dto.ClienteResponseDTO;
import jar.restaurante.backend.dto.GuardarClienteRequestDTO;
import jar.restaurante.backend.entity.Cliente;
import jar.restaurante.backend.entity.Cliente.TipoCliente;
import jar.restaurante.backend.entity.Cliente.TipoDocumento;
import jar.restaurante.backend.repository.ClienteRepository;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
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
@RequestMapping("/api/clientes")
public class ClienteController {

    private static final Pattern PATRON_DNI = Pattern.compile("^[0-9]{8}$");
    private static final Pattern PATRON_RUC = Pattern.compile("^[0-9]{11}$");

    private final ClienteRepository clienteRepository;

    public ClienteController(ClienteRepository clienteRepository) {
        this.clienteRepository = clienteRepository;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public List<ClienteResponseDTO> listarClientes(
            @RequestParam(required = false) String tipoCliente,
            @RequestParam(required = false) String documento,
            @RequestParam(required = false) String q) {

        TipoCliente tipoEnum = parsearTipoCliente(tipoCliente, false);
        String docFiltro = limpiarTexto(documento, 15, "documento");
        String busqueda = limpiarTexto(q, 150, "q");

        List<Cliente> clientes = clienteRepository.buscarConFiltros(tipoEnum, docFiltro, busqueda);
        List<ClienteResponseDTO> resultado = new ArrayList<>();
        for (Cliente c : clientes) {
            resultado.add(toResponseDTO(c));
        }
        return resultado;
    }

    @GetMapping("/{id}")
    @Transactional(readOnly = true)
    public ClienteResponseDTO obtenerPorId(@PathVariable Integer id) {
        Cliente cliente = clienteRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Cliente no encontrado: " + id));
        return toResponseDTO(cliente);
    }

    @GetMapping("/buscar-documento")
    @Transactional(readOnly = true)
    public ClienteResponseDTO buscarPorDocumento(
            @RequestParam String tipoDocumento,
            @RequestParam String numeroDocumento) {

        TipoDocumento docEnum = parsearTipoDocumento(tipoDocumento);
        if (docEnum == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "tipoDocumento es obligatorio");
        }
        String numDoc = limpiarTexto(numeroDocumento, 15, "numeroDocumento");
        if (numDoc == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "numeroDocumento es obligatorio");
        }

        Cliente cliente = clienteRepository
                .findByTipoDocumentoAndNumeroDocumento(docEnum, numDoc)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "No se encontró cliente con " + docEnum.name() + " " + numDoc));
        return toResponseDTO(cliente);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public ClienteResponseDTO crearCliente(@RequestBody GuardarClienteRequestDTO request) {
        if (request == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El cuerpo de la petición es obligatorio");
        }

        TipoCliente tipoCliente = parsearTipoCliente(request.getTipoCliente(), false);
        if (tipoCliente == null) {
            tipoCliente = TipoCliente.natural;
        }

        String nombre = limpiarTexto(request.getNombre(), 150, "nombre");
        if (nombre == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "nombre es obligatorio");
        }

        TipoDocumento tipoDoc = parsearTipoDocumento(request.getTipoDocumento());
        String numDoc = limpiarTexto(request.getNumeroDocumento(), 15, "numeroDocumento");

        validarDocumentoYTipoCliente(tipoCliente, tipoDoc, numDoc);

        Cliente cliente = new Cliente();
        cliente.setTipoCliente(tipoCliente);
        cliente.setNombre(nombre);
        cliente.setTipoDocumento(tipoDoc);
        cliente.setNumeroDocumento(numDoc);
        cliente.setContacto(limpiarTexto(request.getContacto(), 100, "contacto"));
        cliente.setTelefono(limpiarTexto(request.getTelefono(), 15, "telefono"));
        cliente.setEmail(limpiarTexto(request.getEmail(), 100, "email"));
        cliente.setDireccionDefault(limpiarTexto(request.getDireccionDefault(), 200, "direccionDefault"));

        Cliente guardado = clienteRepository.saveAndFlush(cliente);
        return toResponseDTO(guardado);
    }

    @PutMapping("/{id}")
    @Transactional
    public ClienteResponseDTO actualizarCliente(
            @PathVariable Integer id,
            @RequestBody GuardarClienteRequestDTO request) {

        if (request == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El cuerpo de la petición es obligatorio");
        }

        Cliente cliente = clienteRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Cliente no encontrado: " + id));

        TipoCliente tipoCliente = request.getTipoCliente() != null && !request.getTipoCliente().isBlank()
                ? parsearTipoCliente(request.getTipoCliente(), true)
                : cliente.getTipoCliente();

        String nombre = request.getNombre() != null
                ? limpiarTexto(request.getNombre(), 150, "nombre")
                : cliente.getNombre();
        if (nombre == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "nombre no puede estar vacío");
        }

        TipoDocumento tipoDoc = request.getTipoDocumento() != null
                ? (request.getTipoDocumento().isBlank() ? null : parsearTipoDocumento(request.getTipoDocumento()))
                : cliente.getTipoDocumento();

        String numDoc = request.getNumeroDocumento() != null
                ? limpiarTexto(request.getNumeroDocumento(), 15, "numeroDocumento")
                : cliente.getNumeroDocumento();

        validarDocumentoYTipoCliente(tipoCliente, tipoDoc, numDoc);

        cliente.setTipoCliente(tipoCliente);
        cliente.setNombre(nombre);
        cliente.setTipoDocumento(tipoDoc);
        cliente.setNumeroDocumento(numDoc);

        if (request.getContacto() != null) {
            cliente.setContacto(limpiarTexto(request.getContacto(), 100, "contacto"));
        }
        if (request.getTelefono() != null) {
            cliente.setTelefono(limpiarTexto(request.getTelefono(), 15, "telefono"));
        }
        if (request.getEmail() != null) {
            cliente.setEmail(limpiarTexto(request.getEmail(), 100, "email"));
        }
        if (request.getDireccionDefault() != null) {
            cliente.setDireccionDefault(limpiarTexto(request.getDireccionDefault(), 200, "direccionDefault"));
        }

        Cliente actualizado = clienteRepository.saveAndFlush(cliente);
        return toResponseDTO(actualizado);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void eliminarCliente(@PathVariable Integer id) {
        Cliente cliente = clienteRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Cliente no encontrado: " + id));
        clienteRepository.delete(cliente);
    }

    // --- Helpers internos ---

    private void validarDocumentoYTipoCliente(
            TipoCliente tipoCliente, TipoDocumento tipoDoc, String numDoc) {

        if ((tipoDoc == null) != (numDoc == null)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "tipoDocumento y numeroDocumento deben enviarse juntos o quedar ambos vacíos");
        }

        if (tipoCliente == TipoCliente.empresa) {
            if (tipoDoc != TipoDocumento.RUC || numDoc == null || !PATRON_RUC.matcher(numDoc).matches()) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Un cliente tipo empresa requiere tipoDocumento RUC y numeroDocumento de 11 dígitos");
            }
            return;
        }

        if (tipoDoc == TipoDocumento.RUC) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Un cliente tipo natural no puede tener tipoDocumento RUC");
        }

        if (tipoDoc == TipoDocumento.DNI && (numDoc == null || !PATRON_DNI.matcher(numDoc).matches())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "El DNI debe tener exactamente 8 dígitos numéricos");
        }
    }

    private TipoCliente parsearTipoCliente(String valor, boolean obligatorio) {
        if (valor == null || valor.isBlank()) {
            if (obligatorio) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "tipoCliente es obligatorio");
            }
            return null;
        }
        try {
            return TipoCliente.valueOf(valor.trim().toLowerCase());
        } catch (IllegalArgumentException ex) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "tipoCliente inválido. Valores permitidos: natural, empresa");
        }
    }

    private TipoDocumento parsearTipoDocumento(String valor) {
        if (valor == null || valor.isBlank()) {
            return null;
        }
        try {
            return TipoDocumento.valueOf(valor.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "tipoDocumento inválido. Valores permitidos: DNI, CE, PASAPORTE, RUC");
        }
    }

    private String limpiarTexto(String valor, int maxLen, String campo) {
        if (valor == null || valor.isBlank()) {
            return null;
        }
        String limpio = valor.trim();
        if (limpio.length() > maxLen) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, campo + " no puede superar los " + maxLen + " caracteres");
        }
        return limpio;
    }

    private ClienteResponseDTO toResponseDTO(Cliente c) {
        ClienteResponseDTO dto = new ClienteResponseDTO();
        dto.setIdCliente(c.getIdCliente());
        dto.setTipoCliente(c.getTipoCliente().name());
        dto.setNombre(c.getNombre());
        dto.setTipoDocumento(c.getTipoDocumento() != null ? c.getTipoDocumento().name() : null);
        dto.setNumeroDocumento(c.getNumeroDocumento());
        dto.setContacto(c.getContacto());
        dto.setTelefono(c.getTelefono());
        dto.setEmail(c.getEmail());
        dto.setDireccionDefault(c.getDireccionDefault());
        dto.setFechaRegistro(c.getFechaRegistro());
        return dto;
    }
}