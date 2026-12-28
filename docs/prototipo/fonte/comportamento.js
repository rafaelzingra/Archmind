const IC = /*ICONS*/;
const ETAPAS = ['Briefing', 'Estudo preliminar', 'Anteprojeto', 'Executivo', 'Obra'];
const DIAS = ['Sem dia', 'Segunda, 11', 'Terça, 12', 'Quarta, 13', 'Quinta, 14', 'Sexta, 15'];
const ALERTA = '#A33D0B', OK = '#0B5A4A', NEUTRO = '#55615C';
const brl = (n) => 'R$ ' + String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.');
const PROJ = [
  { nome: 'Casa Jatobá', tipo: 'Residência', area: '79 m²', etapa: 3, prazo: 'Entrega 29 jan', cliente: 'Helena e Davi Moura', local: 'Terreno em aclive',
    parede: 'M10 10H22M46 10H54M66 10H90M116 10H146M176 10H190V20M190 40V56M190 76V85H130V120H112M100 120H60M28 120H10V10M10 75H46M58 75H75V120M75 75H98M110 75H130M130 10V28M130 40V56M130 68V120M130 48H190',
    fino: 'M54 10L54 22A12 12 0 0 0 66 10M46 75L46 87A12 12 0 0 0 58 75M110 75L110 87A12 12 0 0 1 98 75M130 28L142 28A12 12 0 0 1 130 40M130 56L142 56A12 12 0 0 1 130 68M22 8.4H46V11.6H22ZM22 10H46M90 8.4H116V11.6H90ZM90 10H116M146 8.4H176V11.6H146ZM146 10H176M188.4 20H191.6V40H188.4ZM190 20V40M188.4 56H191.6V76H188.4ZM190 56V76M28 118.4H60V121.6H28ZM28 120H60M100 118.4H112V121.6H100ZM100 120H112M18 32H28V62H18ZM40 42H58V54H40ZM86 24H114V42H86ZM160 14H184V38H160ZM160 54H184V80H160ZM14 107H66V115H14ZM80 109H88V117H80ZM116 102H126V116H116Z' },
  { nome: 'Apartamento 82', tipo: 'Interiores', area: '96 m²', etapa: 2, prazo: 'Apresentar 5 fev', cliente: 'Renata Prado', local: '8º andar',
    parede: 'M15 58V110H15M15 46V25H30M66 25H100M130 25H150M178 25H185V110H158M144 110H54M36 110H15M85 25V46M85 58V68H104M116 68H144M156 68H185M135 68V110M60 110V84M60 72V68M15 68H85',
    fino: 'M15 46L27 46A12 12 0 0 1 15 58M85 46L97 46A12 12 0 0 1 85 58M116 68L116 80A12 12 0 0 1 104 68M144 68L144 80A12 12 0 0 0 156 68M60 72L48 72A12 12 0 0 0 60 84M30 23.4H66V26.6H30ZM30 25H66M100 23.4H130V26.6H100ZM100 25H130M150 23.4H178V26.6H150ZM150 25H178M36 108.4H54V111.6H36ZM36 110H54M144 108.4H158V111.6H144ZM144 110H158M34 30H70V39H34ZM42 47H62V57H42ZM108 30H130V54H108ZM152 30H180V54H152ZM19 97H50V105H19ZM66 98H76V106H66ZM104 97H130V106H104ZM162 97H181V106H162Z' },
  { nome: 'Café Miúdo', tipo: 'Comercial', area: '58 m²', etapa: 4, prazo: 'Abertura 26 fev', cliente: 'Caio Lins', local: 'Térreo com vitrine',
    parede: 'M42 15H170V115H42M30 115V108M30 22V15H42M30 115H42M30 62V58M30 78V74M125 15V32M125 44V86M125 98V115M125 65H170',
    fino: 'M30 62L42 62A12 12 0 0 1 30 74M125 32L137 32A12 12 0 0 1 125 44M125 86L137 86A12 12 0 0 1 125 98M28.4 22H31.6V58H28.4ZM30 22V58M28.4 78H31.6V108H28.4ZM30 78V108M98 25H109V95H98ZM48 30a6 6 0 1 0 .1 0M75 30a6 6 0 1 0 .1 0M75 56a6 6 0 1 0 .1 0M48 88a6 6 0 1 0 .1 0M75 88a6 6 0 1 0 .1 0M146 19H166V29H146ZM148 101H166V111H148Z' },
  { nome: 'Consultório Lume', tipo: 'Saúde', area: '72 m²', etapa: 1, prazo: 'Estudo 22 jan', cliente: 'Bianca Teles', local: 'Sala comercial',
    parede: 'M12 36V30H188V36M188 60V72M188 94V100H104M92 100H12V94M12 58V72M70 30V46M70 58V72M70 84V100M130 30V46M130 58V100M70 65H12',
    fino: 'M70 46L58 46A12 12 0 0 0 70 58M70 72L58 72A12 12 0 0 0 70 84M130 46L142 46A12 12 0 0 1 130 58M92 100L92 88A12 12 0 0 1 104 100M10.4 36H13.6V58H10.4ZM12 36V58M10.4 72H13.6V94H10.4ZM12 72V94M186.4 36H189.6V60H186.4ZM188 36V60M186.4 72H189.6V94H186.4ZM188 72V94M22 36H50V44H22ZM22 86H50V94H22ZM82 35H118V45H82ZM116 60H125V90H116ZM154 35H180V45H154ZM152 80H180V94H152Z' },
];
const ARQ = [
  { ext: 'PDF', nome: 'Pranchas do executivo', info: 'Júlia enviou há 12 minutos', versao: 'Versão 6' },
  { ext: 'DWG', nome: 'Planta geral', info: 'Você enviou ontem', versao: 'Versão 11' },
  { ext: 'SKP', nome: 'Modelo da casa', info: 'Júlia enviou em 8 jan', versao: 'Versão 4' },
  { ext: 'PDF', nome: 'Levantamento do terreno', info: 'Você enviou em 3 nov', versao: 'Versão 1' },
];
const AG = [
  { id: 'arq', nome: 'Arquitetura', faz: 'Monta programa de necessidades, setorização e alternativas de partido.', precisa: 'briefing e dados do terreno', ex: 'Ex.: três alternativas de setorização com a sala voltada para o jardim' },
  { id: '3d', nome: 'Design 3D', faz: 'Cria estudos de volume e imagens conceituais.', precisa: 'planta e referências', ex: 'Ex.: imagem da sala ao fim da tarde, com piso de madeira clara' },
  { id: 'marc', nome: 'Marcenaria', faz: 'Lista as peças de cada móvel, com medidas e material, pronta para o corte.', precisa: 'desenho ou descrição com medidas', ex: 'Ex.: lista de peças do armário do quarto, em MDF 18 mm' },
  { id: 'exec', nome: 'Projeto executivo', faz: 'Prepara lista de pranchas, memorial e quadros de esquadrias e acabamentos.', precisa: 'anteprojeto aprovado', ex: 'Ex.: quadro de esquadrias a partir da planta geral' },
  { id: 'rev', nome: 'Revisão de executivos', faz: 'Confere as pranchas e aponta cota ausente, divergência e item sem especificação.', precisa: 'pranchas em PDF', ex: 'Ex.: conferir as pranchas 01 a 09 antes da entrega' },
];
const ACH = [
  { n: 1, titulo: 'Janela sem peitoril', texto: 'Prancha 04. A janela do estar não indica altura nem peitoril.', x: 318, y: 92 },
  { n: 2, titulo: 'Porta com duas medidas', texto: 'Prancha 04 mostra 80 cm. O quadro de esquadrias, 70 cm.', x: 190, y: 208 },
  { n: 3, titulo: 'Piso do banho sem especificação', texto: 'Não aparece no quadro de acabamentos da prancha 08.', x: 325, y: 300 },
  { n: 4, titulo: 'Ponto da pia fora de lugar', texto: 'Está 30 cm à direita da posição na prancha 07.', x: 190, y: 292 },
];
const ROT = [
  { t: 'Antes e depois do Café Miúdo', f: 'Vídeo de 30 segundos', cenas: [['0 a 3 s', 'Porta fechada do imóvel vazio. Texto: "Aqui vai nascer um café".'], ['3 a 12 s', 'Três cortes da obra, sempre do mesmo ponto.'], ['12 a 24 s', 'O balcão pronto e a luz da vitrine.'], ['24 a 30 s', 'Você no balcão: "Qual canto você escolheria?"']] },
  { t: 'Por que revisar antes da obra', f: 'Vídeo de 40 segundos', cenas: [['0 a 4 s', 'Close em uma prancha marcada. Texto: "Este erro custaria uma parede".'], ['4 a 20 s', 'Você explica a porta com duas medidas.'], ['20 a 34 s', 'A correção no desenho.'], ['34 a 40 s', 'Convite para salvar o vídeo.']] },
  { t: 'Três escolhas da estante da sala', f: 'Carrossel de 5 imagens', cenas: [['Imagem 1', 'Estante inteira. Título: "3 escolhas que mudam uma estante".'], ['2 a 4', 'Altura dos vãos, fundo e iluminação, uma por imagem.'], ['Imagem 5', 'Pergunta: "Livros ou objetos?"']] },
];
class Component extends DCLogic {
  constructor(props) {
    super(props);
    this.pega = null; this.arrastou = false; this.main = null; this.cotEl = null;
    this.refMain = (el) => { this.main = el; };
    this.refCot = (el) => { this.cotEl = el; };
    this.state = {
      tela: this.props.telaInicial || 'painel', dlg: '', toast: '', proj: 'Casa Jatobá', aba: 'geral', modo: 'lista', texto: '', cot: 1, prazoCot: 'sexta, 15 jan', tipoConta: 'r', rot: 0, usados: {}, ev: null, arrasto: null, arq: null, nota: null, foco: 0, dec: {}, comentario: '',
      novo: { tipo: 'tarefa', titulo: '', dia: '3', hora: '11', cat: 'Reunião', local: 'Escritório', projeto: 'Escritório', rp: 'p', valor: '', venc: '20 jan' }, pedido: { agente: 'arq', projeto: 'Casa Jatobá', texto: '' }, criados: [], arqNovos: [],
      
      tarefas: [
        { id: 1, titulo: 'Escolher piso do banho', projeto: 'Casa Jatobá', dia: 3 }, { id: 2, titulo: 'Conferir medidas da bancada', projeto: 'Café Miúdo', dia: 3 },
        { id: 3, titulo: 'Montar painel de referências', projeto: 'Apartamento 82', dia: 4 }, { id: 4, titulo: 'Pedir amostras de tecido', projeto: 'Apartamento 82', dia: 5 },
        { id: 5, titulo: 'Atualizar portfólio', projeto: 'Escritório', dia: 0 }, { id: 6, titulo: 'Enviar ata da reunião', projeto: 'Consultório Lume', dia: 2, feita: true },
      ],
      eventos: [
        { id: 1, dia: 1, h: 10, dur: 1, titulo: 'Reunião da equipe', tipo: 'Reunião', local: 'Escritório' },
        { id: 2, dia: 2, h: 14, dur: 1.5, titulo: 'Consultório Lume', tipo: 'Reunião', local: 'Videochamada', projeto: 'Consultório Lume' },
        { id: 3, dia: 3, h: 9, dur: 1.5, titulo: 'Visita ao Café Miúdo', tipo: 'Obra', local: 'No local', projeto: 'Café Miúdo' },
        { id: 4, dia: 3, h: 14, dur: 1, titulo: 'Renata Prado', tipo: 'Reunião', local: 'Escritório', projeto: 'Apartamento 82' },
        { id: 5, dia: 3, h: 16, dur: 1, titulo: 'Fornecedor de esquadrias', tipo: 'Reunião', local: 'Videochamada', projeto: 'Casa Jatobá' },
        { id: 6, dia: 4, h: 10, dur: 2, titulo: 'Helena e Davi Moura', tipo: 'Reunião', local: 'Escritório', projeto: 'Casa Jatobá' },
        { id: 7, dia: 5, h: 9, dur: 1, titulo: 'Visita ao Café Miúdo', tipo: 'Obra', local: 'No local', projeto: 'Café Miúdo' },
      ],
      cots: [
        { id: 1, e: 1, quem: 'Marina Couto', oque: 'Reforma de cobertura, 140 m²', quando: 'Chegou há 2 horas', chegou: 'hoje, às 7:40,', canal: 'pelo formulário', msg: 'Comprei uma cobertura e quero integrar a cozinha com a área externa. Gostaria de começar a obra em abril.', dados: [['Área', '140 m²'], ['Início desejado', 'Abril'], ['Contato preferido', 'WhatsApp']] },
        { id: 2, e: 1, quem: 'Otávio Reis', oque: 'Loja de rua, 45 m²', quando: 'Chegou ontem', chegou: 'ontem', canal: 'pelo formulário', msg: 'Vou abrir uma loja de vinhos e preciso do projeto completo, com a marcenaria das prateleiras.', dados: [['Área', '45 m²'], ['Início desejado', 'Março'], ['Contato preferido', 'E-mail']] },
        { id: 3, e: 2, quem: 'Lia Fontes', oque: 'Casa de praia, 180 m²', quando: 'Enviar até amanhã', urg: true, diaPrazo: 4, orc: [3200, 7800, 9400, 14600], chegou: 'em 7 jan', canal: 'por indicação', msg: 'Temos o terreno e queremos uma casa térrea para receber a família, com quatro quartos e varanda grande.', dados: [['Área', '180 m²'], ['Início desejado', 'Agosto'], ['Contato preferido', 'WhatsApp']] },
        { id: 4, e: 3, quem: 'Grupo Sereno', oque: 'Recepção de clínica, 60 m²', quando: 'Sem resposta há 5 dias', chegou: 'em 4 jan', canal: 'por e-mail', valor: 18400, enviado: '8 jan', msg: 'Queremos renovar a recepção sem fechar a clínica durante a obra.', dados: [['Área', '60 m²'], ['Início desejado', 'Fevereiro'], ['Contato preferido', 'E-mail']] },
        { id: 5, e: 4, quem: 'Bianca Teles', oque: 'Consultório, 72 m²', quando: 'Aceito em 6 jan', chegou: 'em 14 dez', canal: 'pelo formulário', valor: 21600, msg: 'Preciso de duas salas de atendimento e uma recepção acolhedora.', dados: [['Área', '72 m²'], ['Início desejado', 'Fevereiro'], ['Contato preferido', 'WhatsApp']] },
      ],
      contas: [
        { id: 1, t: 'r', quem: 'Renata Prado', oque: 'Apartamento 82, parcela 2 de 4', projeto: 'Apartamento 82', venc: '10 jan', valor: 6200, atraso: true },
        { id: 2, t: 'r', quem: 'Helena e Davi Moura', oque: 'Casa Jatobá, parcela 3 de 5', projeto: 'Casa Jatobá', venc: '15 jan', valor: 9800 },
        { id: 3, t: 'r', quem: 'Bianca Teles', oque: 'Consultório Lume, parcela 1 de 4', projeto: 'Consultório Lume', venc: '20 jan', valor: 5400 },
        { id: 4, t: 'r', quem: 'Caio Lins', oque: 'Café Miúdo, parcela 4 de 4', projeto: 'Café Miúdo', venc: '8 jan', valor: 5400, paga: true },
        { id: 5, t: 'p', quem: 'Aluguel da sala', oque: 'Janeiro', venc: '15 jan', valor: 2900 },
        { id: 6, t: 'p', quem: 'Licenças de programas', oque: 'Mensalidade', venc: '18 jan', valor: 1150 },
        { id: 7, t: 'p', quem: 'Topografia', oque: 'Casa Jatobá', venc: '22 jan', valor: 1800 },
        { id: 8, t: 'p', quem: 'Contador', oque: 'Janeiro', venc: '5 jan', valor: 620, paga: true },
      ],
      trab: [
        { id: 1, ag: 'rev', titulo: 'Revisar as pranchas 01 a 09', projeto: 'Casa Jatobá', e: 'pronto', tela: 'revisao' },
        { id: 2, ag: 'marc', titulo: 'Lista de peças da estante da sala', projeto: 'Apartamento 82', e: 'pronto', tela: 'marcenaria' },
        { id: 3, ag: '3d', titulo: 'Imagens da recepção', projeto: 'Consultório Lume', e: 'andando', passo: 'Ajustando a luz, etapa 3 de 4' },
        { id: 4, ag: 'arq', titulo: 'Setorização em duas alternativas', projeto: 'Consultório Lume', e: 'aprovado' },
      ],
    };
  }
  cuidaFoco() {
    const dlg = this.state.dlg, antes = this.dlgAntes || '';
    if (dlg === antes) return;
    this.dlgAntes = dlg;
    if (dlg && !antes) this.volta = this.foco;
    setTimeout(() => {
      if (this.state.dlg) { const d = this.caixa(); const alvo = d && (d.querySelector('select,textarea,input') || d.querySelector('button')); if (alvo) alvo.focus(); }
      else if (this.volta && this.volta.isConnected) this.volta.focus();
    }, 30);
  }
  caixa() { return this.main && this.main.parentElement.parentElement.querySelector('[role=dialog]'); }
  tecla(e) {
    if (!this.state.dlg) return;
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); this.setState({ dlg: '' }); return; }
    if (e.key !== 'Tab') return;
    const f = [...this.caixa().querySelectorAll('button,input,select,textarea')], i = f.indexOf(document.activeElement);
    if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); }
  }
  componentWillUnmount() { clearTimeout(this.tm); }
  ir(tela, extra) { this.setState({ tela, dlg: '', ...(extra || {}) }); if (this.main) this.main.scrollTop = 0; }
  irCot(id, fica) { if (fica) this.setState({ cot: id }); else this.ir('cotacoes', { cot: id }); setTimeout(() => { if (this.cotEl && window.innerWidth <= 820) this.cotEl.scrollIntoView({ block: 'start' }); }, 80); }
  diga(toast) { clearTimeout(this.tm); this.setState({ toast }); this.tm = setTimeout(() => this.setState({ toast: '' }), 3200); }
  muda(lista, id, novo) { this.setState((s) => ({ [lista]: s[lista].map((x) => (x.id === id ? { ...x, ...novo } : x)) })); }
  renderVals() {
    this.cuidaFoco();
    const s = this.state, on = (k) => (e) => { const v = e.target.value; this.setState({ [k]: v }); };
    const sub = (g, k) => (e) => { const v = e.target.value; this.setState((z) => ({ [g]: { ...z[g], [k]: v } })); };
    const novas = s.cots.filter((c) => c.e === 1), aEnviar = s.cots.filter((c) => c.e === 2);
    const nomeAg = (id) => AG.find((a) => a.id === id).nome;
    const pend = [];
    aEnviar.forEach((c) => pend.push({ titulo: 'Enviar orçamento para ' + c.quem, quando: c.urg ? 'Vence amanhã' : c.quando, cor: c.urg ? ALERTA : NEUTRO, detalhe: c.oque, acao: 'Montar orçamento', ir: () => this.irCot(c.id) }));
    s.contas.filter((c) => c.atraso && !c.paga).forEach((c) => pend.push({ titulo: 'Parcela de ' + c.quem + ' em atraso', quando: 'Venceu em ' + c.venc, cor: ALERTA, detalhe: brl(c.valor), acao: 'Ver conta', ir: () => this.ir('financeiro', { tipoConta: 'r' }) }));
    novas.forEach((c) => pend.push({ titulo: c.quem + ' pediu uma cotação', quando: c.quando, cor: NEUTRO, detalhe: c.oque, acao: 'Ver pedido', ir: () => this.irCot(c.id) }));
    s.trab.filter((w) => w.e === 'pronto').forEach((w) => pend.push({ titulo: w.titulo, quando: 'Agente terminou', cor: OK, detalhe: w.projeto, acao: 'Conferir', ir: () => this.ir(w.tela) }));
    const soma = (t, paga) => s.contas.filter((c) => c.t === t && !!c.paga === paga).reduce((a, c) => a + c.valor, 0);
    const rec = soma('r', true), arec = soma('r', false), pag = soma('p', true), apag = soma('p', false);
    const nomes = { painel: 'Painel', agenda: 'Agenda', tarefas: 'Tarefas', cotacoes: 'Cotações', projetos: 'Projetos', estudio: 'Estúdio', financeiro: 'Financeiro', instagram: 'Instagram' };
    const pai = { projeto: 'projetos', revisao: 'estudio', marcenaria: 'estudio' }[s.tela] || s.tela;
    const conta = { cotacoes: novas.length + aEnviar.length, estudio: s.trab.filter((w) => w.e === 'pronto').length };
    const item = (k) => ({ nome: nomes[k], icone: IC[k], ir: () => this.ir(k), atual: pai === k ? 'page' : undefined, bg: pai === k ? '#24584C' : 'transparent', peso: pai === k ? 600 : 400, corCel: pai === k ? OK : NEUTRO, conta: conta[k], temConta: !!conta[k] });
    const maisAtivo = ['tarefas', 'cotacoes', 'financeiro', 'instagram'].includes(pai);
    const tar = s.tarefas.map((x) => ({ ...x, feita: !!x.feita, risco: x.feita ? 'line-through' : 'none', alternar: () => this.muda('tarefas', x.id, { feita: !x.feita }), mover: (e) => this.muda('tarefas', x.id, { dia: Number(e.target.value) }) }));
    const hh = (h) => String(Math.floor(h)).padStart(2, '0') + ':' + (h % 1 ? '30' : '00');
    const evs = s.eventos.slice().sort((a, b) => a.dia - b.dia || a.h - b.h).map((e) => { const obra = e.tipo === 'Obra'; const v = { ...e, hora: hh(e.h), faixa: hh(e.h) + ' às ' + hh(e.h + e.dur), data: DIAS[e.dia] + ' de janeiro', top: (e.h - 8) * 60 + 2 + 'px', alt: e.dur * 60 - 4 + 'px', bg: obra ? '#15403A' : '#D3E6E0', cor: obra ? '#fff' : '#0E2A24', temProj: !!e.projeto }; v.irProj = () => this.ir('projeto', { proj: e.projeto, aba: 'geral' }); v.abrir = () => this.setState({ dlg: 'evento', ev: e.id });
      const g = s.arrasto && s.arrasto.id === e.id ? s.arrasto : null;
      v.mover = g ? 'translate(' + g.dx + 'px,0)' : 'none'; v.z = g ? 5 : 1; v.sombra = g ? '0 6px 18px rgba(14,42,36,.3)' : 'none'; v.diaSel = String(e.dia); v.mudarDia = (q) => this.mudaDia(e, Number(q.target.value));
      const par = s.eventos.filter((o) => o.dia === e.dia && o.h < e.h + e.dur && e.h < o.h + o.dur).sort((a, b) => a.h - b.h || a.id - b.id), k = par.findIndex((o) => o.id === e.id);
      v.larg = 'calc(' + 100 / par.length + '% - 8px)'; v.esq = 'calc(' + (100 / par.length) * k + '% + 4px)';
      v.clicar = (q) => { if (this.arrastou && q.detail) { this.arrastou = false; return; } this.arrastou = false; v.abrir(); };
      v.pegar = (q) => { if (q.button) return; this.arrastou = false; this.pega = { id: e.id, x: q.clientX, grade: q.currentTarget.parentElement.parentElement }; try { q.currentTarget.setPointerCapture(q.pointerId); } catch (_) {} };
      v.levar = (q) => { if (!this.pega || this.pega.id !== e.id) return; const dx = q.clientX - this.pega.x; if (!this.arrastou && Math.abs(dx) < 6) return; this.arrastou = true; this.setState({ arrasto: { id: e.id, dx, alvo: this.diaEm(q.clientX) } }); };
      v.soltar = (q) => { if (!this.pega) return; const alvo = this.arrastou ? this.diaEm(q.clientX) : 0; this.pega = null; this.setState({ arrasto: null }); if (alvo && alvo !== e.dia) this.mudaDia(e, alvo); };
      v.cancelar = () => { this.pega = null; this.arrastou = false; this.setState({ arrasto: null }); };
      return v; });
        const prazos = [...aEnviar.map((c) => ({ dia: c.diaPrazo, titulo: 'Orçamento de ' + c.quem })), { dia: 5, titulo: 'Quadro de esquadrias, Casa Jatobá' }];
    const semana = [1, 2, 3, 4, 5].map((n) => { const ee = evs.filter((e) => e.dia === n), pp = prazos.filter((p) => p.dia === n); return { n, fundo: s.arrasto && s.arrasto.alvo === n ? '#E9F2EF' : n === 3 ? '#F1F7F5' : '#fff', nome: DIAS[n] + (n === 3 ? ' (hoje)' : ''), bg: n === 3 ? '#F1F7F5' : '#fff', eventos: ee, prazos: pp, vazio: !ee.length && !pp.length }; });
    const todos = [...PROJ, ...s.criados];
    const passos = (p) => ETAPAS.map((nome, i) => ({ nome, cor: i < p.etapa ? '#0B5A4A' : i === p.etapa ? '#E08A3C' : '#CBD4D0', peso: i === p.etapa ? 700 : 400, nota: i < p.etapa ? 'Concluída' : i === p.etapa ? 'Em andamento' : 'A fazer' }));
    const projetos = todos.map((p) => ({ ...p, etapa: ETAPAS[p.etapa], passos: passos(p), abrir: () => this.ir('projeto', { proj: p.nome, aba: 'geral' }) }));
    const trabalhos = s.trab.map((w) => ({ ...w, agente: 'Agente de ' + nomeAg(w.ag).toLowerCase().replace('3d', '3D'), estado: { pronto: 'Esperando você', andando: 'Em andamento', aprovado: 'Aprovado', devolvido: 'Refazendo com seu comentário' }[w.e], cor: { pronto: ALERTA, andando: '#15201C', aprovado: OK, devolvido: '#15201C' }[w.e], andando: w.e === 'andando', abrivel: !!w.tela && w.e !== 'devolvido', acao: w.e === 'pronto' ? 'Conferir' : 'Abrir', abrir: () => this.ir(w.tela) }));
    const contas = s.contas.map((c) => ({ ...c, valorF: brl(c.valor), aberta: !c.paga, estado: c.paga ? (c.t === 'r' ? 'Recebida' : 'Paga') : c.atraso ? 'Em atraso' : 'Em aberto', cor: c.paga ? OK : c.atraso ? ALERTA : NEUTRO, acao: c.t === 'r' ? 'Registrar recebimento' : 'Marcar como paga', podeNota: c.t === 'r' && !!c.paga && !c.nf, temNota: !!c.nf, volta: !!c.agora && !!c.paga && !c.nf, desfazer: () => { this.muda('contas', c.id, { paga: false, agora: false }); this.diga('Baixa desfeita'); }, baixar: () => { this.muda('contas', c.id, { paga: true, agora: true }); this.diga(c.t === 'r' ? 'Recebimento registrado' : 'Conta marcada como paga'); }, nota: () => this.setState({ dlg: 'nota', nota: { ...c, valorF: brl(c.valor) } }) }));
    const p = projetos.find((x) => x.nome === s.proj) || projetos[0];
    const pt = tar.filter((x) => x.projeto === p.nome), pe = evs.filter((e) => e.projeto === p.nome && e.dia >= 3), pw = trabalhos.filter((w) => w.projeto === p.nome), pc = contas.filter((c) => c.projeto === p.nome);
    const pj = { ...p, carimbo: [['Cliente', p.cliente], ['Área', p.area], ['Local', p.local], ['Próximo marco', p.prazo]].map(([k, v]) => ({ k, v })), tarefas: pt, semTarefas: !pt.length, eventos: pe, semEventos: !pe.length, trabalhos: pw, semTrabalhos: !pw.length, contas: pc, semContas: !pc.length, comJulia: p.nome === 'Casa Jatobá', arquivos: [...s.arqNovos.filter((f) => f.p === p.nome), ...(p.novo ? [] : p.nome === 'Casa Jatobá' ? ARQ : ARQ.slice(1, 2))].map((f) => ({ ...f, abrir: () => this.setState({ dlg: 'arquivo', arq: f }) })) };
    pj.semArquivos = !pj.arquivos.length;
    const cots = s.cots.map((c) => ({ ...c, cor: c.urg && c.e === 2 ? ALERTA : NEUTRO, on: c.id === s.cot, bg: c.id === s.cot ? '#DCEBE6' : '#fff', abrir: () => this.irCot(c.id, true) }));
    const c0 = s.cots.find((c) => c.id === s.cot) || s.cots[0];
    const valores = c0.orc || [0, 0, 0, 0], total = valores.reduce((a, o) => a + (Number(o) || 0), 0);
    const cot = { ...c0, valor: brl(c0.valor || 0), dados: c0.dados.map(([k, v]) => ({ k, v })), e1: c0.e === 1, e2: c0.e === 2, e3: c0.e === 3, e4: c0.e === 4,
      aceitar: (e) => { e.preventDefault(); this.muda('cots', c0.id, { e: 2, quando: 'Enviar até ' + s.prazoCot, diaPrazo: s.prazoCot.startsWith('sexta') ? 5 : 9 }); this.diga('Prazo definido. Aviso marcado para um dia antes'); },
      enviar: () => { this.muda('cots', c0.id, { e: 3, valor: total, enviado: '13 jan', quando: 'Enviado hoje' }); this.diga('Orçamento marcado como enviado'); },
      fechar: () => { this.muda('cots', c0.id, { e: 4, quando: 'Aceito hoje' }); this.setState((z) => ({ criados: [...z.criados, { novo: true, nome: c0.quem, tipo: c0.oque.split(',')[0], area: c0.dados[0][1], etapa: 0, prazo: 'Sem prazo definido', cliente: c0.quem, local: 'A definir', parede: 'M20 20H180V110H20Z', fino: 'M20 20L180 110M180 20L20 110' }] })); this.diga('Projeto criado'); },
      lembrar: () => { this.novaTarefa('Retomar contato com ' + c0.quem, 4, 'Escritório'); this.diga('Tarefa criada para quinta'); } };
    const feito = ACH.filter((a) => s.dec[a.n]).length, revAprov = s.trab[s.trab.findIndex((w) => w.id === 1)].e === 'aprovado';
    const ncor = ACH.filter((a) => s.dec[a.n] === 'Vai para correção').length;
    const marc = s.trab.find((w) => w.id === 2).e;
    const alterna = (nome, ativo, ir) => ({ nome, on: ativo, ir, bg: ativo ? '#15403A' : '#fff', cor: ativo ? '#fff' : '#15201C' });
    const n = s.novo, abertas = tar.filter((x) => !x.feita).length;
    return {
      refMain: this.refMain, refCot: this.refCot,
      tecla: (e) => this.tecla(e), marcaFoco: (e) => { if (!this.state.dlg) this.foco = e.target; }, fundo: (e) => { if (e.target === e.currentTarget) this.setState({ dlg: '' }); },
      t: { [s.tela]: true }, d: { [s.dlg]: !!s.dlg }, aba: { [s.aba]: true }, titulo: nomes[pai],
      nav: Object.keys(nomes).map(item), navCel: [...['painel', 'agenda', 'projetos', 'estudio'].map(item), { nome: 'Mais', icone: IC.mais, ir: () => this.setState({ dlg: 'mais' }), corCel: maisAtivo ? OK : NEUTRO, conta: conta.cotacoes, temConta: !!conta.cotacoes }], navMais: ['tarefas', 'cotacoes', 'financeiro', 'instagram'].map(item),
      abrirNovo: () => this.setState({ dlg: 'novo', novo: { ...n, tipo: { agenda: 'compromisso', cotacoes: 'cotacao', financeiro: 'conta' }[s.tela] || 'tarefa', titulo: '', valor: '', projeto: s.tela === 'projeto' ? p.nome : 'Escritório' } }), novoCompromisso: () => this.setState({ dlg: 'novo', novo: { ...n, tipo: 'compromisso', titulo: '' } }), abrirAvisos: () => this.setState({ dlg: 'avisos' }), fechar: () => this.setState({ dlg: '' }),
      nAvisos: pend.length, temAvisos: pend.length > 0, rotuloAvisos: 'Avisos, ' + pend.length + ' novos', pendencias: pend, semPendencias: !pend.length, hoje: evs.filter((e) => e.dia === 3),
      irAgenda: () => this.ir('agenda'), irProjetos: () => this.ir('projetos'), irEstudio: () => this.ir('estudio'),
      indicadores: [
        { nome: 'Projetos ativos', valor: todos.length, nota: '1 em obra', ir: () => this.ir('projetos') },
        { nome: 'Orçamentos a enviar', valor: aEnviar.length, nota: novas.length + (novas.length === 1 ? ' pedido novo' : ' pedidos novos'), ir: () => this.ir('cotacoes') },
        { nome: 'A receber em janeiro', valor: brl(arec), nota: s.contas.some((c) => c.atraso && !c.paga) ? 'R$ 6.200 em atraso' : 'Nada em atraso', ir: () => this.ir('financeiro', { tipoConta: 'r' }) },
        { nome: 'Saldo previsto do mês', valor: brl(rec + arec - pag - apag), nota: s.contas.some((c) => c.atraso && !c.paga) ? 'Contando os R$ 6.200 em atraso' : 'Se tudo for pago em dia', ir: () => this.ir('financeiro') },
      ],
      projetos, semana, horas: [8, 9, 10, 11, 12, 13, 14, 15, 16, 17].map((h) => ({ t: h + ' h', top: (h - 8) * 60 + 2 + 'px' })), ev: evs.find((e) => e.id === s.ev) || {},
      tituloTarefas: abertas + (abertas === 1 ? ' tarefa aberta' : ' tarefas abertas'), modos: [alterna('Lista', s.modo === 'lista', () => this.setState({ modo: 'lista' })), alterna('Planner da semana', s.modo === 'planner', () => this.setState({ modo: 'planner' }))], verLista: s.modo === 'lista', verPlanner: s.modo === 'planner',
      textoTarefa: s.texto, mudaTexto: on('texto'), addTarefa: (e) => { e.preventDefault(); if (s.texto.trim()) { this.novaTarefa(s.texto.trim(), 3, 'Escritório'); this.setState({ texto: '' }); } },
      gruposTarefas: [['Hoje', (x) => x.dia === 3], ['Resto da semana', (x) => x.dia && x.dia !== 3], ['Sem dia', (x) => !x.dia]].map(([nome, f]) => ({ nome, itens: tar.filter(f) })).filter((g) => g.itens.length),
      planner: [1, 2, 3, 4, 5, 0].map((k) => { const itens = tar.filter((x) => x.dia === k); return { nome: DIAS[k], linha: k === 3 ? '#0B5A4A' : '#B9C4BF', itens, vazio: !itens.length }; }),
      gruposCot: [['Pedidos novos', 1], ['Orçamento a enviar', 2], ['Aguardando o cliente', 3], ['Aceitos', 4]].map(([nome, e]) => { const itens = cots.filter((c) => c.e === e); return { nome, itens, n: itens.length, vazio: !itens.length }; }), cot, prazoCot: s.prazoCot, mudaPrazo: on('prazoCot'),
      orc: ['Levantamento e briefing', 'Estudo preliminar', 'Anteprojeto', 'Projeto executivo'].map((nome, i) => ({ nome, valor: valores[i] || '', mudar: (e) => { const v = e.target.value.replace(/\D/g, ''); this.muda('cots', c0.id, { orc: valores.map((q, j) => (j === i ? v : q)) }); } })), totalOrc: brl(total), semTotal: !total, bgEnv: total ? '#0B5A4A' : '#D5DCD9', corEnv: total ? '#fff' : '#4A5650',
      novaTarefaProj: () => this.setState({ dlg: 'novo', novo: { ...n, tipo: 'tarefa', titulo: '', projeto: p.nome } }),
      pj, abas: [['geral', 'Visão geral'], ['arquivos', 'Arquivos'], ['agentes', 'Agentes'], ['financeiro', 'Financeiro']].map(([k, nome]) => ({ nome, on: s.aba === k, linha: s.aba === k ? '#0B5A4A' : 'transparent', cor: s.aba === k ? '#0B5A4A' : '#15201C', ir: () => this.setState({ aba: k }) })),
      enviarArquivo: () => { this.setState((z) => ({ arqNovos: [{ p: p.nome, ext: 'PDF', nome: 'Arquivo de exemplo', info: 'Você enviou agora', versao: 'Versão 1' }, ...z.arqNovos] })); this.diga('Arquivo de exemplo enviado'); },
      trabalhos, agentes: AG.map((a) => ({ ...a, pedir: () => this.setState({ dlg: 'pedir', pedido: { agente: a.id, projeto: 'Casa Jatobá', texto: '' } }) })), pedirDoProjeto: () => this.setState({ dlg: 'pedir', pedido: { agente: 'arq', projeto: p.nome, texto: '' } }),
      pd: { ...s.pedido, exemplo: AG.find((a) => a.id === s.pedido.agente).ex, mAgente: sub('pedido', 'agente'), mProjeto: sub('pedido', 'projeto'), mTexto: sub('pedido', 'texto') },
      enviarPedido: (e) => { e.preventDefault(); const q = s.pedido; if (!q.texto.trim()) return; this.setState((z) => ({ dlg: '', trab: [{ id: Date.now(), ag: q.agente, titulo: q.texto.trim(), projeto: q.projeto, e: 'andando', passo: 'Lendo os dados do projeto' }, ...z.trab] })); this.diga('Pedido enviado ao agente'); },
      jat: PROJ[0], resumoRev: revAprov ? 'Revisão concluída' : 'Rascunho do agente. Leu 9 pranchas da versão 6 e encontrou 4 pontos para você decidir.',
      achados: ACH.map((a) => ({ ...a, ty: a.y + 5, r: s.foco === a.n ? 17 : 13, fundo: s.dec[a.n] ? '#55615C' : '#A33D0B', bg: s.foco === a.n ? '#F1F7F5' : '#fff', aberto: !s.dec[a.n], decidido: !!s.dec[a.n], decisao: s.dec[a.n], focar: () => this.setState({ foco: a.n }), aceitar: () => this.setState((z) => ({ foco: a.n, dec: { ...z.dec, [a.n]: 'Vai para correção' } })), ignorar: () => this.setState((z) => ({ foco: a.n, dec: { ...z.dec, [a.n]: 'Não procede' } })), desfazer: () => { this.muda('trab', 1, { e: 'pronto' }); this.setState((z) => ({ dec: { ...z.dec, [a.n]: '' } })); } })),
      revAberta: s.trab.find((w) => w.id === 1).e === 'pronto', abrirDevolver: () => this.setState({ dlg: 'devolver', comentario: '' }), devolverRev: (e) => { e.preventDefault(); if (!s.comentario.trim()) return; this.muda('trab', 1, { e: 'devolvido' }); this.setState({ dec: {} }); this.ir('estudio'); this.diga('Devolvido ao agente'); }, topo: () => { if (this.main) this.main.scrollTop = 0; }, revBloq: feito < 4 || revAprov, revBg: feito < 4 || revAprov ? '#D5DCD9' : '#0B5A4A', revCor: feito < 4 || revAprov ? '#4A5650' : '#fff', revNota: revAprov ? 'Concluída' : feito < 4 ? 'Faltam ' + (4 - feito) : ncor ? (ncor === 1 ? 'A correção vira tarefa' : 'As ' + ncor + ' correções viram tarefas') : 'Nenhuma correção marcada',
      aprovarRev: () => { this.muda('trab', 1, { e: 'aprovado' }); ACH.filter((a) => s.dec[a.n] === 'Vai para correção' && !s.tarefas.some((x) => x.titulo === 'Corrigir: ' + a.titulo.toLowerCase())).forEach((a) => this.novaTarefa('Corrigir: ' + a.titulo.toLowerCase(), 4, 'Casa Jatobá')); this.diga('Revisão concluída. ' + (ncor ? (ncor === 1 ? '1 correção foi' : ncor + ' correções foram') + ' para as tarefas' : 'Nenhuma correção')); },
      marcAberta: marc === 'pronto', estadoMarc: { pronto: 'Rascunho do agente de marcenaria, esperando sua conferência.', aprovado: 'Lista de peças aprovada por você.', devolvido: 'O agente está refazendo.' }[marc], comentario: s.comentario, mudaComentario: on('comentario'),
      aprovarMarc: () => { this.muda('trab', 2, { e: 'aprovado' }); this.diga('Lista de peças aprovada'); }, devolverMarc: () => { if (!s.comentario.trim()) { this.diga('Escreva o que o agente deve mudar'); return; } this.muda('trab', 2, { e: 'devolvido' }); this.ir('estudio'); this.diga('Devolvido ao agente'); },
      resumoFin: [['Recebido', rec], ['A receber', arec], ['Pago', pag], ['A pagar', apag], ['Saldo previsto', rec + arec - pag - apag]].map(([nome, v]) => ({ nome, valor: brl(v) })), tiposConta: [alterna('A receber', s.tipoConta === 'r', () => this.setState({ tipoConta: 'r' })), alterna('A pagar', s.tipoConta === 'p', () => this.setState({ tipoConta: 'p' }))], contas: contas.filter((c) => c.t === s.tipoConta),
      ar: { ...(s.arq || {}), ve: !!s.arq && s.arq.ext === 'PDF', naoVe: !!s.arq && s.arq.ext !== 'PDF' }, baixar: () => { this.setState({ dlg: '' }); this.diga('Download iniciado (simulação)'); },
      nt: s.nota || {}, emitir: () => { this.muda('contas', s.nota.id, { nf: true }); this.setState({ dlg: '' }); this.diga('Nota fiscal emitida (simulação)'); },
      barras: [['14 a 20 dez', 2710], ['21 a 27 dez', 2980], ['28 dez a 3 jan', 3140], ['4 a 10 jan', 3650]].map(([sem, v]) => ({ s: sem, v: brl(v).slice(3), h: Math.round(v / 3650 * 180) + 'px', dica: sem + ': ' + brl(v).slice(3) + ' visualizações' })),
      statsIg: [['Seguidores', '3.216', '84 a mais'], ['Visualizações', '12.480', 'no período'], ['Interações', '946', 'curtidas, comentários e salvos'], ['Visitas ao perfil', '612', 'no período']].map(([k, v, x]) => ({ k, v, n: x })),
      posts: [['Antes e depois da cozinha', 'Vídeo, 6 jan', '2.120'], ['Detalhe do brise da Casa Jatobá', 'Carrossel, 18 dez', '1.060'], ['Dia de obra no Café Miúdo', 'Foto, 29 dez', '740']].map(([t, f, v]) => ({ t, f, v })),
      roteiros: ROT.map((r, i) => ({ t: r.t, f: r.f, on: s.rot === i, rotulo: s.rot === i ? 'Fechar' : 'Ver', cenas: r.cenas.map(([q, t]) => ({ s: q, t })), abrir: () => this.setState({ rot: s.rot === i ? -1 : i }), livre: !s.usados[i], usado: !!s.usados[i], usar: () => { this.novaTarefa('Gravar: ' + r.t, 5, 'Escritório'); this.setState((z) => ({ usados: { ...z.usados, [i]: true } })); this.diga('Tarefa criada para sexta'); } })),
      nv: { ...n, rotulo: { tarefa: 'O que precisa ser feito', compromisso: 'Com quem ou sobre o quê', cotacao: 'Nome de quem pediu', conta: 'De quem ou para quem' }[n.tipo], temDia: n.tipo === 'tarefa' || n.tipo === 'compromisso', temConta: n.tipo === 'conta', temProjeto: n.tipo !== 'cotacao', mCat: sub('novo', 'cat'), mLocal: sub('novo', 'local'), mProjeto: sub('novo', 'projeto'), mRp: sub('novo', 'rp'), mValor: sub('novo', 'valor'), mVenc: sub('novo', 'venc'), temHora: n.tipo === 'compromisso', mTipo: sub('novo', 'tipo'), mTitulo: sub('novo', 'titulo'), mDia: sub('novo', 'dia'), mHora: sub('novo', 'hora') },
      salvarNovo: (e) => { e.preventDefault(); const t = n.titulo.trim(); if (!t) return; const id = Date.now();
        if (n.tipo === 'tarefa') { this.novaTarefa(t, Number(n.dia), n.projeto); if (s.tela === 'projeto') this.setState({ dlg: '' }); else this.ir('tarefas', { modo: 'lista' }); }
        else if (n.tipo === 'conta') { const valor = Number(String(n.valor).replace(/\D/g, '')); if (!valor) return; this.setState((z) => ({ contas: [...z.contas, { id, t: n.rp, quem: t, oque: n.projeto === 'Escritório' ? 'Escritório' : n.projeto, projeto: n.projeto, venc: n.venc, valor }] })); this.ir('financeiro', { tipoConta: n.rp }); }
        else if (n.tipo === 'compromisso') { this.setState((z) => ({ eventos: [...z.eventos, { id, dia: Number(n.dia), h: Number(n.hora), dur: 1, titulo: t, tipo: n.cat, local: n.local || 'A definir', projeto: n.projeto === 'Escritório' ? undefined : n.projeto }] })); this.ir('agenda'); }
        else { this.setState((z) => ({ cots: [{ id, e: 1, quem: t, oque: 'Pedido registrado à mão', quando: 'Chegou agora', chegou: 'agora,', canal: 'registrado por você', msg: 'Complete os dados do pedido quando falar com a pessoa.', dados: [['Área', 'A definir'], ['Início desejado', 'A definir']] }, ...z.cots] })); this.irCot(id); }
        this.diga('Salvo'); },
      temToast: !!s.toast, toast: s.toast,
    };
  }
  diaEm(x) { const c = this.pega && [...this.pega.grade.querySelectorAll('[data-dia]')].find((el) => { const b = el.getBoundingClientRect(); return x >= b.left && x < b.right; }); return c ? Number(c.getAttribute('data-dia')) : 0; }
  mudaDia(e, dia) { this.muda('eventos', e.id, { dia }); this.diga(e.titulo + ' agora é ' + DIAS[dia].toLowerCase()); }
  novaTarefa(titulo, dia, projeto) { this.setState((z) => ({ tarefas: [...z.tarefas, { id: Date.now() + Math.random(), titulo, dia, projeto }] })); }
}
