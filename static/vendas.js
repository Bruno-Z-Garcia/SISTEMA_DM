let carrinho = [];

function carregarProdutos() {
  const tipo = document.getElementById("tipo").value;
  const selectProduto = document.getElementById("produto");
  selectProduto.innerHTML = '<option value="">-- Selecione --</option>';
  document.getElementById("tamanho").innerHTML = '<option value="">-- Selecione --</option>';
  document.getElementById("estoque-disponivel").innerText = '-';
  document.getElementById("preco-unitario").innerText = '-';

  if (dadosEstoque[tipo]) {
    Object.keys(dadosEstoque[tipo]).forEach(produto => {
      const opt = document.createElement("option");
      opt.value = produto;
      opt.textContent = produto;
      selectProduto.appendChild(opt);
    });
  }
}

function carregarTamanhos() {
  const tipo = document.getElementById("tipo").value;
  const produto = document.getElementById("produto").value;
  const selectTamanho = document.getElementById("tamanho");
  selectTamanho.innerHTML = '<option value="">-- Selecione --</option>';

  if (dadosEstoque[tipo] && dadosEstoque[tipo][produto]) {
    Object.keys(dadosEstoque[tipo][produto]).forEach(tamanho => {
      const opt = document.createElement("option");
      opt.value = tamanho;
      opt.textContent = tamanho;
      selectTamanho.appendChild(opt);
    });
  }

  mostrarValorComDesconto();
}

function atualizarValor() {
  const tipo = document.getElementById("tipo").value;
  const produto = document.getElementById("produto").value;
  const tamanho = document.getElementById("tamanho").value;

  if (dadosEstoque[tipo]?.[produto]?.[tamanho]) {
    const dados = dadosEstoque[tipo][produto][tamanho];
    document.getElementById("estoque-disponivel").innerText = dados.quantidade;
    document.getElementById("preco-unitario").innerText = dados.valor.toFixed(2);
    mostrarValorComDesconto();
  }
}

function validarQuantidade() {
  const qtd = parseInt(document.getElementById("quantidade").value);
  const tipo = document.getElementById("tipo").value;
  const produto = document.getElementById("produto").value;
  const tamanho = document.getElementById("tamanho").value;
  const max = dadosEstoque[tipo]?.[produto]?.[tamanho]?.quantidade || 0;

  if (qtd > max) {
    document.getElementById("quantidade").value = max;
  }

  mostrarValorComDesconto();
}

function mostrarValorComDesconto() {
  const qtd = parseInt(document.getElementById("quantidade").value);
  const desconto = parseFloat(document.getElementById("desconto").value) || 0;
  const preco = parseFloat(document.getElementById("preco-unitario").innerText.replace(",", ".")) || 0;

  if (!isNaN(qtd) && !isNaN(preco)) {
    const valorFinal = qtd * preco * (1 - desconto / 100);
    document.getElementById("valor-com-desconto").innerText = `Valor com desconto: R$ ${valorFinal.toFixed(2)}`;
  }
}

function adicionarAoCarrinho() {
  const tipo = document.getElementById("tipo").value;
  const nome = document.getElementById("produto").value;
  const tamanho = document.getElementById("tamanho").value;
  const qtd = parseInt(document.getElementById("quantidade").value);
  const desconto = parseFloat(document.getElementById("desconto").value) || 0;

  const estoque = dadosEstoque[tipo]?.[nome]?.[tamanho];
  if (!tipo || !nome || !tamanho || isNaN(qtd) || qtd <= 0 || !estoque || qtd > estoque.quantidade) return;

  estoque.quantidade -= qtd;

  carrinho.push({
    tipo,
    nome,
    tamanho,
    qtd,
    preco: estoque.valor,
    desconto,
    descontoOriginal: desconto,
    final: parseFloat((qtd * estoque.valor * (1 - desconto / 100)).toFixed(2))
  });

  atualizarCarrinhoUI();
  mostrarCarrinho();
  atualizarValorRestante();
}

function atualizarCarrinhoUI() {
  const ul = document.getElementById("lista-carrinho");
  ul.innerHTML = "";

  let totalItens = 0;
  let totalValor = 0;

  carrinho.forEach((item, index) => {
    const precoFinal = item.qtd * item.preco * (1 - (item.desconto || 0) / 100);
    item.final = parseFloat(precoFinal.toFixed(2));

    const li = document.createElement("li");
    let texto = `${item.nome} (${item.tamanho}) - ${item.qtd}x R$${item.preco.toFixed(2)} → R$${item.final.toFixed(2)}`;
    if (item.desconto > 0) {
      texto += ` <span style="color: red;">(Desconto ${item.desconto}%)</span>`;
    }

    li.innerHTML = `
      ${texto}
      <button onclick="alterarQtd(${index}, -1)">–</button>
      <button onclick="alterarQtd(${index}, 1)">+</button>
      <button onclick="removerItem(${index})">❌</button>
      <button onclick="alternarDescontoItem(${index})">
        ${item.desconto > 0 ? '🟡 Remover Desconto' : '🟢 Reaplicar Desconto'}
      </button>
    `;

    ul.appendChild(li);
    totalItens += item.qtd;
    totalValor += item.final;
  });

  document.getElementById("total-itens").innerText = totalItens;

  const descontoTotal = parseFloat(document.getElementById("desconto-total")?.value) || 0;
  atualizarValorTotalComDesconto(descontoTotal);
}

function alternarDescontoItem(index) {
  const item = carrinho[index];

  if (item.desconto > 0) {
    item.descontoOriginal = item.desconto;
    item.desconto = 0;
  } else if (item.descontoOriginal !== undefined) {
    item.desconto = item.descontoOriginal;
  }

  atualizarCarrinhoUI();
}

function alterarQtd(index, delta) {
  const item = carrinho[index];
  const estoque = dadosEstoque[item.tipo][item.nome][item.tamanho];
  if (delta === 1 && estoque.quantidade > 0) {
    item.qtd++;
    estoque.quantidade--;
  } else if (delta === -1 && item.qtd > 1) {
    item.qtd--;
    estoque.quantidade++;
  } else {
    return;
  }
  item.final = parseFloat((item.qtd * item.preco * (1 - item.desconto / 100)).toFixed(2));
  atualizarCarrinhoUI();
}

function removerItem(index) {
  const item = carrinho[index];
  const estoque = dadosEstoque[item.tipo][item.nome][item.tamanho];
  estoque.quantidade += item.qtd;
  carrinho.splice(index, 1);
  atualizarCarrinhoUI();
}

function mostrarCarrinho() {
  document.getElementById("formulario-container").style.display = "none";
  document.getElementById("carrinho").style.display = "block";
}

function voltarParaFormulario(limpar) {
  if (limpar) {
    document.getElementById("tipo").value = "";
    document.getElementById("produto").innerHTML = '<option value="">-- Selecione --</option>';
    document.getElementById("tamanho").innerHTML = '<option value="">-- Selecione --</option>';
    document.getElementById("quantidade").value = 1;
    document.getElementById("desconto").value = 0;
    document.getElementById("estoque-disponivel").innerText = "-";
    document.getElementById("preco-unitario").innerText = "-";
    document.getElementById("valor-com-desconto").innerText = "";
  }
  document.getElementById("carrinho").style.display = "none";
  document.getElementById("formulario-container").style.display = "block";
}

function formatarCampoParaMoeda(campo) {
  campo.addEventListener('input', () => {
    let valor = campo.value.replace(/\D/g, '');
    if (valor.length < 3) valor = valor.padStart(3, '0');
    const inteiro = valor.slice(0, -2);
    const decimal = valor.slice(-2);
    campo.value = `R$ ${parseInt(inteiro).toLocaleString('pt-BR')},${decimal}`;
    limitarValorCampo(campo);
  });
}

function limitarValorCampo(campo) {
  const total = getValorFinalDaVenda();
  const valor1 = limparValorMonetario(document.getElementById("valor-pagamento-1").value);
  if (campo.id === "valor-pagamento-1" && valor1 > total) {
    document.getElementById("valor-pagamento-1").value = `R$ ${total.toFixed(2).replace(".", ",")}`;
  }
  atualizarValorRestante();
}

function limparValorMonetario(valorStr) {
  return parseFloat(valorStr.replace("R$", "").replace(/\./g, '').replace(",", ".")) || 0;
}

function adicionarSegundaForma() {
  document.getElementById("segunda-forma-container").style.display = "block";
  document.getElementById("valor-pagamento-2").readOnly = false;
  atualizarValorRestante();
}

function removerSegundaForma() {
  document.getElementById("segunda-forma-container").style.display = "none";
  document.getElementById("valor-pagamento-2").value = "R$ 0,00";
}

function atualizarValorRestante() {
  const total = getValorFinalDaVenda(); // Corrigido aqui
  const valor1 = limparValorMonetario(document.getElementById("valor-pagamento-1").value);
  const restante = Math.max(total - valor1, 0);
  document.getElementById("valor-pagamento-2").value = `R$ ${restante.toFixed(2).replace(".", ",")}`;
}

function finalizarCompra() {
  const forma1 = document.getElementById("forma-pagamento-1").value;
  const valor1 = limparValorMonetario(document.getElementById("valor-pagamento-1").value);
  const forma2 = document.getElementById("forma-pagamento-2").value;
  const valor2 = limparValorMonetario(document.getElementById("valor-pagamento-2").value);
  const total = getValorFinalDaVenda();
  const descontoTotal = parseFloat(document.getElementById("desconto-total")?.value) || 0;

  const segundaFormaVisivel = document.getElementById("segunda-forma-container").style.display === "block";

  if (!forma1 || isNaN(valor1) || valor1 <= 0) {
    alert("Selecione e informe corretamente o valor da primeira forma de pagamento.");
    return;
  }

  if (segundaFormaVisivel && (!forma2 || isNaN(valor2) || valor2 <= 0)) {
    alert("Selecione e informe corretamente o valor da segunda forma de pagamento.");
    return;
  }

  const somaPagamentos = valor1 + (segundaFormaVisivel ? valor2 : 0);
  if (Math.abs(somaPagamentos - total) > 0.01) {
    alert(`A soma dos pagamentos (R$ ${somaPagamentos.toFixed(2)}) deve ser igual ao total da compra (R$ ${total.toFixed(2)}).`);
    return;
  }

  const pagamentos = [{ forma: forma1, valor: valor1 }];
  if (segundaFormaVisivel) pagamentos.push({ forma: forma2, valor: valor2 });

  // CADERNO: agora sim podemos usar pagamentos
  const temCaderno = pagamentos.some(p => p.forma === "CADERNO CLIENTE" || p.forma === "CADERNO FUNCIONARIO");
  const nomeCaderno = temCaderno ? document.getElementById("nome-caderno").value.trim() : null;
  const tipoCaderno = temCaderno ? pagamentos.find(p => p.forma.includes("CADERNO")).forma.split(" ")[1] : null;

  if (temCaderno && !nomeCaderno) {
    alert("Digite o nome da pessoa no campo do Caderno.");
    return;
  }

  fetch('/finalizar_venda', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      itens: carrinho,
      total_valor: total,
      total_itens: carrinho.reduce((acc, i) => acc + i.qtd, 0),
      pagamentos,
      descontoTotal,
      status: temCaderno ? "pendente" : "pago",
      nome_caderno: nomeCaderno,
      tipo_caderno: tipoCaderno
    })
  }).then(res => res.json())
    .then(data => {
      if (data.status === 'success') {
        alert("Venda finalizada com sucesso!");
        location.reload();
      } else {
        alert("Erro ao finalizar venda: " + data.mensagem);
      }
    });
}


function aplicarDescontoTotalVisual() {
  const campo = document.getElementById("desconto-total");
  let valor = parseFloat(campo.value);
  if (isNaN(valor)) valor = 0;
  if (valor < 0) valor = 0;
  if (valor > 100) valor = 100;
  campo.value = valor;
  atualizarValorTotalComDesconto(valor);
}

function atualizarValorTotalComDesconto(desconto = 0) {
  const totalFinalDosItens = carrinho.reduce((soma, item) => soma + item.final, 0);
  const valorComDesconto = totalFinalDosItens * (1 - desconto / 100);

  document.getElementById("total-preco").innerText = valorComDesconto.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });

  document.getElementById("valor-com-desconto-total").innerText =
    `Valor com desconto: R$ ${valorComDesconto.toFixed(2)}`;

  atualizarValorRestante();
}

window.addEventListener('DOMContentLoaded', () => {
  formatarCampoParaMoeda(document.getElementById("valor-pagamento-1"));
  formatarCampoParaMoeda(document.getElementById("valor-pagamento-2"));

  const campoDescontoTotal = document.getElementById("desconto-total");
  if (campoDescontoTotal) {
    campoDescontoTotal.addEventListener("input", () => {
      let valor = parseFloat(campoDescontoTotal.value);
      if (isNaN(valor)) valor = 0;
      if (valor < 0) valor = 0;
      if (valor > 100) valor = 100;
      campoDescontoTotal.value = valor;
    });
  }

  const campoDesconto = document.getElementById("desconto");
  if (campoDesconto) {
    campoDesconto.addEventListener("input", () => {
      let valor = parseFloat(campoDesconto.value);
      if (isNaN(valor)) valor = 0;
      if (valor < 0) valor = 0;
      if (valor > 100) valor = 100;
      campoDesconto.value = valor;
      mostrarValorComDesconto();
    });
  }

  const campoQtd = document.getElementById("quantidade");
  if (campoQtd) {
    campoQtd.addEventListener("input", () => {
      validarQuantidade();
      mostrarValorComDesconto();
    });
  }
});

function getValorFinalDaVenda() {
  const descontoTotal = parseFloat(document.getElementById("desconto-total")?.value) || 0;
  let subtotal = carrinho.reduce((soma, item) => soma + item.final, 0);
  if (descontoTotal > 0) subtotal *= (1 - descontoTotal / 100);
  return parseFloat(subtotal.toFixed(2));
}
