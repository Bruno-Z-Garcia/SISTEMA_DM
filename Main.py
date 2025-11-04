from flask import Flask, render_template, request, jsonify, redirect, url_for, session
import sqlite3
import datetime
import json
import os
import sys

# Define o caminho base (tanto para script quanto para .exe)
if getattr(sys, 'frozen', False):
    BASE_DIR = os.path.dirname(sys.executable)
else:
    BASE_DIR = os.path.dirname(os.path.abspath(__file__))

# Caminhos dos bancos de dados
DB_PATH = os.path.join(BASE_DIR, "sistema_dm.db")
DB_VENDAS_PATH = os.path.join(BASE_DIR, "estoque_vendas.db")
DB_CUSTAS_ENTRADAS_PATH = os.path.join(BASE_DIR, "custas_entradas.db")

# Inicializa o app Flask
app = Flask(__name__,
            template_folder=os.path.join(BASE_DIR, "templates"),
            static_folder=os.path.join(BASE_DIR, "static"))
app.secret_key = 'sua_chave_secreta_aqui'

# ------------------ Funções de Banco ------------------

def criar_tabelas():
    # Tabela de produtos e vendas
    with sqlite3.connect(DB_PATH) as conn:
        cursor = conn.cursor()
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS produtos (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                tipo TEXT,
                nome TEXT,
                tamanho TEXT,
                quantidade INTEGER,
                valor_compra REAL,
                valor_venda REAL
            )
        """)
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS vendas (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                tipo TEXT,
                nome TEXT,
                tamanho TEXT,
                quantidade INTEGER,
                preco_unitario REAL,
                desconto REAL,
                preco_final REAL,
                data TEXT,
                status TEXT DEFAULT 'pago',
                nome_caderno TEXT,
                tipo_caderno TEXT
    )
""")


    # Tabela de registros de entradas e custas
    with sqlite3.connect(DB_CUSTAS_ENTRADAS_PATH) as conn3:
        cursor3 = conn3.cursor()
        cursor3.execute("""
            CREATE TABLE IF NOT EXISTS registros (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                data TEXT,
                tipo TEXT,
                descricao TEXT,
                valor REAL
            )
        """)
        conn3.commit()

    # Tabela de estoque de vendas + campo de desconto_total se não existir
    with sqlite3.connect(DB_VENDAS_PATH) as conn2:
        cursor2 = conn2.cursor()
        cursor2.execute("""
            CREATE TABLE IF NOT EXISTS estoque_vendas (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                data TEXT,
                itens TEXT,
                total_itens INTEGER,
                total_valor REAL,
                forma_pagamento TEXT
            )
        """)
        cursor2.execute("PRAGMA table_info(estoque_vendas)")
        colunas = [col[1] for col in cursor2.fetchall()]
        if 'desconto_total' not in colunas:
            cursor2.execute("ALTER TABLE estoque_vendas ADD COLUMN desconto_total REAL")
        conn2.commit()

def conectar_banco():
    return sqlite3.connect(DB_PATH)

# ------------------ Controle de Login ------------------

def login_required(func):
    from functools import wraps
    @wraps(func)
    def wrapper(*args, **kwargs):
        if not session.get('logado'):
            return redirect(url_for('login'))
        return func(*args, **kwargs)
    return wrapper

# ------------------ Início ------------------
def login_required(func):
    from functools import wraps
    @wraps(func)
    def wrapper(*args, **kwargs):
        if not session.get('logado'):
            return redirect(url_for('login'))
        return func(*args, **kwargs)
    return wrapper

@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        senha = request.form.get('senha')
        if senha == 'dm123':
            session['logado'] = True
            return redirect(url_for('home'))
        else:
            return render_template("login.html", erro="Senha incorreta.")
    return render_template("login.html")


@app.route('/logout')
def logout():
    session.pop('logado', None)
    return redirect(url_for('login'))

@app.route('/')
def home():
    if not session.get('logado'):
        return redirect(url_for('login'))
    return render_template("home.html")


@app.route('/inserir', methods=['GET', 'POST'])
def inserir():
    if request.method == 'POST':
        try:
            tipo = request.form.get('tipo')
            nome = request.form.get('nome')
            quantidade = int(request.form.get('quantidade'))
            tamanho = request.form.get('tamanho')
            valor_compra_raw = request.form.get('valor_compra') or "0"
            valor_venda_raw = request.form.get('valor_venda') or "0"

            valor_compra = float(valor_compra_raw.replace("R$", "").replace(".", "").replace(",", "."))
            valor_venda = float(valor_venda_raw.replace("R$", "").replace(".", "").replace(",", "."))

            conn = conectar_banco()
            cursor = conn.cursor()
            cursor.execute('''
                INSERT INTO produtos (tipo, nome, tamanho, quantidade, valor_compra, valor_venda)
                VALUES (?, ?, ?, ?, ?, ?)
            ''', (tipo, nome, tamanho, quantidade, valor_compra, valor_venda))
            conn.commit()
            conn.close()

            return jsonify({"status": "success"})

        except Exception as e:
            import traceback
            print("Erro ao adicionar:", e)
            traceback.print_exc()
            return jsonify({"status": "error", "mensagem": str(e)})

    return render_template('inserir.html')

@app.route('/remover', methods=['GET', 'POST'])
def remover():
    conn = conectar_banco()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM produtos WHERE tipo = 'ROUPA' AND quantidade > 0")
    roupas = cursor.fetchall()
    cursor.execute("SELECT * FROM produtos WHERE tipo = 'ACESSORIO' AND quantidade > 0")
    acessorios = cursor.fetchall()

    if request.method == 'POST':
        data = request.get_json()
        tipo = data['tipo']
        nome = data['nome']
        tamanho = data['tamanho']
        qtd_remover = int(data['quantidade'])

        cursor.execute("SELECT quantidade FROM produtos WHERE tipo=? AND nome=? AND tamanho=?",
                       (tipo, nome, tamanho))
        atual = cursor.fetchone()
        if not atual:
            return jsonify({'msg': 'Produto não encontrado.', 'tipo': 'erro'})

        nova = atual[0] - qtd_remover
        if nova < 0:
            return jsonify({'msg': 'Estoque insuficiente.', 'tipo': 'erro'})
        elif nova == 0:
            cursor.execute("DELETE FROM produtos WHERE tipo=? AND nome=? AND tamanho=?",
                           (tipo, nome, tamanho))
        else:
            cursor.execute("UPDATE produtos SET quantidade=? WHERE tipo=? AND nome=? AND tamanho=?",
                           (nova, tipo, nome, tamanho))
        conn.commit()
        conn.close()
        return jsonify({'msg': 'Remoção realizada.', 'tipo': 'sucesso'})

    conn.close()
    return render_template("remover.html", roupas=roupas, acessorios=acessorios)

@app.route('/estoque')
def estoque():
    conn = conectar_banco()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM produtos WHERE quantidade > 0")
    produtos = cursor.fetchall()

    cursor.execute("""
        SELECT tipo, SUM(quantidade), SUM(quantidade * valor_venda)
        FROM produtos WHERE quantidade > 0 GROUP BY tipo
    """)
    totais = cursor.fetchall()

    total_roupa = total_acessorio = qtd_roupa = qtd_acessorio = 0
    for tipo, qtd, total in totais:
        if tipo == 'ROUPA':
            qtd_roupa = qtd
            total_roupa = total
        elif tipo == 'ACESSORIO':
            qtd_acessorio = qtd
            total_acessorio = total

    conn.close()
    return render_template("estoque.html",
                           produtos=produtos,
                           qtd_roupa=qtd_roupa,
                           total_roupa=total_roupa,
                           qtd_acessorio=qtd_acessorio,
                           total_acessorio=total_acessorio,
                           total_geral_qtd=qtd_roupa + qtd_acessorio,
                           total_geral_valor=total_roupa + total_acessorio)

@app.route('/vendas')
def vendas():
    conn = conectar_banco()
    cursor = conn.cursor()
    cursor.execute("SELECT tipo, nome, tamanho, quantidade, valor_venda, valor_compra FROM produtos WHERE quantidade > 0")
    dados = cursor.fetchall()
    conn.close()

    estrutura = {}
    for tipo, nome, tamanho, quantidade, valor_venda, valor_compra in dados:
        if tipo not in estrutura:
            estrutura[tipo] = {}
        if nome not in estrutura[tipo]:
            estrutura[tipo][nome] = {}
        estrutura[tipo][nome][tamanho] = {
            "quantidade": quantidade,
            "valor": valor_venda,
            "custo": valor_compra
        }

    return render_template("vendas.html", dados=estrutura)

@app.route('/finalizar_venda', methods=['POST'])
def finalizar_venda():
    try:
        dados = request.get_json()
        itens = dados.get('itens')
        total_valor = dados.get('total_valor')
        total_itens = dados.get('total_itens')
        pagamentos = dados.get('pagamentos')
        desconto_total = dados.get('descontoTotal', 0)
        status = dados.get('status', 'pago')
        nome_caderno = dados.get('nome_caderno')
        tipo_caderno = dados.get('tipo_caderno')
        data = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")

        with conectar_banco() as conn:
            cursor = conn.cursor()
            for item in itens:
                cursor.execute("""
                    INSERT INTO vendas (
                        tipo, nome, tamanho, quantidade, preco_unitario, desconto,
                        preco_final, data, status, nome_caderno, tipo_caderno
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (
                    item['tipo'], item['nome'], item['tamanho'],
                    item['qtd'], item['preco'], item['desconto'],
                    item['final'], data, status, nome_caderno, tipo_caderno
                ))

                cursor.execute("""
                    UPDATE produtos SET quantidade = quantidade - ?
                    WHERE tipo = ? AND nome = ? AND tamanho = ?
                """, (item['qtd'], item['tipo'], item['nome'], item['tamanho']))

            cursor.execute("DELETE FROM produtos WHERE quantidade <= 0")
            conn.commit()

        with sqlite3.connect(DB_VENDAS_PATH) as conn2:
            cursor2 = conn2.cursor()
            forma_pagamento = ', '.join([f"{p['forma']} - R$ {p['valor']:.2f}" for p in pagamentos])
            cursor2.execute("""
                INSERT INTO estoque_vendas (data, itens, total_itens, total_valor, forma_pagamento, desconto_total)
                VALUES (?, ?, ?, ?, ?, ?)
            """, (data, json.dumps(itens), total_itens, total_valor, forma_pagamento, desconto_total))
            conn2.commit()

        return jsonify({'status': 'success'})

    except Exception as e:
        return jsonify({'status': 'error', 'mensagem': str(e)})


@app.route('/estoque_vendas')
def estoque_vendas():
    return render_template("estoque_vendas.html")

@app.route('/api/estoque_vendas')
def api_estoque_vendas():
    data_filtro = request.args.get("data")
    inicio = request.args.get("inicio")
    fim = request.args.get("fim")

    if not data_filtro and (not inicio or not fim):
        return jsonify([])

    with sqlite3.connect(DB_VENDAS_PATH) as conn:
        cursor = conn.cursor()
        if data_filtro:
            cursor.execute("""
                SELECT id, data, itens, total_itens, total_valor, forma_pagamento, desconto_total
                FROM estoque_vendas
                WHERE date(data) = ?
                ORDER BY data ASC
            """, (data_filtro,))
        else:
            cursor.execute("""
                SELECT id, data, itens, total_itens, total_valor, forma_pagamento, desconto_total
                FROM estoque_vendas
                WHERE date(data) BETWEEN ? AND ?
                ORDER BY data ASC
            """, (inicio, fim))
        rows = cursor.fetchall()

    vendas_normais = []
    pendencias = []

    for row in rows:
        id_venda, data_str, itens_json, total_itens, total_valor, forma_pagamento, desconto_total = row
        itens = json.loads(itens_json)

        # Verifica se é uma venda pendente (caderno)
        pendente = False
        nome_caderno = None
        tipo_caderno = None

        for item in itens:
            if item.get("status") == "pendente":
                pendente = True
                nome_caderno = item.get("nome_caderno")
                tipo_caderno = item.get("tipo_caderno")

        if pendente:
            pendencias.append({
                "data": data_str,
                "valor": total_valor,
                "nome": nome_caderno,
                "tipo": tipo_caderno,
                "status": "PENDENTE"
            })
        else:
            # Calcular lucro
            total_compra = 0
            for item in itens:
                tipo = item['tipo']
                nome = item['nome']
                tamanho = item['tamanho']
                qtd = item['qtd']
                with conectar_banco() as conn:
                    cursor = conn.cursor()
                    cursor.execute("""
                        SELECT valor_compra FROM produtos
                        WHERE tipo = ? AND nome = ? AND tamanho = ?
                    """, (tipo, nome, tamanho))
                    row_compra = cursor.fetchone()
                    valor_compra = row_compra[0] if row_compra else 0
                    item['custo'] = valor_compra
                total_compra += valor_compra * qtd

            lucro_total = total_valor - total_compra

            vendas_normais.append({
                "id": id_venda,
                "data": data_str,
                "total_valor": total_valor,
                "total_itens": total_itens,
                "forma_pagamento": forma_pagamento,
                "desconto_total": desconto_total,
                "itens": itens,
                "lucro": lucro_total
            })

    return jsonify({"vendas": vendas_normais, "pendencias": pendencias})


@app.route('/financeiro')
def financeiro():
    return render_template("financeiro.html")

@app.route('/api/custas_entradas', methods=['GET', 'POST'])
def api_custas_entradas():
    if request.method == 'POST':
        data = request.get_json()
        data_registro = data.get("data")
        tipo = data.get("tipo")
        descricao = data.get("descricao")
        valor = float(data.get("valor"))

        # Corrige data DD/MM/YYYY para YYYY-MM-DD
        if "/" in data_registro:
            try:
                partes = data_registro.split("/")
                if len(partes) == 3:
                    data_registro = f"{partes[2]}-{partes[1]}-{partes[0]}"
            except Exception as e:
                return jsonify({"status": "error", "mensagem": f"Data inválida: {e}"}), 400

        with sqlite3.connect("custas_entradas.db") as conn:
            cursor = conn.cursor()
            cursor.execute("""
                INSERT INTO registros (data, tipo, descricao, valor)
                VALUES (?, ?, ?, ?)
            """, (data_registro, tipo, descricao, valor))
            conn.commit()
        return jsonify({"status": "success"})

    elif request.method == 'GET':
        data = request.args.get("data")
        with sqlite3.connect("custas_entradas.db") as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT tipo, descricao, valor FROM registros WHERE date(data) = ?", (data,))
            registros = cursor.fetchall()

        return jsonify([{"tipo": r[0], "descricao": r[1], "valor": r[2]} for r in registros])


@app.route("/api/financeiro_completo")
def financeiro_completo():
    data = request.args.get("data")
    inicio = request.args.get("inicio")
    fim = request.args.get("fim")

    vendas = 0
    entradas = 0
    custas = 0

    try:
        if data:
            filtro = "date(data) = ?"
            parametros = (data,)
        elif inicio and fim:
            filtro = "date(data) BETWEEN ? AND ?"
            parametros = (inicio, fim)
        else:
            return jsonify({"erro": "Parâmetro de data inválido"}), 400

        # VENDAS (corrigido aqui)
        with sqlite3.connect("estoque_vendas.db") as conn1:
            cursor1 = conn1.cursor()
            cursor1.execute(f"SELECT SUM(total_valor) FROM estoque_vendas WHERE {filtro}", parametros)
            resultado = cursor1.fetchone()
            vendas = resultado[0] or 0

        # ENTRADAS e CUSTAS
        with sqlite3.connect("custas_entradas.db") as conn2:
            cursor2 = conn2.cursor()
            cursor2.execute(f"SELECT SUM(valor) FROM registros WHERE LOWER(tipo) = 'entrada' AND {filtro}", parametros)
            entradas = cursor2.fetchone()[0] or 0

            cursor2.execute(f"SELECT SUM(valor) FROM registros WHERE LOWER(tipo) = 'custas' AND {filtro}", parametros)
            custas = cursor2.fetchone()[0] or 0


        valor_final = vendas + entradas - custas

        return jsonify({
            "vendas": round(vendas, 2),
            "entradas": round(entradas, 2),
            "custas": round(custas, 2),
            "valor_final": round(valor_final, 2)
        })

    except Exception as e:
        return jsonify({"erro": str(e)}), 500




@app.route('/custas_entradas')
def custas_entradas():
    return render_template("custas_entradas.html")

@app.route('/api/financeiro')
def api_financeiro():
    data = request.args.get("data")
    inicio = request.args.get("inicio")
    fim = request.args.get("fim")

    with sqlite3.connect(DB_VENDAS_PATH) as conn:
        cursor = conn.cursor()
        if data:
            cursor.execute("SELECT SUM(total_valor) FROM estoque_vendas WHERE date(data) = ?", (data,))
        elif inicio and fim:
            cursor.execute("SELECT SUM(total_valor) FROM estoque_vendas WHERE date(data) BETWEEN ? AND ?", (inicio, fim))
        else:
            return jsonify({"total": 0})

        total = cursor.fetchone()[0] or 0
        return jsonify({"total": total})
@app.route('/sair', methods=['GET'])
def sair():
    os._exit(0)

if __name__ == '__main__':
    criar_tabelas()
    app.run(debug=True)
