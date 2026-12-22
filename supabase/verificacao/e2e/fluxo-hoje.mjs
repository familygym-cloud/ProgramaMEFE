#!/usr/bin/env node
// Roteiro da tela Hoje como RECEPÇÃO: vê o que vence, o atraso, a aula e o pedido do dia, dá baixa e
// marca o contato. Os dados são gravados no Supabase de mentira por este próprio roteiro.
import { abrirContextoLogado, SITE } from "./sessao.mjs";

async function banco(caminho, linhas) {
  const r = await fetch(`http://127.0.0.1:54321/rest/v1/${caminho}`, {
    method: linhas ? "POST" : "GET",
    headers: {
      apikey: "sb_secret_teste",
      authorization: "Bearer sb_secret_teste",
      "content-type": "application/json",
      prefer: "return=representation",
    },
    body: linhas ? JSON.stringify(linhas) : undefined,
  });
  if (!r.ok) throw new Error(`o banco de mentira respondeu ${r.status}`);
  return r.json();
}

// O dia é o de Brasília, como no sistema.
const dia = (deslocamento = 0) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(
    new Date(Date.now() + deslocamento * 86_400_000),
  );
const uuid = (n) => `eeeeeeee-0000-4000-8000-${String(n).padStart(12, "0")}`;
const aluno = (n, nome) => ({
  id: uuid(n),
  nome,
  plano: "Plano Terrestre",
  status: "Ativo",
  turno: "Manhã",
  telefone: "(11) 98888-000" + n,
});
const parcela = (n, alunoN, vencimento) => ({
  id: uuid(100 + n),
  aluno_id: uuid(alunoN),
  referencia: "Teste",
  valor: 123.45,
  parcela: 1,
  total_parcelas: 1,
  vencimento,
  status: "Pendente",
  pago_em: null,
  metodo: "Pix",
});

await banco("alunos", [
  aluno(1, "Vera Hoje"),
  aluno(2, "Ivo Atraso"),
  aluno(3, "Nina Sumida"),
  aluno(4, "Caio Contrato"),
]);
await banco("acessos", [
  { id: uuid(300), aluno_id: uuid(3), momento: `${dia(-20)}T12:00:00Z`, dia: dia(-20) },
]);
await banco("pagamentos", [{ ...parcela(3, 4, dia(12)), parcela: 6, total_parcelas: 6 }]);
await banco("pagamentos", [parcela(1, 1, dia()), parcela(2, 2, dia(-9))]);
await banco("aulas", [
  { data: dia(), horario: "07:00", modalidade: "Natação", professor: "Teste", vagas: 12 },
]);
await banco("interessados", [
  {
    id: uuid(200),
    nome: "Lia Pedido",
    telefone: "(11) 97777-0001",
    tipo: "visita",
    interesse: "Natação",
    status: "novo",
    criado_em: `${dia(-1)}T10:00:00Z`,
  },
]);

const { navegador, contexto } = await abrirContextoLogado({ email: "recepcao@exemplo.com" });
const p = await contexto.newPage();
const erros = [];
p.on("pageerror", (e) => erros.push(String(e).slice(0, 200)));

let falhas = 0;
async function passo(nome, fn) {
  try {
    await fn();
    console.log(`ok    ${nome}`);
  } catch (e) {
    falhas++;
    console.log(`FALHA ${nome} :: ${String(e.message).split("\n")[0].slice(0, 220)}`);
  }
}
const secao = (nome) => p.getByRole("region", { name: nome });
const ver = (onde, texto) =>
  onde.getByText(texto, { exact: false }).first().waitFor({ timeout: 8000 });

await p.goto(`${SITE}/hoje`);

await passo("mostra cada assunto na sua seção", async () => {
  await ver(secao("Vencem hoje"), "Vera Hoje");
  await ver(secao("Em atraso"), "9 dias");
  await ver(secao("Aulas de hoje"), "Natação");
  await ver(secao("Pedidos do site sem contato"), "Lia Pedido");
});

await passo("aponta quem sumiu e o contrato que está acabando", async () => {
  await ver(secao("Alunos sumidos"), "Sem treinar há 20 dias");
  await ver(secao("Contratos terminando"), "Caio Contrato");
  await secao("Alunos sumidos")
    .getByRole("link", { name: /Chamar Nina Sumida no WhatsApp/ })
    .waitFor();
});

await passo("dá baixa na parcela que vence hoje", async () => {
  await p.getByRole("button", { name: "Marcar como paga a parcela de Vera Hoje" }).click();
  await ver(secao("Vencem hoje"), "Nenhuma parcela vence hoje.");
  const [linha] = await banco(`pagamentos?id=eq.${uuid(101)}`);
  if (linha.status !== "Pago") throw new Error("a parcela não ficou paga");
});

await passo("marca o pedido como contatado e ele sai da lista", async () => {
  await p.getByRole("button", { name: "Marcar Lia Pedido como contatado" }).click();
  await ver(secao("Pedidos do site sem contato"), "Nenhum pedido esperando resposta.");
});

if (erros.length) {
  falhas++;
  console.log("FALHA erros de JavaScript na página:", erros.slice(0, 3));
}
await navegador.close();
process.exit(falhas ? 1 : 0);
