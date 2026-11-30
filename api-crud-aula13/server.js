// ============================================================================
// AULA 13 - PROGRAMAÇÃO BACK-END I: INTEGRAÇÃO EXPRESS + SUPABASE
// Ciclo Final do CRUD: UPDATE (PUT / PATCH) e DELETE com Precisão Cirúrgica
// ============================================================================

const express = require('express');
const cors = require('cors');
const supabase = require('./supabaseClient');

const app = express();
const PORT = process.env.PORT || 3030;

// Middlewares essenciais para interpretar JSON no req.body
app.use(cors());
app.use(express.json());

// ----------------------------------------------------------------------------
// [R] READ - Listar todos os entregas ativos (Aula 11)
// ----------------------------------------------------------------------------
app.get('/api/entregas', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('entregas')
      .select('*')
      .order('id', { ascending: true });

    if (error) return res.status(400).json({ erro: error.message });

    return res.status(200).json(data);
  } catch (err) {
    return res.status(500).json({ erro: 'Falha interna ao buscar entregas.' });
  }
});

// ----------------------------------------------------------------------------
// [C] CREATE - Cadastrar um novo produto (Aula 12)
// ----------------------------------------------------------------------------
app.post('/api/entregas', async (req, res) => {
  try {
    const { codigo_rastreio, destino, peso_carga, entregue } = req.body;

    if (!codigo_rastreio || !destino || peso_carga === undefined) {
      return res.status(400).json({
        erro: 'Campos obrigatórios: codigo_rastreio, destino e peso_carga.'
      });
    }

    const { data, error } = await supabase
      .from('entregas')
      .insert([{ codigo_rastreio, destino, peso_carga, entregue }])
      .select();

    if (error) return res.status(400).json({ erro: error.message });

    return res.status(201).json({
      mensagem: 'Produto cadastrado com sucesso!',
      produto: data[0]
    });
  } catch (err) {
    return res.status(500).json({ erro: 'Falha interna ao criar produto.' });
  }
});

// ----------------------------------------------------------------------------
// [U] UPDATE TOTAL (PUT) - Substitui todos os dados do produto pelo ID
// ----------------------------------------------------------------------------
app.put('/api/entregas/:id', async (req, res) => {
  try {
    const { id } = req.params; // Captura o ID da URL
    const { codigo_rastreio, destino, peso_carga, entregue } = req.body;

    // 1. O Porteiro: Validação básica do ID e campos obrigatórios do PUT
    if (isNaN(Number(id))) {
      return res.status(400).json({ erro: 'O ID informado na URL deve ser numérico.' });
    }
    if (!codigo_rastreio || !destino || peso_carga === undefined) {
      return res.status(400).json({
        erro: 'No método PUT, envie todos os campos: codigo_rastreio, destino e peso_carga.'
      });
    }

    // 2. Execução com Mira Cirúrgica (.eq) + .select() para confirmar alteração
    const { data, error } = await supabase
      .from('entregas')
      .update({
        codigo_rastreio,
        destino,
        peso_carga,
        entregue: entregue !== undefined ? entregue : true
      })
      .eq('id', id) // TRAVA DE SEGURANÇA OBRIGATÓRIA!
      .select();

    if (error) return res.status(400).json({ erro: error.message });

    // 3. O Arquivista: Verifica se algum registro foi realmente encontrado
    if (data.length === 0) {
      return res.status(404).json({
        erro: `Produto com ID ${id} não encontrado para atualização!`
      });
    }

    return res.status(200).json({
      mensagem: 'Produto atualizado por completo (PUT)!',
      produto: data[0]
    });
  } catch (err) {
    return res.status(500).json({ erro: 'Erro interno no servidor.' });
  }
});

// ----------------------------------------------------------------------------
// [U] UPDATE PARCIAL (PATCH) - Altera apenas os campos enviados no JSON
// ----------------------------------------------------------------------------
app.patch('/api/entregas/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const camposParaAtualizar = req.body;

    if (isNaN(Number(id))) {
      return res.status(400).json({ erro: 'ID inválido.' });
    }
    if (!camposParaAtualizar || Object.keys(camposParaAtualizar).length === 0) {
      return res.status(400).json({ erro: 'Envie ao menos um campo no corpo da requisição.' });
    }

    const { data, error } = await supabase
      .from('entregas')
      .update(camposParaAtualizar)
      .eq('id', id) // TRAVA DE SEGURANÇA OBRIGATÓRIA!
      .select();

    if (error) return res.status(400).json({ erro: error.message });

    if (data.length === 0) {
      return res.status(404).json({ erro: `Produto ID ${id} não encontrado.` });
    }

    return res.status(200).json({
      mensagem: 'Produto retocado com sucesso (PATCH)!',
      produto: data[0]
    });
  } catch (err) {
    return res.status(500).json({ erro: 'Erro interno no servidor.' });
  }
});

// ----------------------------------------------------------------------------
// [D] DELETE CIRÚRGICO - Remove permanentemente apenas o ID especificado
// ----------------------------------------------------------------------------
app.delete('/api/entregas/:id', async (req, res) => {
  try {
    const { id } = req.params; // Captura o ID da URL

    if (isNaN(Number(id))) {
      return res.status(400).json({ erro: 'O ID deve ser um número válido.' });
    }

    // Executa exclusão garantindo que afete APENAS o ID correto
    const { data, error } = await supabase
      .from('entregas')
      .delete()
      .eq('id', id) // SEM ISSO, APAGARIA A TABELA INTEIRA!
      .select();    // Retorna a linha apagada para sabermos se ela existia

    if (error) return res.status(400).json({ erro: error.message });

    // Se data vier vazio, o ID não existia no banco
    if (data.length === 0) {
      return res.status(404).json({
        erro: `Produto com ID ${id} não encontrado para exclusão!`
      });
    }

    return res.status(200).json({
      mensagem: 'Produto excluído permanentemente com sucesso!',
      produto_apagado: data[0]
    });
  } catch (err) {
    return res.status(500).json({ erro: 'Falha interna ao excluir produto.' });
  }
});

// ----------------------------------------------------------------------------
// [D-SOFT] BÔNUS ARQUITETURAL: SOFT DELETE (Exclusão Lógica)
// Em sistemas reais, desativamos o registro para preservar histórico de vendas!
// ----------------------------------------------------------------------------
app.patch('/api/entregas/:id/desativar', async (req, res) => {
  try {
    const { id } = req.params;

    const { data, error } = await supabase
      .from('entregas')
      .update({ entregue: true })
      .eq('id', id)
      .select();

    if (error) return res.status(400).json({ erro: error.message });
    if (data.length === 0) return res.status(404).json({ erro: 'Produto não encontrado.' });

    return res.status(200).json({
      mensagem: 'Produto arquivado (Soft Delete) com sucesso!',
      produto: data[0]
    });
  } catch (err) {
    return res.status(500).json({ erro: 'Erro interno no Soft Delete.' });
  }
});

app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});