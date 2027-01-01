package com.archmind.instagram;

import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;

/**
 * Único ponto de leitura das semanas: a mesma semana pode ter uma linha MANUAL e outra API, e o valor da Meta vale
 * por campo (senão o digitado). Usado pelo GET /api/instagram e pela ponte do estúdio.
 */
public final class LeituraInstagram {

    private static final String[][] CAMPOS = {
        {"visualizacoes", "visualizacoes"},
        {"seguidores", "seguidores"},
        {"interacoes", "interacoes"},
        {"visitasPerfil", "visitas_perfil"}
    };

    private LeituraInstagram() {}

    /** Uma semana por início, da mais nova para a mais antiga, entre as datas (nulas = sem limite). */
    public static List<Map<String, Object>> semanas(
            JdbcTemplate jdbc, UUID esc, LocalDate de, LocalDate ate, int limite) {
        StringBuilder sql = new StringBuilder("select inicio");
        for (String[] c : CAMPOS) {
            String col = c[1];
            sql.append(", max(").append(col).append(") filter (where fonte = 'API') as a_").append(col);
            sql.append(", max(").append(col).append(") filter (where fonte = 'MANUAL') as m_").append(col);
        }
        sql.append(" from instagram_semana where escritorio_id = ?")
                .append(" and (?::date is null or inicio >= ?::date) and (?::date is null or inicio <= ?::date)")
                .append(" group by inicio order by inicio desc limit ?");
        return jdbc.query(
                sql.toString(),
                (rs, n) -> {
                    LocalDate ini = rs.getObject("inicio", LocalDate.class);
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("inicio", ini.toString());
                    m.put("fim", ini.plusDays(6).toString());
                    Map<String, Object> fontes = new LinkedHashMap<>();
                    boolean daMeta = false;
                    for (String[] c : CAMPOS) {
                        long a = rs.getLong("a_" + c[1]);
                        Long api = rs.wasNull() ? null : a;
                        long ma = rs.getLong("m_" + c[1]);
                        Long manual = rs.wasNull() ? null : ma;
                        m.put(c[0], api != null ? api : manual);
                        fontes.put(c[0], api != null ? "API" : manual != null ? "MANUAL" : null);
                        daMeta |= api != null;
                    }
                    m.put("fonte", daMeta ? "API" : "MANUAL");
                    m.put("fontes", fontes);
                    return m;
                },
                esc,
                de,
                de,
                ate,
                ate,
                limite);
    }
}
