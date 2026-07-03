package com.siga.internshipflow.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import org.springframework.core.convert.converter.Converter;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collection;
import java.util.Map;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

    @org.springframework.beans.factory.annotation.Value("${security.enabled:true}")
    private boolean securityEnabled;
    @org.springframework.beans.factory.annotation.Value("${spring.security.oauth2.resourceserver.jwt.jwk-set-uri:http://localhost:8082/realms/internshipflow/protocol/openid-connect/certs}")
    private String jwkSetUri;
    @org.springframework.beans.factory.annotation.Value("${cors.allowed-origins:http://localhost:4200,http://127.0.0.1:4200}")
    private String allowedOrigins;

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        if (!securityEnabled) {
            http
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .csrf(csrf -> csrf.disable())
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth.anyRequest().permitAll());
            return http.build();
        }

        http
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))
            .csrf(csrf -> csrf.disable())
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                // Public endpoints
                .requestMatchers("/public/**").permitAll()
                .requestMatchers("/ws/**", "/ws/info/**").permitAll()
                .requestMatchers("/api-docs/**", "/swagger-ui/**", "/swagger-ui.html").permitAll()
                .requestMatchers("/actuator/**").permitAll()

                // Candidatures
                .requestMatchers(HttpMethod.GET, "/candidatures/me").hasRole("ETUDIANT")
                .requestMatchers(HttpMethod.POST, "/candidatures/**").hasAnyRole("ETUDIANT", "RH", "ADMIN")
                .requestMatchers(HttpMethod.GET, "/candidatures/**").hasAnyRole("RH", "ADMIN")

                // Etudiants
                .requestMatchers(HttpMethod.POST, "/etudiants/me").hasRole("ETUDIANT")
                .requestMatchers(HttpMethod.GET, "/etudiants/me").hasRole("ETUDIANT")
                .requestMatchers(HttpMethod.POST, "/etudiants/**").hasAnyRole("RH", "ADMIN")
                .requestMatchers(HttpMethod.GET, "/etudiants/**").hasAnyRole("RH", "ADMIN")

                // Stages
                .requestMatchers(HttpMethod.GET, "/stages/**").hasAnyRole("SUPERVISEUR", "RH", "ADMIN")
                .requestMatchers(HttpMethod.POST, "/stages/**").hasAnyRole("RH", "ADMIN")
                .requestMatchers(HttpMethod.PUT, "/stages/**").hasAnyRole("SUPERVISEUR", "RH", "ADMIN")

                // Attestations
                .requestMatchers(HttpMethod.GET, "/attestations/**").hasAnyRole("RH", "ADMIN")
                .requestMatchers(HttpMethod.POST, "/attestations/**").hasAnyRole("RH", "ADMIN")

                // Workflow / Camunda facade
                .requestMatchers("/workflows/**").hasAnyRole("SUPERVISEUR", "RH", "ADMIN")
                .requestMatchers(HttpMethod.GET, "/notifications/me").authenticated()
                .requestMatchers(HttpMethod.GET, "/documents/**").hasAnyRole("ETUDIANT", "RH", "ADMIN")
                .requestMatchers(HttpMethod.POST, "/documents/**").hasAnyRole("ETUDIANT", "RH", "ADMIN")

                .anyRequest().authenticated()
            )
            .oauth2ResourceServer(oauth2 -> oauth2
                .jwt(jwt -> jwt.jwtAuthenticationConverter(jwtAuthenticationConverter()))
            );
        
        return http.build();
    }

    @Bean
    public org.springframework.security.oauth2.jwt.JwtDecoder jwtDecoder() {
        if (!securityEnabled) {
            return token -> {
                throw new UnsupportedOperationException("Security is disabled");
            };
        }
        return org.springframework.security.oauth2.jwt.NimbusJwtDecoder.withJwkSetUri(jwkSetUri).build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOrigins(
            Arrays.stream(allowedOrigins.split(","))
                .map(origin -> origin == null ? "" : origin.trim())
                .filter(origin -> !origin.isEmpty())
                .toList()
        );
        configuration.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"));
        configuration.setAllowedHeaders(Arrays.asList("*"));
        configuration.setAllowCredentials(true);
        
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }

    @Bean
    public JwtAuthenticationConverter jwtAuthenticationConverter() {
        Converter<Jwt, Collection<GrantedAuthority>> grantedAuthoritiesConverter = jwt -> {
            Collection<GrantedAuthority> authorities = new ArrayList<>();

            Object realmAccess = jwt.getClaim("realm_access");
            if (realmAccess instanceof Map<?, ?> ra) {
                Object roles = ra.get("roles");
                if (roles instanceof Collection<?> rc) {
                    rc.forEach(role -> authorities.add(new SimpleGrantedAuthority("ROLE_" + role)));
                }
            }

            Object resourceAccess = jwt.getClaim("resource_access");
            if (resourceAccess instanceof Map<?, ?> resources) {
                resources.values().forEach(val -> {
                    if (val instanceof Map<?, ?> client) {
                        Object roles = client.get("roles");
                        if (roles instanceof Collection<?> rc) {
                            rc.forEach(role -> authorities.add(new SimpleGrantedAuthority("ROLE_" + role)));
                        }
                    }
                });
            }

            return authorities;
        };

        JwtAuthenticationConverter jwtAuthenticationConverter = new JwtAuthenticationConverter();
        jwtAuthenticationConverter.setJwtGrantedAuthoritiesConverter(grantedAuthoritiesConverter);
        return jwtAuthenticationConverter;
    }
}
