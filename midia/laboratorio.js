(() => {
  const busca = document.getElementById('lab-busca');
  const categoria = document.getElementById('lab-categoria');
  const status = document.getElementById('lab-total');
  const grupos = [...document.querySelectorAll('[data-lab-grupo]')];
  const normalizar = texto => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const indice = grupos.map(grupo => ({
    grupo,
    itens: [...grupo.querySelectorAll('[data-lab-recurso]')].map(ficha => ({
      ficha,
      texto: normalizar(ficha.textContent + ' ' + grupo.querySelector('h3').textContent)
    }))
  }));

  function filtrar() {
    const termos = normalizar(busca.value).trim().split(/\s+/);
    let total = 0;
    for (const { grupo, itens } of indice) {
      const categoriaVisivel = !categoria.value || categoria.value === grupo.dataset.labGrupo;
      let encontrados = 0;
      for (const { ficha, texto } of itens) {
        ficha.hidden = !categoriaVisivel || !termos.every(termo => texto.includes(termo));
        if (!ficha.hidden) encontrados++;
      }
      grupo.hidden = encontrados === 0;
      total += encontrados;
    }
    status.textContent = total === 0 ? 'Nenhuma ferramenta corresponde à busca.' :
      total === 1 ? '1 ferramenta encontrada' : total + ' ferramentas encontradas';
  }

  busca.addEventListener('input', filtrar);
  categoria.addEventListener('change', filtrar);
  filtrar();
})();
