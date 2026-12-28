# Estilos do protótipo

Em `telas.html`, `~"nome|ajuste"` quer dizer: aplique o estilo `nome` da tabela e depois o ajuste. `<<nome>>` é um ícone.

| Nome | Estilo |
|---|---|
| `btn` | `min-height:44px;padding:0 18px;border:0;border-radius:6px;background:#0B5A4A;color:#fff;font:600 15px Archivo,Arial,sans-serif;cursor:pointer;white-space:nowrap` |
| `ghost` | `min-height:44px;padding:0 16px;border:1px solid #B9C4BF;border-radius:6px;background:#fff;color:#15201C;font:600 15px Archivo,Arial,sans-serif;cursor:pointer;white-space:nowrap` |
| `link` | `min-height:44px;padding:0;border:0;background:none;color:#0B5A4A;font:600 15px Archivo,Arial,sans-serif;cursor:pointer;text-align:left` |
| `icon` | `width:44px;height:44px;border:0;border-radius:6px;background:none;color:inherit;cursor:pointer;display:flex;align-items:center;justify-content:center;flex:none` |
| `panel` | `background:#fff;border:1px solid #D5DCD9;border-radius:8px;min-width:0` |
| `h1` | `margin:0;font-size:30px;line-height:1.15;font-weight:600;font-stretch:112%;letter-spacing:-0.015em` |
| `h2` | `margin:0;font-size:18px;line-height:1.3;font-weight:600` |
| `mut` | `color:#55615C;font-size:14px;line-height:1.45` |
| `row` | `display:flex;gap:16px;align-items:center;flex-wrap:wrap;padding:14px 20px;border-top:1px solid #E3E8E6` |
| `col` | `display:flex;flex-direction:column` |
| `split` | `display:flex;flex-wrap:wrap;gap:24px;align-items:flex-start` |
| `inp` | `min-height:44px;box-sizing:border-box;width:100%;padding:0 12px;border:1px solid #87948E;border-radius:6px;background:#fff;color:#15201C;font:400 15px Archivo,Arial,sans-serif` |
| `lab` | `display:flex;flex-direction:column;gap:6px;font-size:14px;font-weight:600` |
| `th` | `text-align:left;font-size:13px;font-weight:600;color:#55615C;padding:12px 16px;border-bottom:1px solid #D5DCD9` |
| `td` | `font-size:15px;padding:12px 16px;border-bottom:1px solid #E3E8E6;vertical-align:middle` |
| `num` | `font-variant-numeric:tabular-nums;white-space:nowrap` |
| `page` | `display:flex;flex-direction:column;gap:28px;max-width:1240px;margin:0 auto` |
| `seg` | `display:inline-flex;border:1px solid #B9C4BF;border-radius:6px;overflow:hidden;background:#fff;align-self:flex-start` |
| `over` | `position:fixed;inset:0;background:rgba(14,42,36,.45);display:flex;justify-content:center;align-items:center;padding:16px;z-index:20;box-sizing:border-box` |
| `dlg` | `background:#fff;border-radius:10px;padding:24px;width:100%;max-width:520px;max-height:88vh;overflow:auto;box-sizing:border-box;display:flex;flex-direction:column;gap:18px` |

Ícones: 24 por 24, só traço de 1.7 com pontas e cantos arredondados, mostrados com 20 px.

| Nome | Desenho |
|---|---|
| `painel` | `M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z` |
| `agenda` | `M4 6h16v14H4zM4 10h16M8 3v5M16 3v5` |
| `tarefas` | `M4 7l2 2 3-4M4 16l2 2 3-4M12 7h8M12 17h8` |
| `cotacoes` | `M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5` |
| `projetos` | `M4 20V9l8-5 8 5v11zM4 14h9v6M13 14v-3` |
| `estudio` | `M12 3l8 5v8l-8 5-8-5V8zM12 12l8-4M12 12L4 8M12 12v9` |
| `financeiro` | `M4 6h16v12H4zM4 10h16M8 15h3` |
| `instagram` | `M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z` |
| `sino` | `M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21h4` |
| `fechar` | `M6 6l12 12M18 6L6 18` |
| `mais` | `M5 12h.01M12 12h.01M19 12h.01` |
| `novo` | `M12 5v14M5 12h14` |
| `check` | `M5 12l5 5 9-10` |
| `name` | `Main` |

Até 820 px de largura vale o modo celular: o menu lateral some, aparece a barra inferior, a agenda vira lista por dia e o conteúdo tem margem de 20 px no topo e 16 px nos lados.
