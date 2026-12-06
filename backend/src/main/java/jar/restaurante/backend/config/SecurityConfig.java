package jar.restaurante.backend.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

    @Bean
    SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
            .csrf(csrf -> csrf.disable())
            .cors(Customizer.withDefaults())
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                // Técnicas
                .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                .requestMatchers("/error").permitAll()

                // Login
                .requestMatchers("/api/auth/**").permitAll()

                // Menú: cualquier usuario con sesión
                .requestMatchers(HttpMethod.GET,
                        "/api/categorias/**", "/api/combos/**", "/api/productos/**")
                        .hasAnyRole("ADMIN", "GERENTE", "CAJERA", "MESERO", "CLIENTE")
                // Mesas
                .requestMatchers(HttpMethod.GET, "/api/mesas/**")
                        .hasAnyRole("ADMIN", "GERENTE", "CAJERA", "MESERO")

               // Operación
                .requestMatchers(HttpMethod.GET, "/api/operacion/cocina")
                        .hasAnyRole("ADMIN", "GERENTE", "COCINA")
                .requestMatchers(HttpMethod.PATCH, "/api/operacion/cocina/*/estado")
                        .hasAnyRole("ADMIN", "GERENTE", "COCINA")
                .requestMatchers(HttpMethod.GET, "/api/operacion/pedidos-listos")
                        .hasAnyRole("ADMIN", "GERENTE", "CAJERA", "MESERO", "REPARTIDOR")

                // Ventas (sin COCINA)
                .requestMatchers(HttpMethod.GET, "/api/ventas/**")
                        .hasAnyRole("ADMIN", "GERENTE", "CAJERA", "MESERO", "REPARTIDOR")
                .requestMatchers(HttpMethod.POST, "/api/ventas")
                        .hasAnyRole("ADMIN", "GERENTE", "CAJERA", "MESERO")
                .requestMatchers(HttpMethod.PATCH, "/api/ventas/*/estado")
                        .hasAnyRole("ADMIN", "GERENTE", "CAJERA", "MESERO", "REPARTIDOR")

                // Reportes y auditoría
                .requestMatchers(HttpMethod.GET, "/api/reportes/cajas")
                        .hasAnyRole("ADMIN", "GERENTE", "CAJERA")
                .requestMatchers(HttpMethod.GET, "/api/reportes/ventas-diarias", "/api/reportes/incidentes-abiertos")
                        .hasAnyRole("ADMIN", "GERENTE")        

                // Todo lo que no esté arriba queda bloqueado
                .anyRequest().denyAll())
            .oauth2ResourceServer(oauth -> oauth
                .jwt(jwt -> jwt.jwtAuthenticationConverter(jwtAuthenticationConverter())));
        return http.build();
    }

    @Bean
        public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        // Permite cualquier puerto local (React 3000, Vite 5173, Angular 4200, Live Server 5500)
        config.setAllowedOriginPatterns(List.of("http://localhost:*", "http://127.0.0.1:*"));
        // Incluye PATCH porque lo usas para cambiar estados en Cocina y Ventas
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("*"));
        config.setExposedHeaders(List.of("Authorization"));
        config.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
        }

    // Lee el claim "roles" del token y lo convierte en ROLE_ADMIN, ROLE_CAJERA, etc.
    private JwtAuthenticationConverter jwtAuthenticationConverter() {
        JwtGrantedAuthoritiesConverter authorities = new JwtGrantedAuthoritiesConverter();
        authorities.setAuthoritiesClaimName("roles");
        authorities.setAuthorityPrefix("ROLE_");
        JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
        converter.setJwtGrantedAuthoritiesConverter(authorities);
        return converter;
    }



    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}