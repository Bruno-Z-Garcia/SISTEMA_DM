// custas_entradas.js

document.addEventListener('DOMContentLoaded', function () {
  const form = document.getElementById("form-custas-entradas");
  const dataInput = document.getElementById("data");
  const valorInput = document.getElementById("valor");

  // Preenche a data com o dia atual
  dataInput.valueAsDate = new Date();

  // Máscara de moeda para o campo de valor
  valorInput.addEventListener("input", function () {
    let valor = valorInput.value.replace(/[^\d]/g, "");
    valor = (parseInt(valor, 10) / 100).toFixed(2);
    valorInput.value = "R$ " + valor.replace(".", ",").replace(/(\d)(?=(\d{3})+(?!\d))/g, "$1.");
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();

    let valorTexto = valorInput.value.replace("R$", "").replaceAll(".", "").replace(",", ".").trim();

    const payload = {
      data: dataInput.value,
      tipo: document.getElementById("tipo").value,
      descricao: document.getElementById("descricao").value,
      valor: parseFloat(valorTexto)
    };

    fetch("/api/custas_entradas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    })
    .then(res => res.json())
    .then(res => {
      if (res.status === 'success') {
        alert("Registro adicionado com sucesso!");
        form.reset();
        dataInput.valueAsDate = new Date();
      } else {
        alert("Erro ao adicionar: " + (res.mensagem || "Erro desconhecido."));
      }
    })
    .catch(() => {
      alert("Erro ao conectar com o servidor.");
    });
  });
});
