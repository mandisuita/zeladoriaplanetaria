(() => {
  const fmt = new Intl.NumberFormat('pt-BR', {maximumFractionDigits: 2});
  const results = {
    temperatura: d => {
      const delta = Number(d.get('a')) - Number(d.get('b'));
      if (!delta) return 'As duas temperaturas de superfície são iguais.';
      return 'A superfície '+(delta>0?'ao sol':'à sombra')+' está '+fmt.format(Math.abs(delta))+' °C mais quente neste registro.';
    },
    diferenca: d => {
      const delta = Number(d.get('b'))-Number(d.get('a'));
      if (!delta) return 'A distância até a linha d’água foi a mesma nas duas visitas.';
      return 'Na visita B, a linha d’água ficou '+fmt.format(Math.abs(delta))+' m '+(delta>0?'mais distante':'mais próxima')+' do marco que na visita A.';
    },
    cobertura: d => {
      const delta = Number(d.get('b'))-Number(d.get('a'));
      if (!delta) return 'A participação da vegetação na área mapeada ficou igual.';
      return 'A cobertura vegetal '+(delta>0?'aumentou':'diminuiu')+' '+fmt.format(Math.abs(delta))+' pontos percentuais.';
    },
    esforco: d => 'Registros por 10 minutos. Grupo A: '+fmt.format(10*Number(d.get('a'))/Number(d.get('ta')))
      +' · Grupo B: '+fmt.format(10*Number(d.get('b'))/Number(d.get('tb')))+'. Compare o método antes de interpretar a diferença.',
    memoria: d => 'Intervalo de '+fmt.format(Math.abs(Number(d.get('b'))-Number(d.get('a'))))+' anos entre os registros. Compare '+d.get('fa')+' ('+d.get('a')+') e '+d.get('fb')+' ('+d.get('b')+'). Que mudança uma fonte ajuda a confirmar na outra?',
    patrimonio: d => 'Referência escolhida: '+d.get('a')+'. Forma de registro: '+d.get('b')+'. Que pergunta você faria a alguém que conhece essa prática ou lugar?',
    relevo: d => 'Observe '+d.get('a').toLowerCase()+' com '+d.get('b').toLowerCase()+'. No mapa ou nas fotos, procure pistas de por onde a água passa, onde se concentra e que mudanças ocorridas no local podem influenciar esse caminho.'
  };
  document.querySelectorAll('[data-experience]').forEach(form => {
    form.addEventListener('submit', event => {
      event.preventDefault();
      const output = form.querySelector('output');
      const calculate = results[form.dataset.experience];
      if (!calculate) return;
      output.textContent = calculate(new FormData(form));
      output.hidden = false;
    });
  });
})();

(() => {
  const panel = document.getElementById('cultura-oceanica');
  if (!panel) return;
  const status = document.getElementById('oc-status');
  const list = document.getElementById('oc-envios');
  const formats = new Set([
    'image/jpeg','image/png','image/webp','audio/mpeg','audio/ogg','video/mp4','video/webm','application/pdf'
  ]);
  const key = 'maretorio-cultura-oceanica';
  const database = new Promise(resolve => {
    try {
      const request = indexedDB.open(key,1);
      request.onupgradeneeded = () => request.result.createObjectStore('submissions',{keyPath:'id'});
      request.onsuccess = () => resolve(request.result);
      request.onerror = request.onblocked = () => resolve(null);
    } catch { resolve(null); }
  });
  const put = (db,record) => new Promise((resolve,reject) => {
    const tx=db.transaction('submissions','readwrite');
    tx.oncomplete=resolve;
    tx.onabort=tx.onerror=()=>reject(tx.error);
    tx.objectStore('submissions').put(record);
  });
  const read = db => new Promise((resolve,reject) => {
    const req=db.transaction('submissions').objectStore('submissions').getAll();
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
  });
  const element = (tag,text) => {
    const node=document.createElement(tag);
    if (text !== undefined) node.textContent=text;
    return node;
  };
  let records=[];
  let saving=false;
  const assetUrls=[];
  function render() {
    list.replaceChildren();
    assetUrls.splice(0).forEach(url=>URL.revokeObjectURL(url));
    if (!records.length) list.append(element('p','Nenhum envio salvo neste navegador.'));
    for (const record of [...records].sort((a,b)=>b.created.localeCompare(a.created))) {
      const card=element('article');
      card.className='card lb-c';
      card.append(element('h5',record.title),element('p','Aguardando publicação e revisão · prévia local'));
      if (record.signature) card.append(element('p','Assinatura: '+record.signature));
      if (record.answers) {
        const detail=element('details');
        detail.append(element('summary','Ver minhas respostas'));
        for(const [n,value] of Object.entries(record.answers)) {
          detail.append(element('h6','Princípio '+n.slice(1)),element('p',value));
        }
        card.append(detail);
      } else {
        card.append(element('p',record.role+' · '+record.format),element('p',record.description));
        if (record.link) {
          const link=element('a','Abrir link enviado');
          link.href=record.link;link.target='_blank';link.rel='noopener noreferrer';
          card.append(link);
        }
        if (record.attachment instanceof Blob && formats.has(record.attachment.type)) {
          const url=URL.createObjectURL(record.attachment);
          assetUrls.push(url);
          const link=element('a','Abrir arquivo: '+record.attachment.name);
          link.href=url;link.download=record.attachment.name;
          card.append(link);
        }
      }
      list.append(card);
    }
  }
  const ready = database.then(async db => {
    try {
      const previous=db?await read(db):JSON.parse(localStorage.getItem(key)||'[]');
      if (Array.isArray(previous)) records=previous;
    } catch {
      status.textContent='Não foi possível recuperar os envios anteriores.';
    }
    render();
  });
  const principles=document.getElementById('oc-principios');
  const contribute=document.getElementById('oc-contribuir');
  async function save(event) {
    event.preventDefault();
    if (saving) return;
    const form=event.currentTarget;
    const submit=form.querySelector('button[type="submit"]');
    const data=new FormData(form);
    const val=name=>String(data.get(name)||'').trim();
    const record={
      id:globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36)+'-'+Math.random().toString(36).slice(2),
      signature:val('signature'), created:new Date().toISOString(), status:'pending'
    };
    if (form===principles) {
      record.title='Meus princípios no cotidiano';
      record.answers={};
      for (let i=1;i<=7;i++) {
        const name='p'+i,value=val(name);
        if (value) record.answers[name]=value;
      }
      if (!Object.keys(record.answers).length) {
        status.textContent='Responda a pelo menos um princípio para salvar.'; return;
      }
    } else {
      for(const name of ['title','role','format','description']) record[name]=val(name);
      if (!record.title || !record.description) {
        status.textContent='Informe o título e descreva a contribuição.'; return;
      }
      if (val('link')) {
        try {
          const url=new URL(val('link'));
          if (url.protocol!=='https:' || url.username || url.password) throw new Error();
          record.link=url.href;
        } catch { status.textContent='Informe um link HTTPS válido.'; return; }
      }
      const file=data.get('attachment');
      if (file?.size) {
        if (!formats.has(file.type) || file.size>20*1024*1024) {
          status.textContent='Escolha um formato aceito com até 20 MB.'; return;
        }
        record.attachment=file;
      }
    }
    saving=true;
    submit.disabled=true;
    try {
      await ready;
      const db=await database;
      if (db) await put(db,record);
      else {
        if (record.attachment) {
          status.textContent='O navegador não permite armazenar o arquivo nesta prévia. Você pode salvar o texto e o link.'; return;
        }
        localStorage.setItem(key,JSON.stringify([...records,record]));
      }
      records.push(record);
      render();
      status.textContent='Envio salvo neste navegador. Ele ainda não foi publicado.';
      status.scrollIntoView({block:'nearest'});
    } catch {
      status.textContent='Não foi possível salvar o envio. O formulário permanece preenchido.';
    } finally {
      saving=false;
      submit.disabled=false;
    }
  }
  principles.addEventListener('submit',save);
  contribute.addEventListener('submit',save);
})();
