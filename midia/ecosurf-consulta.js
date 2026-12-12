(() => {
  'use strict';

  const acoes = window.ecosurfAcoes || [];
  const el = id => document.getElementById(id);
  const ano = el('eg-ano');
  const busca = el('eg-busca');
  const ficha = el('eg-ficha');
  const numero = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 6 });
  const ausente = 'Não informado na fonte';
  const titulo = acao => acao.evento || acao.local || `Ação ${acao.id}`;
  const normalizar = text => String(text).normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
  const exibir = (valor, unidade = '') => valor == null ? ausente :
    typeof valor === 'number' ? numero.format(valor) + unidade : String(valor);
  const node = (tag, text, className) => {
    const item = document.createElement(tag);
    if (text != null) item.textContent = text;
    if (className) item.className = className;
    return item;
  };

  function tabela(linhas, cabecalhos) {
    const wrapper = node('div', null, 'tw');
    const table = node('table');
    const header = table.createTHead().insertRow();
    for (const label of cabecalhos) {
      const col = node('th', label);
      col.scope = 'col';
      header.append(col);
    }
    const body = table.createTBody();
    for (const [nome, valor] of linhas) {
      const row = body.insertRow();
      const label = node('th', nome);
      label.scope = 'row';
      row.append(label, node('td', valor));
    }
    wrapper.append(table);
    return wrapper;
  }

  function abrirFicha(acao) {
    el('eg-titulo').textContent = titulo(acao);
    const data = acao.dataRevisao ? `${acao.data} (data a conferir)` : acao.data;
    const campos = [
      ['Registro', acao.id], ['Data', data], ['Nome ou instituição informada', acao.nome],
      ['Coordenação', acao.coordenador], ['Parceiros', acao.parceiros], ['Apoiadores', acao.apoio],
      ['Voluntários', acao.voluntarios], ['Crianças e adolescentes', acao.jovens],
      ['Adultos', acao.adultos], ['Distância percorrida', acao.distancia, ' km'],
      ['Área estudada', null], ['Peso dos resíduos', acao.peso, ' kg'], ['Local', acao.local],
      ['Cidade', acao.cidade], ['UF', acao.uf], ['Bairro', acao.bairro],
      ['Trecho', acao.trecho], ['Referência de localização', acao.referencia],
      ['Descrição do local', acao.descricao]
    ];
    const conteudo = el('eg-conteudo');
    conteudo.replaceChildren(tabela(campos.map(([nome, valor, unidade]) => [nome, exibir(valor, unidade)]), ['Campo', 'Registro']));
    if ([acao.voluntarios, acao.jovens, acao.adultos].every(n => typeof n === 'number') &&
        acao.jovens + acao.adultos !== acao.voluntarios) {
      conteudo.append(node('p', 'O total de voluntários e a soma das faixas etárias divergem na planilha.'));
    }
    conteudo.append(node('h5', 'Resíduos registrados'));
    conteudo.append(node('p', `Total informado na planilha: ${exibir(acao.total)}.`));
    const residuos = Object.entries(acao.itens);
    if (residuos.some(([, valor]) => typeof valor === 'number') &&
        residuos.reduce((total, [, valor]) => total + (typeof valor === 'number' ? valor : 0), 0) !== acao.total) {
      conteudo.append(node('p', 'O total informado difere da soma das quantidades numéricas detalhadas.'));
    }
    conteudo.append(residuos.length ? tabela(residuos.map(([nome, valor]) => [nome, exibir(valor)]), ['Resíduo', 'Quantidade ou anotação']) :
      node('p', 'A fonte não apresenta quantidade por tipo de resíduo para esta ação.'));
    if (acao.observacoes.length) {
      conteudo.append(tabela(acao.observacoes.map(([nome, valor]) => [nome, exibir(valor)]), ['Referência adicional', 'Registro']));
    }
    ficha.showModal();
  }

  function botaoAcao(acao) {
    const rotulo = [titulo(acao), acao.data, acao.local, `registro ${acao.id}`].filter(Boolean).join(' · ');
    const botao = node('button', rotulo, 'btn s');
    botao.type = 'button';
    botao.addEventListener('click', () => abrirFicha(acao));
    return botao;
  }

  for (const valor of [...new Set(acoes.map(acao => acao.ano).filter(Boolean))].sort((a, b) => b - a)) {
    ano.add(new Option(valor, valor));
  }
  if (acoes.some(acao => !acao.ano)) ano.add(new Option('Ano a conferir', 'pendente'));

  function corresponde(acao, anoFiltro, termo) {
    const anoAcao = String(acao.ano ?? 'pendente');
    const texto = [acao.id, acao.evento, acao.nome, acao.coordenador, acao.parceiros, acao.apoio,
      acao.local, acao.trecho, acao.cidade, acao.bairro].filter(Boolean).join(' ');
    return (!anoFiltro || anoFiltro === anoAcao) && normalizar(texto).includes(termo);
  }

  function atualizarLista() {
    const termo = normalizar(busca.value.trim());
    const filtradas = acoes.filter(acao => corresponde(acao, ano.value, termo));
    el('eg-aviso').textContent = filtradas.length ? `${filtradas.length} de ${acoes.length} ações.` : 'Nenhuma ação encontrada.';
    el('eg-kpis').replaceChildren(...[
      ['Ações', filtradas.length], ['Participações informadas', somar(filtradas, 'voluntarios')],
      ['Peso registrado (kg)', somar(filtradas, 'peso')], ['Itens informados', somar(filtradas, 'total')]
    ].map(([rotulo, valor]) => {
      const indicador = node('div');
      indicador.append(node('b', exibir(valor)), node('span', rotulo));
      return indicador;
    }));
    atualizarResumo(filtradas);
    el('eg-lista').replaceChildren(...filtradas.map(acao => {
      const item = node('li');
      item.append(botaoAcao(acao));
      return item;
    }));
  }

  function atualizarResumo(registros) {
    const porAno = new Map();
    const residuos = new Map();
    for (const acao of registros) {
      const anoAcao = acao.ano ?? 'A conferir';
      if (!porAno.has(anoAcao)) porAno.set(anoAcao, []);
      porAno.get(anoAcao).push(acao);
      for (const [nome, valor] of Object.entries(acao.itens)) {
        if (typeof valor === 'number' && valor > 0) residuos.set(nome, (residuos.get(nome) ?? 0) + valor);
      }
    }
    const linhas = [...porAno].sort(([a], [b]) => String(a).localeCompare(String(b))).map(([a, grupo]) => [
      String(a), `${grupo.length} ações · ${exibir(somar(grupo, 'total'))} itens informados`
    ]);
    const ranking = [...residuos].sort((a, b) => b[1] - a[1]).map(([nome, total]) => [nome, exibir(total)]);
    el('eg-resumo').replaceChildren(tabela(linhas, ['Ano', 'Registros']),
      tabela(ranking, ['Resíduo', 'Soma das quantidades detalhadas']));
  }

  function somar(registros, campo) {
    const valores = registros.map(acao => acao[campo]).filter(valor => typeof valor === 'number');
    return valores.length ? valores.reduce((total, valor) => total + valor, 0) : null;
  }

  const pontos = new Map();
  for (const acao of acoes) {
    if (!acao.ponto) continue;
    const chave = acao.ponto.join(',');
    if (!pontos.has(chave)) pontos.set(chave, []);
    pontos.get(chave).push(acao);
  }

  const marcadores = new Map();
  const consulta = el('eco-consulta-tabela');
  const anoConsulta = el('eco-consulta-ano');
  const buscaConsulta = el('eco-consulta-busca');
  const residuo = el('eco-consulta-residuo');
  const comResiduo = el('eco-consulta-com-residuo');
  const ordem = el('eco-consulta-ordem');
  const indicador = el('eco-comparar-indicador');
  const limpar = el('eco-comparar-limpar');
  const selecionadas = new Set();
  const comparaveis = new Set(['total', 'peso', 'voluntarios', 'jovens', 'adultos', 'distancia', 'ano']);
  for (const opcao of Array.from(ano.options).slice(1)) {
    anoConsulta.add(new Option(opcao.text, opcao.value));
  }
  const residuos = [...new Set(acoes.flatMap(acao => Object.keys(acao.itens)))];
  for (const nome of residuos.sort((a, b) => a.localeCompare(b, 'pt-BR'))) {
    residuo.add(new Option(nome, nome));
  }

  function valorIndicador(acao, chave) {
    if (chave === 'residuo') return residuo.value ? acao.itens[residuo.value] : null;
    if (comparaveis.has(chave)) return acao[chave];
    const numerador = chave === 'itensKm' ? acao.total : acao.peso;
    return Number.isFinite(numerador) && Number.isFinite(acao.distancia) && acao.distancia > 0
      ? numerador / acao.distancia : null;
  }

  function mostrarComparacao() {
    const resultado = el('eco-comparar-resultado');
    const status = el('eco-comparar-status');
    limpar.disabled = selecionadas.size === 0;
    if (selecionadas.size < 2 || (indicador.value === 'residuo' && !residuo.value)) {
      resultado.replaceChildren();
      status.textContent = selecionadas.size < 2 ? 'Marque pelo menos duas ações na tabela.' :
        'Escolha um resíduo em destaque acima.';
      return;
    }
    const registros = acoes.filter(acao => selecionadas.has(acao.id));
    const coluna = indicador.value === 'residuo' ? residuo.value : indicador.selectedOptions[0].text;
    const linhas = registros.map(acao => {
      const rotulo = [`#${acao.id}`, titulo(acao), acao.local, acao.data].filter(Boolean).join(' · ');
      return [rotulo, exibir(valorIndicador(acao, indicador.value))];
    });
    status.textContent = `${registros.length} ações selecionadas. Considere o esforço e o método de coleta ao interpretar os valores.`;
    resultado.replaceChildren(tabela(linhas, ['Monitoramento', coluna]));
  }

  function mostrarConsulta() {
    const termo = normalizar(buscaConsulta.value.trim());
    comResiduo.disabled = !residuo.value;
    if (comResiduo.disabled) comResiduo.checked = false;
    const filtradas = acoes.filter(acao => corresponde(acao, anoConsulta.value, termo) &&
      (!comResiduo.checked || (Number.isFinite(valorIndicador(acao, 'residuo')) && valorIndicador(acao, 'residuo') > 0)));
    filtradas.sort((a, b) => {
      if (ordem.value === 'id') return a.id - b.id;
      const primeiro = valorIndicador(a, ordem.value);
      const segundo = valorIndicador(b, ordem.value);
      return (Number.isFinite(segundo) ? segundo : -1) - (Number.isFinite(primeiro) ? primeiro : -1) || a.id - b.id;
    });
    el('eco-consulta-status').textContent = `${filtradas.length} de ${acoes.length} ações na tabela.`;
    consulta.replaceChildren();
    const cabecalho = consulta.createTHead().insertRow();
    for (const campo of ['Comparar', 'Registro', 'Ação', 'Data', 'Nome ou instituição', 'Coordenação', 'Parceiros', 'Apoiadores',
      'Local', 'Cidade', 'Bairro', 'Voluntários', 'Crianças e adolescentes', 'Adultos', 'Distância (km)', 'Área estudada',
      'Peso (kg)', 'Total de itens', ...(residuo.value ? [residuo.value] : []), 'Mapa']) {
      const coluna = node('th', campo);
      coluna.scope = 'col';
      cabecalho.append(coluna);
    }
    const corpo = consulta.createTBody();
    for (const acao of filtradas) {
      const linha = corpo.insertRow();
      const seletor = node('input');
      seletor.type = 'checkbox';
      seletor.checked = selecionadas.has(acao.id);
      seletor.setAttribute('aria-label', `Comparar registro ${acao.id}`);
      seletor.addEventListener('change', () => {
        if (seletor.checked) selecionadas.add(acao.id);
        else selecionadas.delete(acao.id);
        mostrarComparacao();
      });
      const abrir = node('button', titulo(acao), 'btn s');
      abrir.type = 'button';
      abrir.addEventListener('click', () => abrirFicha(acao));
      const celulaSelecao = node('td');
      celulaSelecao.append(seletor);
      const celulaAcao = node('td');
      celulaAcao.append(abrir);
      linha.append(celulaSelecao, node('td', acao.id), celulaAcao);
      const data = acao.dataRevisao ? `${acao.data} (a conferir)` : acao.data;
      for (const valor of [data, acao.nome, acao.coordenador, acao.parceiros, acao.apoio, acao.local, acao.cidade, acao.bairro,
        acao.voluntarios, acao.jovens, acao.adultos, acao.distancia, null, acao.peso, acao.total,
        ...(residuo.value ? [valorIndicador(acao, 'residuo')] : [])]) {
        linha.append(node('td', valor == null ? 'N/I' : exibir(valor)));
      }
      const localizar = node('button', 'Ver ponto', 'btn s');
      localizar.type = 'button';
      localizar.disabled = !acao.ponto || !mapa;
      localizar.addEventListener('click', () => {
        el('eco-mapa-real').scrollIntoView({ block: 'center' });
        mapa.setView(acao.ponto, 18);
        const ponto = marcadores.get(acao.id);
        ponto?.selecionar(acao);
        ponto?.marcador.openPopup();
      });
      const celulaMapa = node('td');
      celulaMapa.append(localizar);
      linha.append(celulaMapa);
    }
    mostrarComparacao();
  }

  for (const campo of [anoConsulta, residuo, comResiduo, ordem]) campo.addEventListener('change', mostrarConsulta);
  buscaConsulta.addEventListener('input', mostrarConsulta);
  indicador.addEventListener('change', mostrarComparacao);
  limpar.addEventListener('click', () => {
    selecionadas.clear();
    mostrarConsulta();
  });

  let mapa;
  function atualizarMapa() {
    const pane = el('eco-mapa');
    if (pane.closest('[hidden]')) return;
    const info = el('eco-mapa-info');
    const totalNoMapa = [...pontos.values()].reduce((total, registros) => total + registros.length, 0);
    info.textContent = `${totalNoMapa} ações georreferenciadas em ${pontos.size} locais distintos. Coordenadas UTM convertidas com a referência WGS 84 / fuso 22 Sul.`;
    if (!window.L) {
      el('eco-mapa-rede').textContent = 'O mapa não carregou. As fichas estão disponíveis na tabela abaixo.';
      el('eco-mapa-rede').hidden = false;
      return;
    }
    if (mapa) {
      mapa.invalidateSize();
      return;
    }
    mapa = L.map(el('eco-mapa-real'), { scrollWheelZoom: false }).setView([-28.24, -48.66], 11);
    const camadas = {};
    for (const [nome, servico] of [['Mapa topográfico', 'World_Topo_Map'], ['Imagem de satélite', 'World_Imagery']]) {
      camadas[nome] = L.tileLayer(`https://server.arcgisonline.com/ArcGIS/rest/services/${servico}/MapServer/tile/{z}/{y}/{x}`, {
        maxZoom: 18, attribution: 'Cartografia © Esri e fornecedores de dados'
      });
      camadas[nome].on('tileerror', () => {
        el('eco-mapa-rede').textContent = 'O fundo cartográfico falhou. Os pontos continuam disponíveis. Alterne a visualização para tentar outro fundo.';
        el('eco-mapa-rede').hidden = false;
      });
    }
    camadas['Mapa topográfico'].addTo(mapa);
    L.control.layers(camadas).addTo(mapa);
    const limites = [];
    for (const registros of pontos.values()) {
      const coordenadas = registros[0].ponto;
      limites.push(coordenadas);
      const principal = registros[0];
      let selecionada = principal;
      const repetido = registros.length > 1;
      const largura = repetido ? 47 : 27;
      function icone(acao) {
        const selo = repetido ? `<small aria-hidden="true">+${registros.length - 1}</small>` : '';
        return L.divIcon({
          className: repetido ? 'eco-pin eco-pin--repetido' : 'eco-pin',
          html: `<b>${Number(acao.id)}${selo}</b>`,
          iconSize: [largura, 27],
          iconAnchor: [largura / 2, 27],
          popupAnchor: [0, -27]
        });
      }
      const marcador = L.marker(coordenadas, {
        icon: icone(principal),
        alt: repetido ? `Consultar ${registros.length} limpezas no local do registro ${principal.id}` : `Consultar limpeza ${principal.id}`,
        riseOnHover: true
      });
      marcador.bindPopup(() => {
        const painel = node('div');
        painel.append(botaoAcao(selecionada));
        if (repetido) {
          painel.append(node('p', 'Outras limpezas nas mesmas coordenadas'));
          const lista = node('ul');
          for (const outra of registros) {
            if (outra.id === selecionada.id) continue;
            const item = node('li');
            item.append(botaoAcao(outra));
            lista.append(item);
          }
          painel.append(lista);
        }
        return painel;
      }, { maxHeight: 280 }).addTo(mapa);
      marcador.on('popupopen', () => {
        marcador.setZIndexOffset(1000);
        marcador.getElement()?.classList.add('eco-pin--ativo');
      });
      marcador.on('popupclose', () => {
        selecionada = principal;
        marcador.setIcon(icone(principal)).setZIndexOffset(0);
      });
      const ponto = {
        marcador,
        selecionar(acao) {
          marcador.closePopup();
          selecionada = acao;
          marcador.setIcon(icone(acao));
        }
      };
      for (const acao of registros) marcadores.set(acao.id, ponto);
    }
    if (limites.length) mapa.fitBounds(limites, { padding: [22, 22], maxZoom: 14 });
    mostrarConsulta();
  }

  ano.addEventListener('change', atualizarLista);
  busca.addEventListener('input', atualizarLista);
  const paneMapa = el('eco-mapa');
  const mapaBtn = document.querySelector('[data-eco-tab="mapa"]');
  new MutationObserver(() => requestAnimationFrame(atualizarMapa)).observe(paneMapa, {
    attributes: true, attributeFilter: ['hidden']
  });
  function abrirMapaPorLink() {
    if (location.hash === '#eco-mapa') mapaBtn.click();
  }
  window.addEventListener('hashchange', abrirMapaPorLink);
  atualizarLista();
  mostrarConsulta();
  abrirMapaPorLink();
})();
