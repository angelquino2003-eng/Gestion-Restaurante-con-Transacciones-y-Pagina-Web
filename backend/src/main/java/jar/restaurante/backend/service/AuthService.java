package jar.restaurante.backend.service;

import jar.restaurante.backend.dto.LoginRequest;
import jar.restaurante.backend.dto.LoginResponse;
import jar.restaurante.backend.dto.RegisterRequest;
import jar.restaurante.backend.entity.Cliente;
import jar.restaurante.backend.entity.RolUsuario;
import jar.restaurante.backend.entity.Usuario;
import jar.restaurante.backend.repository.ClienteRepository;
import jar.restaurante.backend.repository.UsuarioRepository;
import jar.restaurante.backend.security.JwtService;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AuthService {

    private final UsuarioRepository usuarios;
    private final ClienteRepository clientes;
    private final PasswordEncoder encoder;
    private final JwtService jwtService;
    private final String hashRelleno;

    public AuthService(
            UsuarioRepository usuarios,
            ClienteRepository clientes,
            PasswordEncoder encoder,
            JwtService jwtService) {
        this.usuarios = usuarios;
        this.clientes = clientes;
        this.encoder = encoder;
        this.jwtService = jwtService;
        this.hashRelleno = encoder.encode("relleno-no-es-una-clave-real");
    }

    public LoginResponse login(LoginRequest req) {
        Usuario u = usuarios.findByUsername(req.username()).orElse(null);

        boolean ok;
        if (u == null) {
            encoder.matches(req.password(), hashRelleno);
            ok = false;
        } else {
            ok = encoder.matches(req.password(), u.getPasswordHash())
                    && Boolean.TRUE.equals(u.getActivo());
        }

        if (!ok) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Usuario o contraseña incorrectos");
        }

        return buildLoginResponse(u);
    }

    @Transactional
    public LoginResponse registrarCliente(RegisterRequest req) {
        String usernameLimpio = req.username().trim();
        if (usuarios.existsByUsername(usernameLimpio)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "El nombre de usuario ya está en uso");
        }

        String emailLimpio = (req.email() != null && !req.email().isBlank())
                ? req.email().trim()
                : null;
        if (emailLimpio != null && clientes.existsByEmail(emailLimpio)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "El correo ya está registrado");
        }

        Cliente cliente = new Cliente();
        cliente.setTipoCliente(Cliente.TipoCliente.natural);
        cliente.setNombre(req.nombre().trim());
        cliente.setEmail(emailLimpio);
        cliente.setTelefono(req.telefono() != null && !req.telefono().isBlank() ? req.telefono().trim() : null);
        cliente.setDireccionDefault(
                req.direccionDefault() != null && !req.direccionDefault().isBlank()
                        ? req.direccionDefault().trim()
                        : null);
        Cliente clienteGuardado = clientes.save(cliente);

        Usuario usuario = new Usuario();
        usuario.setUsername(usernameLimpio);
        usuario.setPasswordHash(encoder.encode(req.password()));
        usuario.setRol(RolUsuario.CLIENTE);
        usuario.setIdCliente(clienteGuardado.getIdCliente());
        usuario.setActivo(true);
        if (usuario.getFechaCreacion() == null) {
            usuario.setFechaCreacion(LocalDateTime.now());
        }
        Usuario usuarioGuardado = usuarios.save(usuario);

        return buildLoginResponse(usuarioGuardado);
    }

    private LoginResponse buildLoginResponse(Usuario u) {
        String rol = u.getRol().name();
        String token = jwtService.generate(
                u.getUsername(),
                List.of(rol),
                u.getIdUsuario(),
                u.getIdEmpleado(),
                u.getIdCliente(),
                u.getIdRepartidor());

        return new LoginResponse(
                token,
                "Bearer",
                u.getUsername(),
                rol,
                u.getIdUsuario(),
                u.getIdEmpleado(),
                u.getIdCliente(),
                u.getIdRepartidor());
    }
}