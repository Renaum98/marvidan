{
  // ===== Dados que a barbearia edita =====

  // Serviços (valores de exemplo)
  const servicos = [
    { nome: 'Corte', preco: 45, tempo: '40 min', desc: 'Tesoura ou máquina, com lavagem e finalização.' },
    { nome: 'Barba', preco: 35, tempo: '30 min', desc: 'Toalha quente, navalha e hidratação.' },
    { nome: 'Corte e barba', preco: 70, tempo: '1h10', desc: 'O atendimento completo, com valor especial.' },
    { nome: 'Acabamento', preco: 15, tempo: '15 min', desc: 'Contorno e nuca entre um corte e outro.' },
    { nome: 'Corte infantil', preco: 45, tempo: '30 min', desc: 'Para crianças de até 12 anos.' }
  ];

  // Funcionamento, de segunda a domingo. abre/fecha em horas (8.5 = 8h30); null = fechado
  const horarios = [
    { dia: 'Segunda-feira', abre: null, fecha: null },
    { dia: 'Terça-feira',   abre: 9, fecha: 19 },
    { dia: 'Quarta-feira',  abre: 9, fecha: 19 },
    { dia: 'Quinta-feira',  abre: 9, fecha: 20 },
    { dia: 'Sexta-feira',   abre: 9, fecha: 20 },
    { dia: 'Sábado',        abre: 8, fecha: 17 },
    { dia: 'Domingo',       abre: null, fecha: null }
  ];

  const INTERVALO = 30;     // minutos entre um horário e outro
  const DIAS_A_FRENTE = 60; // até quantos dias à frente se pode agendar

  // ===== Utilidades =====
  const $ = id => document.getElementById(id);
  const pad = n => String(n).padStart(2, '0');
  const real = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const hora = min => `${Math.floor(min / 60)}h${min % 60 ? pad(min % 60) : ''}`;
  const chave = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const semana = d => (d.getDay() + 6) % 7; // 0 = segunda
  const meiaNoite = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const extenso = d => d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

  // ===== Serviços e horários =====
  $('lista-servicos').innerHTML = servicos.map(s => `
    <li>
      <div class="topo-item">
        <h3>${s.nome}</h3>
        <span class="pontos" aria-hidden="true"></span>
        <span class="preco">${real(s.preco)}</span>
      </div>
      <p>${s.desc} <span class="tempo">${s.tempo}</span></p>
    </li>`).join('');

  $('servico').innerHTML = servicos.map(s => `<option>${s.nome}</option>`).join('');

  const hojeData = meiaNoite(new Date());
  const hojeSem = semana(hojeData);
  $('lista-horarios').innerHTML = horarios.map((h, i) => `
    <li class="${i === hojeSem ? 'hoje' : ''}"${i === hojeSem ? ' aria-current="date"' : ''}>
      <span>${h.dia}</span>
      <span class="${h.abre === null ? 'fechado' : ''}">${h.abre === null ? 'Fechado' : `${hora(h.abre * 60)} às ${hora(h.fecha * 60)}`}</span>
    </li>`).join('');

  // ===== Reservas =====
  // Reservas feitas neste navegador (demonstração, sem servidor)
  let reservas = [];
  try { reservas = JSON.parse(localStorage.getItem('marvidan-reservas')) || []; } catch (e) {}
  // Cada reserva guarda: slot ("2026-12-15 17h30"), celular (só dígitos), nome e serviço.
  // Versões antigas guardavam só o texto do horário: converte para o formato novo.
  reservas = reservas.map(r => typeof r === 'string' ? { slot: r, tel: '', nome: '', servico: '' } : r);
  const salvar = () => { try { localStorage.setItem('marvidan-reservas', JSON.stringify(reservas)); } catch (e) {} };
  const ocupado = id => reservas.some(r => r.slot === id);

  // Celular: só os dígitos, sem o +55 do país
  const soDigitos = v => v.replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '');
  // Máscara (11) 99999-0000 enquanto digita
  const mascara = v => {
    const d = v.replace(/\D/g, '').slice(0, 11);
    if (d.length <= 2) return d.length ? `(${d}` : '';
    if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
    if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
    return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  };
  // Texto vindo do que a pessoa digitou: sempre escapado antes de ir para o HTML
  const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // "2026-12-15 17h30" -> Date
  const dataDoSlot = slot => {
    const [d, h] = slot.split(' ');
    const [a, m, dia] = d.split('-').map(Number);
    const [hh, mm] = h.split('h').map(x => Number(x) || 0);
    return new Date(a, m - 1, dia, hh, mm);
  };
  const textoDoSlot = slot => `${extenso(dataDoSlot(slot))}, às ${slot.split(' ')[1]}`;

  // Horários ocupados de exemplo: sorteio fixo por data e hora
  const ocupadoExemplo = txt => {
    let h = 7;
    for (const c of txt) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return h % 10 < 3;
  };

  // Lista os horários de um dia: [{ min, livre }]
  const horariosDoDia = d => {
    const h = horarios[semana(d)];
    if (h.abre === null) return [];
    const agora = new Date();
    const ehHoje = chave(d) === chave(agora);
    const limite = agora.getHours() * 60 + agora.getMinutes() + 30;
    const lista = [];
    for (let m = h.abre * 60; m + INTERVALO <= h.fecha * 60; m += INTERVALO) {
      const id = `${chave(d)} ${hora(m)}`;
      const passou = ehHoje && m < limite;
      const livre = !passou && !ocupadoExemplo(id) && !ocupado(id);
      lista.push({ min: m, livre, passou });
    }
    return lista.filter(s => !s.passou);
  };

  // ===== Calendário =====
  const fim = new Date(hojeData); fim.setDate(fim.getDate() + DIAS_A_FRENTE);
  let mes = new Date(hojeData.getFullYear(), hojeData.getMonth(), 1);
  let selecionado = null;

  // Painel com os horários do dia escolhido
  const painelHorarios = () => {
    const lista = horariosDoDia(selecionado);
    const botoes = lista.length
      ? lista.map(s => `<button type="button" class="slot" data-min="${s.min}"${s.livre ? '' : ` disabled aria-label="${hora(s.min)}, ocupado"`}>${hora(s.min)}</button>`).join('')
      : '<p class="vazio">Não há horários disponíveis neste dia.</p>';
    return `<div id="slots-area" class="slots-area" aria-live="polite">
      <h3>${extenso(selecionado)}</h3>
      <div class="slots">${botoes}</div>
    </div>`;
  };

  // Desenha o mês; os horários entram logo abaixo da semana do dia escolhido
  const desenharCalendario = () => {
    $('mes-nome').textContent = mes.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
    $('mes-ant').disabled = mes <= new Date(hojeData.getFullYear(), hojeData.getMonth(), 1);
    $('mes-prox').disabled = new Date(mes.getFullYear(), mes.getMonth() + 1, 1) > fim;

    const vazios = semana(mes);
    const total = new Date(mes.getFullYear(), mes.getMonth() + 1, 0).getDate();
    const noMes = selecionado && selecionado.getMonth() === mes.getMonth() && selecionado.getFullYear() === mes.getFullYear();
    const fimDaSemana = noMes ? Math.min(Math.floor((vazios + selecionado.getDate() - 1) / 7) * 7 + 6, vazios + total - 1) : -1;

    const celulas = Array(vazios).fill('<span></span>');
    for (let n = 1; n <= total; n++) {
      const d = new Date(mes.getFullYear(), mes.getMonth(), n);
      const fora = d < hojeData || d > fim;
      const fechado = horarios[semana(d)].abre === null;
      const lotado = !fora && !fechado && !horariosDoDia(d).some(s => s.livre);
      const sel = noMes && n === selecionado.getDate();
      const cls = ['dia', chave(d) === chave(hojeData) ? 'hoje' : '', lotado ? 'lotado' : '', sel ? 'sel' : ''].join(' ').trim();
      const rotulo = extenso(d) + (fechado ? ', fechado' : lotado ? ', sem horários livres' : '');
      celulas.push(`<button type="button" class="${cls}" data-dia="${n}" aria-label="${rotulo}"${fora || fechado || lotado ? ' disabled' : ''}${sel ? ' aria-expanded="true" aria-controls="slots-area"' : ''}>${n}</button>`);
    }
    if (fimDaSemana >= 0) celulas.splice(fimDaSemana + 1, 0, painelHorarios());
    $('cal-dias').innerHTML = celulas.join('');
  };

  const escolherDia = d => { selecionado = d; desenharCalendario(); };

  $('cal-dias').addEventListener('click', e => {
    const slot = e.target.closest('.slot');
    if (slot) { if (!slot.disabled) abrirJanela(Number(slot.dataset.min)); return; }
    const b = e.target.closest('.dia');
    if (!b || b.disabled) return;
    const d = new Date(mes.getFullYear(), mes.getMonth(), Number(b.dataset.dia));
    // clicar de novo no mesmo dia fecha os horários
    escolherDia(selecionado && chave(selecionado) === chave(d) ? null : d);
    const area = $('slots-area');
    if (area) area.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });
  $('mes-ant').addEventListener('click', () => { mes = new Date(mes.getFullYear(), mes.getMonth() - 1, 1); desenharCalendario(); });
  $('mes-prox').addEventListener('click', () => { mes = new Date(mes.getFullYear(), mes.getMonth() + 1, 1); desenharCalendario(); });

  // ===== Janela de agendamento =====
  const janela = $('janela');
  let horarioEscolhido = null;
  let remarcando = null; // reserva que está sendo trocada de horário

  const abrirJanela = min => {
    horarioEscolhido = min;
    const novo = `${extenso(selecionado)}, às ${hora(min)}`;
    if (remarcando) {
      $('janela-titulo').textContent = 'Confirmar novo horário';
      $('janela-quando').textContent = `De ${textoDoSlot(remarcando.slot)} para ${novo}`;
      $('nome').value = remarcando.nome || $('nome').value;
      if (remarcando.tel) $('tel').value = mascara(remarcando.tel);
      if (remarcando.servico) $('servico').value = remarcando.servico;
    } else {
      $('janela-titulo').textContent = 'Confirmar horário';
      $('janela-quando').textContent = novo;
    }
    $('campos').hidden = false;
    $('confirmar').hidden = false;
    $('cancelar').textContent = 'Cancelar';
    $('msg').textContent = '';
    $('msg').className = 'msg';
    if (janela.showModal) janela.showModal(); else janela.setAttribute('open', '');
    $('nome').focus();
  };
  const fecharJanela = () => { if (janela.close) janela.close(); else janela.removeAttribute('open'); };

  $('cancelar').addEventListener('click', fecharJanela);
  janela.addEventListener('click', e => { if (e.target === janela) fecharJanela(); });

  $('form-agenda').addEventListener('submit', e => {
    e.preventDefault();
    const msg = $('msg');
    const nome = $('nome').value.trim();
    const digitos = soDigitos($('tel').value);
    if (!nome || digitos.length < 10) {
      msg.className = 'msg erro';
      msg.textContent = !nome ? 'Informe seu nome.' : 'Informe um telefone com DDD.';
      (!nome ? $('nome') : $('tel')).focus();
      return;
    }
    const nova = { slot: `${chave(selecionado)} ${hora(horarioEscolhido)}`, tel: digitos, nome, servico: $('servico').value };
    const eraRemarcacao = !!remarcando;
    if (remarcando) reservas = reservas.filter(r => r !== remarcando); // libera o horário antigo
    reservas.push(nova);
    salvar();
    pararRemarcar();
    $('janela-titulo').textContent = eraRemarcacao ? 'Horário remarcado' : 'Horário reservado';
    msg.className = 'msg';
    msg.textContent = eraRemarcacao
      ? `${nome}, seu horário foi remarcado para ${extenso(selecionado)}, às ${hora(horarioEscolhido)}.`
      : `${nome}, seu horário de ${nova.servico.toLowerCase()} ficou para ${extenso(selecionado)}, às ${hora(horarioEscolhido)}. Para cancelar ou remarcar, use o número de celular.`;
    $('campos').hidden = true;
    $('confirmar').hidden = true;
    $('cancelar').textContent = 'Fechar';
    desenharCalendario();
  });

  // ===== Meu horário: cancelar ou remarcar pelo celular =====
  const janelaMeu = $('janela-meu');
  let telBuscado = '';
  let confirmandoCancelar = null;

  const abrirDialogo = d => { if (d.showModal) d.showModal(); else d.setAttribute('open', ''); };
  const fecharDialogo = d => { if (d.close) d.close(); else d.removeAttribute('open'); };

  // Reservas futuras daquele celular
  const reservasDoTel = tel => reservas
    .filter(r => r.tel && r.tel === tel && dataDoSlot(r.slot) > new Date())
    .sort((a, b) => dataDoSlot(a.slot) - dataDoSlot(b.slot));

  const desenharMeus = () => {
    const lista = reservasDoTel(telBuscado);
    const msg = $('meu-msg');
    msg.className = 'msg';
    if (!telBuscado) { $('meus-horarios').innerHTML = ''; return; }
    if (!lista.length) {
      $('meus-horarios').innerHTML = '';
      msg.className = 'msg erro';
      msg.textContent = 'Nenhum horário futuro encontrado para este número.';
      return;
    }
    $('meus-horarios').innerHTML = lista.map((r, i) => `
      <li>
        <div class="item-info">
          <strong>${esc(textoDoSlot(r.slot))}</strong>
          <span>${esc(r.servico || 'Serviço não informado')}</span>
        </div>
        <div class="item-acoes">${confirmandoCancelar === r
          ? `<span class="pergunta">Cancelar este horário?</span>
             <button type="button" class="btn btn-perigo btn-peq" data-acao="sim" data-i="${i}">Sim, cancelar</button>
             <button type="button" class="btn btn-lin btn-peq" data-acao="nao">Não</button>`
          : `<button type="button" class="btn btn-lin btn-peq" data-acao="remarcar" data-i="${i}">Remarcar</button>
             <button type="button" class="btn btn-lin btn-perigo btn-peq" data-acao="cancelar" data-i="${i}">Cancelar</button>`}
        </div>
      </li>`).join('');
  };

  $('abrir-meu').addEventListener('click', () => {
    telBuscado = '';
    confirmandoCancelar = null;
    $('meu-tel').value = '';
    $('meu-msg').textContent = '';
    $('meus-horarios').innerHTML = '';
    abrirDialogo(janelaMeu);
    $('meu-tel').focus();
  });
  $('meu-fechar').addEventListener('click', () => fecharDialogo(janelaMeu));
  janelaMeu.addEventListener('click', e => { if (e.target === janelaMeu) fecharDialogo(janelaMeu); });

  $('form-meu').addEventListener('submit', e => {
    e.preventDefault();
    const tel = soDigitos($('meu-tel').value);
    confirmandoCancelar = null;
    if (tel.length < 10) {
      telBuscado = '';
      desenharMeus();
      $('meu-msg').className = 'msg erro';
      $('meu-msg').textContent = 'Informe o celular com DDD.';
      $('meu-tel').focus();
      return;
    }
    telBuscado = tel;
    $('meu-msg').textContent = '';
    desenharMeus();
  });

  $('meus-horarios').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    const r = reservasDoTel(telBuscado)[Number(b.dataset.i)];
    const acao = b.dataset.acao;
    if (acao === 'cancelar') { confirmandoCancelar = r; desenharMeus(); }
    if (acao === 'nao') { confirmandoCancelar = null; desenharMeus(); }
    if (acao === 'sim' && r) {
      reservas = reservas.filter(x => x !== r); // o horário volta a ficar livre
      salvar();
      confirmandoCancelar = null;
      if (remarcando === r) pararRemarcar();
      desenharCalendario();
      desenharMeus();
      $('meu-msg').className = 'msg';
      $('meu-msg').textContent = 'Horário cancelado. Ele já está livre na agenda.';
    }
    if (acao === 'remarcar' && r) {
      remarcando = r;
      $('aviso-remarcar-txt').textContent = `Remarcando ${textoDoSlot(r.slot)}. Escolha o novo dia e horário.`;
      $('aviso-remarcar').hidden = false;
      fecharDialogo(janelaMeu);
      $('agendar').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
  });

  function pararRemarcar() {
    remarcando = null;
    $('aviso-remarcar').hidden = true;
  }
  $('desistir').addEventListener('click', pararRemarcar);

  // Máscara de celular nos dois campos (não atrapalha ao apagar)
  ['tel', 'meu-tel'].forEach(id => $(id).addEventListener('input', e => {
    if (e.inputType && e.inputType.startsWith('delete')) return;
    e.target.value = mascara(e.target.value);
  }));

  // Começa já com o primeiro dia que tem horário livre
  {
    const d = new Date(hojeData);
    while (d <= fim && !horariosDoDia(d).some(s => s.livre)) d.setDate(d.getDate() + 1);
    if (d <= fim) { mes = new Date(d.getFullYear(), d.getMonth(), 1); escolherDia(new Date(d)); }
    else desenharCalendario();
  }

  // ===== Portfólio: carrossel =====
  // Coloque as fotos na pasta portfolio/ com estes nomes (ou edite a lista).
  // A legenda é opcional; deixe '' para não mostrar.
  const portfolio = [
    { foto: 'portfolio/1.jpg', legenda: '' },
    { foto: 'portfolio/2.jpg', legenda: '' },
    { foto: 'portfolio/3.jpg', legenda: '' },
    { foto: 'portfolio/4.jpg', legenda: '' },
    { foto: 'portfolio/5.jpg', legenda: '' },
    { foto: 'portfolio/6.jpg', legenda: '' },
    { foto: 'portfolio/7.jpg', legenda: '' },
    { foto: 'portfolio/8.jpg', legenda: '' }
  ];
  const VELOCIDADE = 40; // pixels por segundo da rolagem contínua

  const trilho = $('port-trilho');
  // As fotos aparecem duas vezes seguidas para a rolagem nunca ter fim
  const itemHtml = (p, i, copia) => `
    <figure class="port-item"${copia ? ' aria-hidden="true"' : ` aria-roledescription="slide" aria-label="${i + 1} de ${portfolio.length}"`}>
      <div class="port-foto"><span class="port-vazio">Foto em breve</span></div>
      <figcaption>${p.legenda}</figcaption>
    </figure>`;
  trilho.innerHTML = portfolio.map((p, i) => itemHtml(p, i, false)).join('') +
                     portfolio.map((p, i) => itemHtml(p, i, true)).join('');

  // Só mostra a foto se o arquivo existir (evita imagem quebrada)
  portfolio.forEach((p, i) => {
    const img = new Image();
    img.onload = () => [i, i + portfolio.length].forEach((k, n) => {
      const el = n ? img.cloneNode() : img;
      el.alt = n ? '' : (p.legenda || `Trabalho ${i + 1} do portfólio da Marvidan`);
      trilho.children[k].querySelector('.port-foto').prepend(el);
    });
    img.src = p.foto;
  });

  // Largura de uma volta completa (do 1º item até a 1ª cópia)
  const volta = () => trilho.children[portfolio.length].offsetLeft - trilho.children[0].offsetLeft;
  const passo = () => trilho.children[1].offsetLeft - trilho.children[0].offsetLeft;

  const semMovimento = matchMedia('(prefers-reduced-motion: reduce)');
  let pos = 0;          // posição com fração de pixel, para a rolagem lenta ficar suave
  let pausado = false;  // mouse em cima, foco ou toque
  let manual = false;   // seta clicada, rolagem suave em andamento
  let retomar = null;
  let anterior = 0;

  const rodar = agora => {
    const dt = anterior ? Math.min(agora - anterior, 64) / 1000 : 0;
    anterior = agora;
    if (!pausado && !manual && !semMovimento.matches) {
      pos += VELOCIDADE * dt;
      const v = volta();
      if (pos >= v) pos -= v;
      trilho.scrollLeft = pos;
    } else {
      pos = trilho.scrollLeft;
    }
    requestAnimationFrame(rodar);
  };
  requestAnimationFrame(rodar);

  // Ao arrastar à mão até a cópia, volta discretamente para o mesmo ponto da primeira volta
  trilho.addEventListener('scroll', () => {
    if (manual) return;
    const v = volta();
    if (trilho.scrollLeft >= v) trilho.scrollLeft -= v;
  }, { passive: true });

  const pausar = () => { pausado = true; clearTimeout(retomar); };
  const soltar = (espera = 0) => { clearTimeout(retomar); retomar = setTimeout(() => { pausado = false; }, espera); };

  const secao = $('portfolio');
  secao.addEventListener('mouseenter', pausar);
  secao.addEventListener('mouseleave', () => soltar());
  secao.addEventListener('focusin', pausar);
  secao.addEventListener('focusout', () => soltar());
  trilho.addEventListener('pointerdown', pausar);
  trilho.addEventListener('pointerup', () => soltar(3000));
  trilho.addEventListener('touchstart', pausar, { passive: true });
  trilho.addEventListener('touchend', () => soltar(3000), { passive: true });

  // Setas e teclado: anda uma foto, com movimento suave
  const avancar = dir => {
    const v = volta();
    let x = trilho.scrollLeft;
    if (dir < 0 && x < passo()) x += v;
    if (dir > 0 && x >= v) x -= v;
    manual = true;
    trilho.scrollLeft = x;
    trilho.scrollTo({ left: x + dir * passo(), behavior: semMovimento.matches ? 'auto' : 'smooth' });
    clearTimeout(avancar.t);
    avancar.t = setTimeout(() => { manual = false; }, 700);
  };
  $('port-ant').addEventListener('click', () => avancar(-1));
  $('port-prox').addEventListener('click', () => avancar(1));
  trilho.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') { e.preventDefault(); avancar(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); avancar(-1); }
  });

  // ===== Abertura: esconde o aviso quando a foto existir =====
  const foto = new Image();
  foto.onload = () => $('foto-aviso').remove();
  foto.src = 'fachada.jpg';

  // ===== Topo: tamanho original só no topo da página; compacto ao rolar =====
  const topo = document.querySelector('.topo');
  // Reserva no corpo o espaço do topo no tamanho original (assim o conteúdo não "pula" quando ele encolhe)
  const medirTopo = () => {
    if (!topo.classList.contains('compacto')) {
      document.documentElement.style.setProperty('--topo-h', `${topo.offsetHeight}px`);
    }
  };
  const ajustarTopo = () => topo.classList.toggle('compacto', scrollY > 24);
  addEventListener('scroll', ajustarTopo, { passive: true });
  addEventListener('resize', medirTopo);
  ajustarTopo();
  medirTopo();
  document.fonts?.ready.then(medirTopo);

  // ===== Menu no celular =====
  const btn = $('menu-btn');
  const menu = $('menu');
  const fecharMenu = () => { menu.classList.remove('aberto'); btn.setAttribute('aria-expanded', 'false'); };
  btn.addEventListener('click', () => {
    const aberto = menu.classList.toggle('aberto');
    btn.setAttribute('aria-expanded', String(aberto));
  });
  menu.addEventListener('click', e => { if (e.target.tagName === 'A') fecharMenu(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') fecharMenu(); });

  $('ano').textContent = new Date().getFullYear();

  // ===== Surgir ao rolar (entrada e saída) =====
  // Grupos de elementos que surgem; os itens de uma lista entram um pouco depois do outro
  const grupos = [
    ['.hero-txt'],
    ['#portfolio .cabeca', '.port-palco'],
    ['#servicos .cabeca'],
    ['.cardapio li', true],
    ['.servicos > .nota'],
    ['.horarios', '.agenda'],
    ['.rodape-grade > *', true],
    ['.mapa'],
    ['.direitos']
  ];
  if ('IntersectionObserver' in window) {
    const alvos = [];
    grupos.forEach(g => {
      const escalonar = g[g.length - 1] === true;
      g.filter(x => typeof x === 'string').forEach(sel => {
        document.querySelectorAll(sel).forEach((el, i) => {
          el.classList.add('surge');
          if (escalonar) el.style.setProperty('--atraso', `${(i % 6) * 0.08}s`);
          alvos.push(el);
        });
      });
    });
    const obsSurge = new IntersectionObserver(entradas => {
      entradas.forEach(e => {
        // ao sair por cima, some subindo; ao sair por baixo, some descendo
        e.target.classList.toggle('acima', !e.isIntersecting && e.boundingClientRect.top < 0);
        e.target.classList.toggle('visivel', e.isIntersecting);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    alvos.forEach(el => obsSurge.observe(el));
    document.documentElement.classList.add('js-surge');
  }

}
