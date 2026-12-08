package jar.restaurante.backend.security;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Collection;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;

@Service
public class JwtService {

    private final JwtEncoder encoder;
    private final long expirationMinutes;

    public JwtService(JwtEncoder encoder,
                      @Value("${app.jwt.expiration-minutes:60}") long expirationMinutes) {
        this.encoder = encoder;
        this.expirationMinutes = expirationMinutes;
    }

    public String generate(String username, Collection<String> roles) {
        return generate(username, roles, null, null, null, null);
    }

    public String generate(
            String username,
            Collection<String> roles,
            Integer idUsuario,
            Integer idEmpleado,
            Integer idCliente,
            Integer idRepartidor) {

        Instant now = Instant.now();
        JwtClaimsSet.Builder claims = JwtClaimsSet.builder()
                .issuer("restaurante-backend")
                .issuedAt(now)
                .expiresAt(now.plus(expirationMinutes, ChronoUnit.MINUTES))
                .subject(username)
                .claim("roles", roles);

        if (idUsuario != null) {
            claims.claim("idUsuario", idUsuario);
        }
        if (idEmpleado != null) {
            claims.claim("idEmpleado", idEmpleado);
        }
        if (idCliente != null) {
            claims.claim("idCliente", idCliente);
        }
        if (idRepartidor != null) {
            claims.claim("idRepartidor", idRepartidor);
        }

        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        return encoder.encode(JwtEncoderParameters.from(header, claims.build())).getTokenValue();
    }
}