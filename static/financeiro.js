function alternarFiltro() {
  const modo = document.querySelector('input[name="modo"]:checked').value;
  document.getElementById('filtro-unico').style.display = (modo === 'data') ? 'block' : 'none';
  document.getElementById('filtro-periodo').style.display = (modo === 'periodo') ? 'block' : 'none';
}

function buscarFinanceiro() {
  const data = document.getElementById('data').value;
  if (!data) {
    alert("Selecione uma data.");
    return;
  }

  fetch(`/api/financeiro_completo?data=${data}`)
    .then(res => res.json())
    .then(data => mostrarResultado(data))
    .catch(err => alert("Erro ao buscar dados financeiros: " + err));
}

function buscarFinanceiroPeriodo() {
  const inicio = document.getElementById('data-inicio').value;
  const fim = document.getElementById('data-fim').value;
  if (!inicio || !fim) {
    alert("Selecione o período.");
    return;
  }

  fetch(`/api/financeiro_completo?inicio=${inicio}&fim=${fim}`)
    .then(res => res.json())
    .then(data => mostrarResultado(data))
    .catch(err => alert("Erro ao buscar dados financeiros: " + err));
}

let dadosFinanceiros = {
  vendas: 0,
  entradas: 0,
  custas: 0,
  valor_final: 0
};

function mostrarResultado(data) {
  dadosFinanceiros = data;

  document.getElementById("valor-vendas").innerText = `Vendas: R$ ${formatarReal(data.vendas || 0)}`;
  document.getElementById("valor-entradas").innerText = `Entradas: R$ ${formatarReal(data.entradas || 0)}`;
  document.getElementById("valor-custas").innerText = `Custas: R$ ${formatarReal(data.custas || 0)}`;

  atualizarValorFinal();

  document.getElementById("divisao").innerHTML = '';
  limparCampos();
}

function atualizarValorFinal() {
  const custasAdicionais = desformatarValor(document.getElementById('custas').value);
  const frete = desformatarValor(document.getElementById('frete').value);
  const impostos = desformatarValor(document.getElementById('impostos').value);

  const total = (dadosFinanceiros.vendas || 0)
              + (dadosFinanceiros.entradas || 0)
              - (dadosFinanceiros.custas || 0)
              - custasAdicionais - frete - impostos;

  document.getElementById("valor-total").innerText = `Valor Final: R$ ${formatarReal(total)}`;
  dadosFinanceiros.valor_final = total;
}

function calcularDivisao() {
  atualizarValorFinal();  // Garante que o valor_final esteja atualizado

  const liquido = dadosFinanceiros.valor_final;
  const joelma = liquido * 0.3;
  const dany = liquido * 0.3;
  const dm = liquido * 0.4;

  document.getElementById("divisao").innerHTML = `
    <p>Valor Líquido: R$ ${formatarReal(liquido)}</p>
    <p>Joelma (30%): R$ ${formatarReal(joelma)}</p>
    <p>Dany (30%): R$ ${formatarReal(dany)}</p>
    <p>DM (40%): R$ ${formatarReal(dm)}</p>
  `;
}

function desformatarValor(valor) {
  return parseFloat(valor.replace("R$", "").replace(/\./g, "").replace(",", ".")) || 0;
}

function formatarCampo(id) {
  const input = document.getElementById(id);
  input.addEventListener("input", () => {
    let valor = input.value.replace(/\D/g, "");
    valor = (parseFloat(valor) / 100).toFixed(2) + "";
    valor = valor.replace(".", ",");
    valor = valor.replace(/(\d)(?=(\d{3})+(?!\d))/g, "$1.");
    input.value = "R$ " + valor;
    atualizarValorFinal();  // Atualiza ao digitar
  });
}

function formatarReal(valor) {
  return valor.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function limparCampos() {
  document.getElementById('custas').value = "";
  document.getElementById('frete').value = "";
  document.getElementById('impostos').value = "";
}

function limparTudo() {
  limparCampos();
  document.getElementById("valor-total").innerText = "Valor Final: R$ 0,00";
  document.getElementById("valor-vendas").innerText = "";
  document.getElementById("valor-entradas").innerText = "";
  document.getElementById("valor-custas").innerText = "";
  document.getElementById("divisao").innerHTML = "";
  document.getElementById("data").value = "";
  document.getElementById("data-inicio").value = "";
  document.getElementById("data-fim").value = "";
  document.querySelector('input[name="modo"][value="data"]').checked = true;
  alternarFiltro();
}

window.addEventListener("DOMContentLoaded", () => {
  formatarCampo('custas');
  formatarCampo('frete');
  formatarCampo('impostos');
});
