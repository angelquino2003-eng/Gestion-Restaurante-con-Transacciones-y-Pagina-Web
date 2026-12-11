package jar.restaurante.backend.config;

import java.util.List;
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
                // Técnicas y autenticación / registro de cliente web
                .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                .requestMatchers("/error").permitAll()
                .requestMatchers("/api/auth/**").permitAll()

                // Menú público: cualquier visitante web puede consultar categorías, combos y productos
                .requestMatchers(HttpMethod.GET,
                        "/api/categorias/**", "/api/combos/**", "/api/productos/**")
                        .permitAll()

                // Gestión de menú: solo ADMIN o GERENTE pueden crear, editar o cambiar precios/estado
                .requestMatchers(HttpMethod.POST,
                        "/api/categorias/**", "/api/combos/**", "/api/productos/**")
                        .hasAnyRole("ADMIN", "GERENTE")
                .requestMatchers(HttpMethod.PUT,
                        "/api/categorias/**", "/api/combos/**", "/api/productos/**")
                        .hasAnyRole("ADMIN", "GERENTE")
                .requestMatchers(HttpMethod.PATCH,
                        "/api/categorias/**", "/api/combos/**", "/api/productos/**")
                        .hasAnyRole("ADMIN", "GERENTE")
                .requestMatchers(HttpMethod.DELETE,
                        "/api/categorias/**", "/api/combos/**", "/api/productos/**")
                        .hasAnyRole("ADMIN", "GERENTE")

                // Mesas
                .requestMatchers(HttpMethod.GET, "/api/mesas/**")
                        .hasAnyRole("ADMIN", "GERENTE", "CAJERA", "MESERO")
                .requestMatchers(HttpMethod.PATCH, "/api/mesas/*/estado")
                        .hasAnyRole("ADMIN", "GERENTE", "CAJERA", "MESERO")
                .requestMatchers(HttpMethod.POST, "/api/mesas/**")
                        .hasAnyRole("ADMIN", "GERENTE")
                .requestMatchers(HttpMethod.PUT, "/api/mesas/**")
                        .hasAnyRole("ADMIN", "GERENTE")

                // Operación
                .requestMatchers(HttpMethod.GET, "/api/operacion/cocina")
                        .hasAnyRole("ADMIN", "GERENTE", "COCINA")
                .requestMatchers(HttpMethod.PATCH, "/api/operacion/cocina/*/estado")
                        .hasAnyRole("ADMIN", "GERENTE", "COCINA")
                .requestMatchers(HttpMethod.GET, "/api/operacion/pedidos-listos")
                        .hasAnyRole("ADMIN", "GERENTE", "CAJERA", "MESERO", "REPARTIDOR")

                // Ventas (requiere sesión; el cliente autenticado puede crear su pedido)
                .requestMatchers(HttpMethod.GET, "/api/ventas/**")
                        .hasAnyRole("ADMIN", "GERENTE", "CAJERA", "MESERO", "REPARTIDOR", "CLIENTE")
                .requestMatchers(HttpMethod.POST, "/api/ventas/*/detalles")
                        .hasAnyRole("ADMIN", "GERENTE", "CAJERA", "MESERO")
                .requestMatchers(HttpMethod.POST, "/api/ventas")
                        .hasAnyRole("ADMIN", "GERENTE", "CAJERA", "MESERO", "CLIENTE")
                .requestMatchers(HttpMethod.PATCH, "/api/ventas/*/estado")
                        .hasAnyRole("ADMIN", "GERENTE", "CAJERA", "MESERO", "REPARTIDOR")

                // Reportes y auditoría
                .requestMatchers(HttpMethod.GET, "/api/reportes/operacion-actual")
                        .hasAnyRole("ADMIN", "GERENTE", "CAJERA", "MESERO", "COCINA")
                .requestMatchers(HttpMethod.GET, "/api/reportes/cajas")
                        .hasAnyRole("ADMIN", "GERENTE", "CAJERA")
                .requestMatchers(HttpMethod.GET,
                        "/api/reportes/ventas-diarias",
                        "/api/reportes/incidentes-abiertos",
                        "/api/reportes/bitacora",
                        "/api/reportes/top-vendidos")
                        .hasAnyRole("ADMIN", "GERENTE")
                .requestMatchers(HttpMethod.GET, "/api/reportes/**")
                        .hasAnyRole("ADMIN", "GERENTE", "CAJERA")

                // Cajas
                .requestMatchers(HttpMethod.GET, "/api/cajas/**")
                        .hasAnyRole("ADMIN", "GERENTE", "CAJERA", "MESERO")
                .requestMatchers(HttpMethod.POST, "/api/cajas/abrir")
                        .hasAnyRole("ADMIN", "GERENTE", "CAJERA")
                .requestMatchers(HttpMethod.PATCH, "/api/cajas/*/cerrar")
                        .hasAnyRole("ADMIN", "GERENTE", "CAJERA")

                // Métodos de pago
                .requestMatchers(HttpMethod.GET, "/api/metodos-pago/**")
                        .hasAnyRole("ADMIN", "GERENTE", "CAJERA", "MESERO", "CLIENTE")

                // Pagos
                .requestMatchers(HttpMethod.GET, "/api/pagos/venta/**")
                        .hasAnyRole("ADMIN", "GERENTE", "CAJERA", "MESERO", "REPARTIDOR", "CLIENTE")
                .requestMatchers(HttpMethod.GET, "/api/pagos/**")
                        .hasAnyRole("ADMIN", "GERENTE", "CAJERA")
                .requestMatchers(HttpMethod.POST, "/api/pagos")
                        .hasAnyRole("ADMIN", "GERENTE", "CAJERA", "MESERO", "CLIENTE")
                .requestMatchers(HttpMethod.PATCH, "/api/pagos/*/confirmar", "/api/pagos/*/rechazar")
                        .hasAnyRole("ADMIN", "GERENTE", "CAJERA")
                .requestMatchers(HttpMethod.PATCH, "/api/pagos/*/reembolsar")
                        .hasAnyRole("ADMIN", "GERENTE")

                // Comprobantes
                .requestMatchers(HttpMethod.GET, "/api/comprobantes/series")
                        .hasAnyRole("ADMIN", "GERENTE", "CAJERA")
                .requestMatchers(HttpMethod.GET, "/api/comprobantes/venta/**")
                        .hasAnyRole("ADMIN", "GERENTE", "CAJERA", "MESERO", "CLIENTE")
                .requestMatchers(HttpMethod.GET, "/api/comprobantes/**")
                        .hasAnyRole("ADMIN", "GERENTE", "CAJERA")
                .requestMatchers(HttpMethod.POST, "/api/comprobantes")
                        .hasAnyRole("ADMIN", "GERENTE", "CAJERA")
                .requestMatchers(HttpMethod.PATCH, "/api/comprobantes/*/anular")
                        .hasAnyRole("ADMIN", "GERENTE")

                // Incidentes
                .requestMatchers(HttpMethod.GET, "/api/incidentes/**")
                        .hasAnyRole("ADMIN", "GERENTE", "CAJERA", "MESERO", "COCINA", "REPARTIDOR")
                .requestMatchers(HttpMethod.POST, "/api/incidentes")
                        .hasAnyRole("ADMIN", "GERENTE", "CAJERA", "MESERO", "COCINA", "REPARTIDOR")
                .requestMatchers(HttpMethod.PATCH, "/api/incidentes/*/resolver")
                        .hasAnyRole("ADMIN", "GERENTE", "CAJERA")

                // Clientes
                .requestMatchers(HttpMethod.GET, "/api/clientes/**")
                        .hasAnyRole("ADMIN", "GERENTE", "CAJERA", "MESERO", "REPARTIDOR")
                .requestMatchers(HttpMethod.POST, "/api/clientes")
                        .hasAnyRole("ADMIN", "GERENTE", "CAJERA", "MESERO")
                .requestMatchers(HttpMethod.PUT, "/api/clientes/*")
                        .hasAnyRole("ADMIN", "GERENTE", "CAJERA")
                .requestMatchers(HttpMethod.DELETE, "/api/clientes/*")
                        .hasAnyRole("ADMIN", "GERENTE")
                        
                // Delivery
                .requestMatchers(HttpMethod.GET, "/api/deliveries/**", "/api/delivery/**")
                        .hasAnyRole("ADMIN", "GERENTE", "CAJERA", "MESERO", "COCINA", "REPARTIDOR")
                .requestMatchers(HttpMethod.POST, "/api/deliveries/**", "/api/delivery/**")
                        .hasAnyRole("ADMIN", "GERENTE", "CAJERA", "MESERO", "CLIENTE")
                .requestMatchers(HttpMethod.PATCH, "/api/deliveries/**", "/api/delivery/**")
                        .hasAnyRole("ADMIN", "GERENTE", "CAJERA", "REPARTIDOR")
                .anyRequest().denyAll())
            .oauth2ResourceServer(oauth -> oauth
                .jwt(jwt -> jwt.jwtAuthenticationConverter(jwtAuthenticationConverter())));
        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOriginPatterns(List.of("http://localhost:*", "http://127.0.0.1:*"));
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("*"));
        config.setExposedHeaders(List.of("Authorization"));
        config.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }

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