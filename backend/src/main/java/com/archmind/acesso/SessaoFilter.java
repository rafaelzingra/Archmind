package com.archmind.acesso;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

/** Carrega usuário, papel e escritório do banco a cada chamada; nada disso vem do token nem do corpo. */
public class SessaoFilter extends OncePerRequestFilter {

    private final SessaoService sessoes;
    private final AcessoSemLogin semLogin;

    public SessaoFilter(SessaoService sessoes, AcessoSemLogin semLogin) {
        this.sessoes = sessoes;
        this.semLogin = semLogin;
    }

    /** A saúde responde mesmo com o banco fora do ar, e carregar o usuário depende dele. */
    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return "/api/saude".equals(request.getRequestURI());
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        if (semLogin.ativo()) {
            if (semLogin.veioDesteComputador(request)) {
                autenticar(semLogin.titular());
            }
            chain.doFilter(request, response);
            return;
        }
        Cookie[] cookies = request.getCookies();
        if (cookies != null) {
            for (Cookie c : cookies) {
                if (SessaoService.COOKIE.equals(c.getName()) && !c.getValue().isEmpty()) {
                    sessoes.carregar(c.getValue()).ifPresent(SessaoFilter::autenticar);
                    break;
                }
            }
        }
        chain.doFilter(request, response);
    }

    private static void autenticar(UsuarioLogado u) {
        SecurityContextHolder.getContext()
                .setAuthentication(new UsernamePasswordAuthenticationToken(
                        u, null, List.of(new SimpleGrantedAuthority("ROLE_" + u.papel()))));
    }
}
