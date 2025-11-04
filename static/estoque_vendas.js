document.addEventListener('DOMContentLoaded', function () {
  document.getElementById("data").addEventListener("change", buscarVendas);
});

function alternarFiltro() {
  const modo = document.querySelector('input[name="modo"]:checked').value;
  document.getElementById('filtro-unico').style.display = (modo === 'data') ? 'block' : 'none';
  document.getElementById('filtro-periodo').style.display = (modo === 'periodo') ? 'block' : 'none';
}

function buscarVendas() {
  const dataSelecionada = document.getElementById('data').value;
  if (!dataSelecionada) {
    alert("Selecione uma data.");
    return;
  }

  fetch(`/api/estoque_vendas?data=${dataSelecionada}`)
    .then(res => res.json())
    .then(resposta => mostrarVendas(resposta.vendas, true))
    .catch(err => alert("Erro ao buscar vendas: " + err));
}

function buscarVendasPeriodo() {
  const inicio = document.getElementById('data-inicio').value;
  const fim = document.getElementById('data-fim').value;

  if (!inicio || !fim) {
    alert("Selecione a data inicial e final.");
    return;
  }

  fetch(`/api/estoque_vendas?inicio=${inicio}&fim=${fim}`)
    .then(res => res.json())
    .then(vendas => mostrarVendas(vendas, false))
    .catch(err => alert("Erro ao buscar vendas: " + err));
}

function mostrarVendas(vendas, filtroUnico) {
  const container = document.getElementById("compras-lista");
  const tabelaVendas = document.querySelector("#tabela-vendas tbody");
  const tabelaPendencias = document.querySelector("#tbody-pendencias");
  const totalTexto = document.getElementById("total-dia");
  const lucroTexto = document.getElementById("lucro-dia");
  const descontoTotalInfo = document.getElementById("desconto-total-info");

  tabelaVendas.innerHTML = "";
  tabelaPendencias.innerHTML = "";
  container.innerHTML = "";
  totalTexto.textContent = "R$ 0,00";
  lucroTexto.textContent = "R$ 0,00";
  if (descontoTotalInfo) descontoTotalInfo.textContent = "";

  let totalGeral = 0;
  let totalLucroGeral = 0;

  vendas.forEach((venda, index) => {
    const descontoTotal = venda.desconto_total || 0;
    let totalLucro = 0;

    if (venda.status === "pendente") {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${venda.data}</td>
        <td>${venda.nome_caderno || '-'}</td>
        <td>${venda.tipo_caderno || '-'}</td>
        <td>R$ ${venda.total_valor.toFixed(2)}</td>
        <td style="color: red;"><strong>PENDENTE</strong></td>
      `;
      tabelaPendencias.appendChild(tr);
      return;
    }

    totalGeral += venda.total_valor;

    const itensHtml = venda.itens.map(item => {
      const precoVendaUnit = item.preco;
      const custoUnit = item.custo;
      const qtd = item.qtd;
      const descontoItem = item.desconto || 0;

      const valorFinalItem = precoVendaUnit * qtd * (1 - descontoItem / 100);
      const lucroBruto = valorFinalItem - (custoUnit * qtd);
      totalLucro += lucroBruto;

      return `
        <li>
          ${qtd}x ${item.nome} (${item.tamanho})<br>
          - Compra Unitária: R$ ${custoUnit.toFixed(2)}<br>
          - Venda Unitária: R$ ${precoVendaUnit.toFixed(2)}<br>
          - Desconto por Item: ${descontoItem}%<br>
          - Valor Final: R$ ${valorFinalItem.toFixed(2)}<br>
          - Lucro: R$ ${lucroBruto.toFixed(2)}
        </li><br>`;
    }).join('');

    if (descontoTotal > 0) {
      totalLucro *= (1 - descontoTotal / 100);
    }

    totalLucroGeral += totalLucro;

    // Bloco visual resumido
    const divVenda = document.createElement("div");
    divVenda.classList.add("venda-bloco");
    divVenda.innerHTML = `
      <div class="venda-cabecalho" onclick="toggleDetalhes(${index})">
        <strong>Compra ${index + 1}</strong><br>
        Data/Hora: ${venda.data}<br>
        Itens: ${venda.total_itens} | Total: R$ ${venda.total_valor.toFixed(2)}
      </div>
      <div class="venda-detalhes" id="detalhes-${index}" style="display: none;">
        <p><strong>Itens da Venda:</strong></p>
        <ul>${itensHtml}</ul>
        <p><strong>Forma de Pagamento:</strong> ${venda.forma_pagamento}</p>
        ${descontoTotal > 0 ? `<p style="color: red;"><strong>DESCONTO TOTAL DA COMPRA:</strong> ${descontoTotal}%</p>` : ""}
        <p><strong>Lucro Final da Venda:</strong> R$ ${totalLucro.toFixed(2)}</p>
      </div>
    `;
    container.appendChild(divVenda);

    // Linha na tabela principal
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${venda.data}</td>
      <td>${venda.total_itens}</td>
      <td>R$ ${venda.total_valor.toFixed(2)}</td>
      <td>${venda.forma_pagamento}</td>
      <td>R$ ${totalLucro.toFixed(2)}</td>
    `;
    tabelaVendas.appendChild(tr);
  });

  totalTexto.textContent = `R$ ${totalGeral.toFixed(2)}`;
  lucroTexto.textContent = `R$ ${totalLucroGeral.toFixed(2)}`;

  if (vendas.length > 0 && vendas.some(v => v.desconto_total > 0)) {
    if (descontoTotalInfo) {
      descontoTotalInfo.textContent = `* Algumas vendas possuem desconto total aplicado sobre o valor final.`;
    }
  }
}

function toggleDetalhes(index) {
  const detalhes = document.getElementById(`detalhes-${index}`);
  detalhes.style.display = detalhes.style.display === "none" ? "block" : "none";
}

function exportarVendasExcel() {
  const lista = document.querySelectorAll('#compras-lista .venda-bloco');
  if (lista.length === 0) {
    alert("Nenhuma venda para exportar.");
    return;
  }

  const dados = [];

  lista.forEach((bloco, index) => {
    const cabecalho = bloco.querySelector('.venda-cabecalho')?.textContent || "";
    const dataHora = cabecalho.split('Data/Hora:')[1]?.split('\n')[0]?.trim() || "";
    const itensHTML = bloco.querySelectorAll('ul li');

    itensHTML.forEach(li => {
      const linhas = li.innerText.trim().split('\n').map(l => l.trim()).filter(Boolean);
      const produtoMatch = linhas[0].match(/^(\d+)x\s(.+)\s\((.+)\)$/);

      if (!produtoMatch) return;

      const qtd = produtoMatch[1];
      const produto = produtoMatch[2];
      const tamanho = produtoMatch[3];
      const compraUnit = linhas.find(l => l.includes('Compra Unitária'))?.split(':')[1]?.trim() || '';
      const vendaUnit = linhas.find(l => l.includes('Venda Unitária'))?.split(':')[1]?.trim() || '';
      const desconto = linhas.find(l => l.includes('Desconto por Item'))?.split(':')[1]?.trim() || '';
      const valorFinal = linhas.find(l => l.includes('Valor Final'))?.split(':')[1]?.trim() || '';
      const lucro = linhas.find(l => l.includes('Lucro'))?.split(':')[1]?.trim() || '';

      dados.push({
        'Nº Compra': index + 1,
        'Data/Hora': dataHora,
        'Produto': produto,
        'Tamanho': tamanho,
        'Quantidade': qtd,
        'Compra Unitária': compraUnit,
        'Venda Unitária': vendaUnit,
        'Desconto por Item': desconto,
        'Valor Final': valorFinal,
        'Lucro': lucro
      });
    });
  });

  const ws = XLSX.utils.json_to_sheet(dados);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Vendas");

  const hoje = new Date().toISOString().slice(0, 10).split('-').reverse().join('-');
  XLSX.writeFile(wb, `vendas_${hoje}.xlsx`);
}
