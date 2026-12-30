package com.archmind.instagram;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.archmind.acesso.AcessoBase;
import jakarta.servlet.http.Cookie;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.test.context.TestPropertySource;

/** Sem as variáveis da Meta no ambiente: o botão explica o que falta e nada é chamado fora. */
@Import(InstagramSemConfigTest.ConfigMeta.class)
@TestPropertySource(properties = {"archmind.meta.app-id=", "archmind.instagram.token-chave=nao-e-base64-de-32-bytes"})
class InstagramSemConfigTest extends AcessoBase {

    @TestConfiguration
    static class ConfigMeta {
        @Bean
        @Primary
        MetaSimulada metaSimulada() {
            return new MetaSimulada();
        }
    }

    @Autowired
    MetaSimulada meta;

    @Test
    void semConfiguracaoExplicaOQueFaltaESemChamarAMeta() throws Exception {
        meta.reiniciar();
        Cookie c = criarContaTitular("ana@studio.com");
        mvc.perform(getCom("/api/instagram", c))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.conexao.situacao").value("NAO_CONFIGURADA"))
                .andExpect(jsonPath("$.conexao.faltando.length()").value(3))
                .andExpect(jsonPath("$.conexao.faltando[0]").value("META_APP_ID"))
                .andExpect(jsonPath("$.conexao.faltando[2]").value("INSTAGRAM_TOKEN_CHAVE"));
        mvc.perform(postJson("/api/instagram/conexao/iniciar", Map.of(), c))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.erro").value("meta_nao_configurada"))
                .andExpect(jsonPath("$.faltando.length()").value(3));
        mvc.perform(postJson("/api/instagram/conexao/token", Map.of("token", "abc"), c))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.erro").value("meta_nao_configurada"));
        mvc.perform(postJson("/api/instagram/conexao/atualizar", Map.of(), c)).andExpect(status().isConflict());
        assertEquals(0, meta.chamadasDeBusca.get());
        assertEquals(0, jdbc.queryForObject("select count(*) from instagram_conexao", Integer.class));
    }
}
