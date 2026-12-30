package com.archmind.acesso;

import java.time.Clock;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
public class SegurancaConfig {

    @Bean
    Clock clock() {
        return Clock.systemUTC();
    }

    /** Sem usuários em memória do Spring: evita a conta padrão gerada na subida. */
    @Bean
    UserDetailsService semUsuariosEmMemoria() {
        return username -> {
            throw new UsernameNotFoundException(username);
        };
    }

    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(10);
    }

    @Bean
    SecurityFilterChain filtros(HttpSecurity http, SessaoService sessoes, AcessoSemLogin semLogin) throws Exception {
        http.csrf(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .formLogin(AbstractHttpConfigurer::disable)
                .logout(AbstractHttpConfigurer::disable)
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .addFilterBefore(new SessaoFilter(sessoes, semLogin), UsernamePasswordAuthenticationFilter.class)
                .authorizeHttpRequests(a -> {
                    if (semLogin.ativo()) {
                        // Contas, convites e equipe ficam fechados enquanto o login estiver desligado
                        a.requestMatchers("/api/entrada", "/api/conta", "/api/convites/**", "/api/equipe/**")
                                .denyAll()
                                .requestMatchers(HttpMethod.POST, "/api/sessao")
                                .denyAll();
                    }
                    a
                        // Públicas
                        .requestMatchers("/api/saude", "/api/entrada", "/api/conta", "/api/convites/**")
                        .permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/sessao")
                        .permitAll()
                        // Volta do login da Meta: o navegador chega sem cookie; só age com o state de uso único
                        .requestMatchers(HttpMethod.GET, "/api/instagram/conexao/retorno")
                        .permitAll()
                        // Programa do computador: confere o próprio segredo em PonteController
                        .requestMatchers("/api/ponte/**")
                        .permitAll()
                        // Rotas do titular: toda regra nova de papel entra nesta lista
                        .requestMatchers("/api/equipe/**", "/api/cotacoes/**", "/api/contas/**", "/api/instagram/**")
                        .hasRole("TITULAR")
                        .anyRequest()
                        .authenticated();
                })
                .exceptionHandling(e -> e.authenticationEntryPoint((req, res, ex) -> {
                            res.setStatus(401);
                            res.setContentType("application/json");
                            res.getWriter().write("{\"erro\":\"nao_autenticado\"}");
                        })
                        .accessDeniedHandler((req, res, ex) -> {
                            res.setStatus(403);
                            res.setContentType("application/json");
                            res.getWriter().write("{\"erro\":\"sem_permissao\"}");
                        }));
        return http.build();
    }
}
