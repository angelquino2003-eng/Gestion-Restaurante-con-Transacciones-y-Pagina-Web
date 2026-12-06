package jar.restaurante.backend.service;

import jar.restaurante.backend.dto.LoginRequest;
import jar.restaurante.backend.dto.LoginResponse;
import jar.restaurante.backend.entity.Usuario;
import jar.restaurante.backend.repository.UsuarioRepository;
import jar.restaurante.backend.security.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class AuthService {

    private final UsuarioRepository usuarios;
    private final PasswordEncoder encoder;
    private final JwtService jwtService;
    // Hash de relleno: si el usuario no existe, igual comparamos contra algo
    // para que la respuesta tarde lo mismo y no revele qué usernames existen.
    private final String hashRelleno;

    public AuthService(UsuarioRepository usuarios, PasswordEncoder encoder, JwtService jwtService) {
        this.usuarios = usuarios;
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

        // Mismo error para "no existe", "clave mala" e "inactivo"
        if (!ok) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        }

        String rol = u.getRol().name();
        String token = jwtService.generate(u.getUsername(), List.of(rol));
        return new LoginResponse(token, "Bearer", u.getUsername(), rol);
    }
}