const db = require('./database');

/**
 * Salva um gasto no banco de dados
 */
function saveExpense(amount, category, description) {
  return db.run(
    `INSERT INTO expenses (amount, category, description) VALUES (?, ?, ?)`,
    [amount, category || 'Geral', description || '']
  );
}

/**
 * Retorna os gastos de hoje
 */
function getDailySummary() {
  const byCategory = db.all(`
    SELECT category, SUM(amount) as total, COUNT(*) as count
    FROM expenses
    WHERE date = date('now', 'localtime')
    GROUP BY category
    ORDER BY total DESC
  `);

  const row = db.get(`
    SELECT SUM(amount) as total FROM expenses
    WHERE date = date('now', 'localtime')
  `);

  return { byCategory, total: row?.total || 0 };
}

/**
 * Retorna os gastos do mês atual
 */
function getMonthlySummary() {
  const byCategory = db.all(`
    SELECT category, SUM(amount) as total, COUNT(*) as count
    FROM expenses
    WHERE strftime('%Y-%m', date) = strftime('%Y-%m', 'now', 'localtime')
    GROUP BY category
    ORDER BY total DESC
  `);

  const row = db.get(`
    SELECT SUM(amount) as total FROM expenses
    WHERE strftime('%Y-%m', date) = strftime('%Y-%m', 'now', 'localtime')
  `);

  return { byCategory, total: row?.total || 0 };
}

/**
 * Formata o resumo diário como texto para WhatsApp
 */
function formatDailySummary() {
  const { byCategory, total } = getDailySummary();

  if (!total || total === 0) {
    return '📭 Nenhum gasto registrado hoje ainda.';
  }

  let msg = `📊 *Gastos de hoje:*\n\n`;
  byCategory.forEach(row => {
    msg += `• ${row.category}: *R$${Number(row.total).toFixed(2)}* (${row.count}x)\n`;
  });
  msg += `\n💰 *Total: R$${Number(total).toFixed(2)}*`;
  return msg;
}

/**
 * Formata o resumo mensal como texto para WhatsApp
 */
function formatMonthlySummary() {
  const { byCategory, total } = getMonthlySummary();

  if (!total || total === 0) {
    return '📭 Nenhum gasto registrado este mês ainda.';
  }

  const now = new Date();
  const months = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

  let msg = `📊 *Gastos de ${months[now.getMonth()]}:*\n\n`;
  byCategory.forEach(row => {
    msg += `• ${row.category}: *R$${Number(row.total).toFixed(2)}* (${row.count}x)\n`;
  });
  msg += `\n💰 *Total: R$${Number(total).toFixed(2)}*`;
  return msg;
}

module.exports = {
  saveExpense,
  getDailySummary,
  getMonthlySummary,
  formatDailySummary,
  formatMonthlySummary,
};
