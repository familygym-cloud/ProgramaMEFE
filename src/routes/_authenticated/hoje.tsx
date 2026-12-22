import { useMemo, useState, type ReactNode } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Check, Loader2, MessageCircle, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { listarAulas } from "@/lib/aulas.functions";
import { diasDeAtraso, linkDeCobranca } from "@/lib/cobranca";
import { hojeBrasilia } from "@/lib/datas";
import { traduzErroServidor } from "@/lib/erros-servidor";
import { montarHoje } from "@/lib/hoje";
import { mensagemParaInteressado, TIPOS_DE_PEDIDO } from "@/lib/interessados";
import { atualizarInteressado, listarInteressados } from "@/lib/interessados.functions";
import { METODOS_PAGAMENTO, type MetodoPagamento } from "@/lib/pagamentos";
import {
  definirPagamento,
  listarFinanceiro,
  type PagamentoFinanceiro,
} from "@/lib/pagamentos.functions";
import { mensagemDeRenovacao, mensagemParaSumido } from "@/lib/retencao";
import { listarRetencao } from "@/lib/retencao.functions";
import { linkWhatsapp, normalizarTelefoneBR } from "@/lib/site";

export const Route = createFileRoute("/_authenticated/hoje")({
  head: () => ({
    meta: [{ title: "Hoje | Academia Family Gym" }, { name: "robots", content: "noindex" }],
  }),
  component: Hoje,
});

/** Quantas atrasadas cabem aqui antes de mandar para o Financeiro. */
const MAXIMO_DE_ATRASADAS = 10;
const MAXIMO_DE_SUMIDOS = 10;

const moeda = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dataBR = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString("pt-BR");

function Secao({
  titulo,
  total,
  carregando,
  erro,
  vazio,
  children,
}: {
  titulo: string;
  total: number;
  carregando: boolean;
  erro: Error | null;
  vazio: string;
  children: ReactNode;
}) {
  return (
    <section aria-label={titulo} className="rounded-2xl border border-border bg-card p-5">
      <h2 className="flex items-center justify-between gap-3 text-lg font-semibold">
        {titulo}
        {carregando || erro ? null : (
          <span className="rounded-full bg-foreground/10 px-3 py-0.5 font-sans text-sm tabular-nums">
            {total}
          </span>
        )}
      </h2>
      {carregando ? (
        <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden /> Carregando...
        </p>
      ) : erro ? (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {traduzErroServidor(erro)}
        </p>
      ) : total === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">{vazio}</p>
      ) : (
        <div className="mt-3">{children}</div>
      )}
    </section>
  );
}

function LinhaDeContato({
  nome,
  detalhe,
  telefone,
  mensagem,
}: {
  nome: string;
  detalhe: string;
  telefone: string | null;
  mensagem: string;
}) {
  const numero = normalizarTelefoneBR(telefone ?? "");
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 border-t border-border py-3">
      <p>
        <span className="font-medium">{nome}</span>
        <span className="block text-sm text-muted-foreground">{detalhe}</span>
      </p>
      {numero ? (
        <Button asChild size="sm" variant="outline" className="min-h-11 gap-2 rounded-full">
          <a
            href={linkWhatsapp(numero, mensagem)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Chamar ${nome} no WhatsApp (abre em outra aba)`}
          >
            <MessageCircle className="size-4" aria-hidden /> Chamar
          </a>
        </Button>
      ) : (
        <span className="text-xs text-muted-foreground">sem telefone</span>
      )}
    </li>
  );
}

function LinhaDeCobranca({
  p,
  hoje,
  ocupado,
  aoPagar,
}: {
  p: PagamentoFinanceiro;
  hoje: string;
  ocupado: boolean;
  aoPagar: (metodo: MetodoPagamento) => void;
}) {
  const [metodo, setMetodo] = useState<MetodoPagamento>("Pix");
  const atraso = diasDeAtraso(p.vencimento, hoje);
  const lembrete = linkDeCobranca(
    {
      nome: p.alunoNome,
      referencia: p.referencia,
      valor: p.valor,
      vencimento: p.vencimento,
      telefone: p.telefone,
    },
    hoje,
  );
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 border-t border-border py-3">
      <div className="min-w-0">
        <p className="font-medium">{p.alunoNome}</p>
        <p className="text-sm text-muted-foreground">
          {moeda(p.valor)} · {p.referencia}
          {atraso > 0
            ? ` · venceu em ${dataBR(p.vencimento)} (${atraso} ${atraso === 1 ? "dia" : "dias"})`
            : ""}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {lembrete ? (
          <Button asChild size="sm" variant="outline" className="min-h-11 gap-2 rounded-full">
            <a
              href={lembrete}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Lembrar ${p.alunoNome} pelo WhatsApp (abre em outra aba)`}
            >
              <MessageCircle className="size-4" aria-hidden /> Lembrar
            </a>
          </Button>
        ) : (
          <span className="text-xs text-muted-foreground">sem telefone</span>
        )}
        <select
          aria-label={`Forma de pagamento de ${p.alunoNome}`}
          value={metodo}
          onChange={(e) => setMetodo(e.target.value as MetodoPagamento)}
          className="min-h-11 rounded-full border border-input bg-background px-3 text-sm"
        >
          {METODOS_PAGAMENTO.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
        <Button
          type="button"
          size="sm"
          disabled={ocupado}
          onClick={() => aoPagar(metodo)}
          aria-label={`Marcar como paga a parcela de ${p.alunoNome}`}
          className="min-h-11 gap-2 rounded-full"
        >
          <Check className="size-4" aria-hidden /> Marcar pago
        </Button>
      </div>
    </li>
  );
}

function Hoje() {
  const cliente = useQueryClient();
  const hoje = hojeBrasilia();
  const buscarParcelas = useServerFn(listarFinanceiro);
  const buscarAulas = useServerFn(listarAulas);
  const buscarPedidos = useServerFn(listarInteressados);
  const buscarRetencao = useServerFn(listarRetencao);
  const pagar = useServerFn(definirPagamento);
  const mudarPedido = useServerFn(atualizarInteressado);

  const parcelas = useQuery({ queryKey: ["financeiro"], queryFn: () => buscarParcelas() });
  const aulas = useQuery({ queryKey: ["aulas-de-hoje"], queryFn: () => buscarAulas() });
  const pedidos = useQuery({ queryKey: ["interessados"], queryFn: () => buscarPedidos() });
  const retencao = useQuery({ queryKey: ["retencao"], queryFn: () => buscarRetencao() });
  const sumidos = retencao.data?.sumidos ?? [];
  const contratos = retencao.data?.contratos ?? [];

  const dia = useMemo(
    () =>
      montarHoje(
        {
          parcelas: parcelas.data ?? [],
          aulas: aulas.data?.aulas ?? [],
          pedidos: pedidos.data ?? [],
        },
        hoje,
      ),
    [parcelas.data, aulas.data, pedidos.data, hoje],
  );

  const baixa = useMutation({
    mutationFn: (v: { id: string; metodo: MetodoPagamento }) =>
      pagar({ data: { id: v.id, pago: true, metodo: v.metodo } }),
    onSuccess: (r) => {
      if (r.alterada) toast.success("Pagamento registrado.");
      else toast.info("Esta parcela já estava paga. A lista foi atualizada.");
    },
    onError: (e: Error) => toast.error(traduzErroServidor(e)),
    onSettled: () => {
      void cliente.invalidateQueries({ queryKey: ["financeiro"] });
      void cliente.invalidateQueries({ queryKey: ["pagamentos"] });
    },
  });

  const contatado = useMutation({
    mutationFn: (id: string) => mudarPedido({ data: { id, status: "contatado" } }),
    onSuccess: () => toast.success("Pedido marcado como contatado."),
    onError: (e: Error) => toast.error(traduzErroServidor(e)),
    onSettled: () => void cliente.invalidateQueries({ queryKey: ["interessados"] }),
  });

  const cobrancas = (lista: PagamentoFinanceiro[]) => (
    <ul>
      {lista.map((p) => (
        <LinhaDeCobranca
          key={p.id}
          p={p}
          hoje={hoje}
          ocupado={baixa.isPending}
          aoPagar={(metodo) => baixa.mutate({ id: p.id, metodo })}
        />
      ))}
    </ul>
  );

  return (
    <main className="mx-auto max-w-5xl space-y-5 px-4 py-6">
      <header>
        <h1 className="text-2xl font-semibold md:text-3xl">Hoje</h1>
        <p className="text-sm text-muted-foreground">
          {new Date(`${hoje}T00:00:00`).toLocaleDateString("pt-BR", {
            weekday: "long",
            day: "numeric",
            month: "long",
          })}
        </p>
      </header>

      <Secao
        titulo="Vencem hoje"
        total={dia.vencemHoje.length}
        carregando={parcelas.isLoading}
        erro={parcelas.error}
        vazio="Nenhuma parcela vence hoje."
      >
        {cobrancas(dia.vencemHoje)}
      </Secao>

      <Secao
        titulo="Em atraso"
        total={dia.atrasadas.length}
        carregando={parcelas.isLoading}
        erro={parcelas.error}
        vazio="Ninguém em atraso."
      >
        {cobrancas(dia.atrasadas.slice(0, MAXIMO_DE_ATRASADAS))}
        {dia.atrasadas.length > MAXIMO_DE_ATRASADAS ? (
          <p className="pt-2 text-sm">
            Aqui estão as {MAXIMO_DE_ATRASADAS} mais antigas.{" "}
            <Link to="/financeiro" className="font-semibold underline underline-offset-4">
              Ver todas no Financeiro
            </Link>
          </p>
        ) : null}
      </Secao>

      <Secao
        titulo="Aulas de hoje"
        total={dia.aulas.length}
        carregando={aulas.isLoading}
        erro={aulas.error}
        vazio="Nenhuma aula cadastrada para hoje."
      >
        <ul>
          {dia.aulas.map((a) => (
            <li
              key={a.id}
              className="flex flex-wrap items-center justify-between gap-3 border-t border-border py-3"
            >
              <p>
                <span className="font-semibold tabular-nums">{a.horario}</span> · {a.modalidade}
                <span className="block text-sm text-muted-foreground">
                  {a.professor || "Sem professor"} · {a.presentes.length} de {a.vagas} presentes
                </span>
              </p>
              <Button asChild size="sm" variant="outline" className="min-h-11 rounded-full">
                <Link to="/aulas">Abrir aulas</Link>
              </Button>
            </li>
          ))}
        </ul>
      </Secao>

      <Secao
        titulo="Pedidos do site sem contato"
        total={dia.pedidos.length}
        carregando={pedidos.isLoading}
        erro={pedidos.error}
        vazio="Nenhum pedido esperando resposta."
      >
        <ul>
          {dia.pedidos.map((i) => {
            const telefone = normalizarTelefoneBR(i.telefone);
            return (
              <li
                key={i.id}
                className="flex flex-wrap items-center justify-between gap-3 border-t border-border py-3"
              >
                <p>
                  <span className="font-medium">{i.nome}</span>
                  <span className="block text-sm text-muted-foreground">
                    {TIPOS_DE_PEDIDO.find((t) => t.valor === i.tipo)?.rotulo} · {i.interesse}
                  </span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {telefone ? (
                    <Button asChild size="sm" className="min-h-11 gap-2 rounded-full">
                      <a
                        href={linkWhatsapp(telefone, mensagemParaInteressado(i.nome, i.tipo))}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Chamar ${i.nome} no WhatsApp (abre em outra aba)`}
                      >
                        <MessageCircle className="size-4" aria-hidden /> Chamar
                      </a>
                    </Button>
                  ) : null}
                  <Button
                    asChild
                    size="sm"
                    variant="outline"
                    className="min-h-11 gap-2 rounded-full"
                  >
                    <Link
                      to="/alunos"
                      search={{
                        novo: true,
                        nome: i.nome,
                        telefone: i.telefone,
                        interesse: i.interesse,
                        interessado: i.id,
                        ...(i.email ? { email: i.email } : {}),
                      }}
                    >
                      <UserPlus className="size-4" aria-hidden /> Cadastrar
                      <span className="sr-only"> {i.nome}</span>
                    </Link>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={contatado.isPending}
                    onClick={() => contatado.mutate(i.id)}
                    aria-label={`Marcar ${i.nome} como contatado`}
                    className="min-h-11 rounded-full"
                  >
                    Já falei
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      </Secao>

      <Secao
        titulo="Contratos terminando"
        total={contratos.length}
        carregando={retencao.isLoading}
        erro={retencao.error}
        vazio="Nenhum contrato terminando nos próximos 30 dias."
      >
        <ul>
          {contratos.map((c) => (
            <LinhaDeContato
              key={c.alunoId}
              nome={c.nome}
              detalhe={`Última de ${c.parcelas} parcelas ${c.diasRestantes < 0 ? "venceu" : "vence"} em ${dataBR(c.ultimoVencimento)}`}
              telefone={c.telefone}
              mensagem={mensagemDeRenovacao(c.nome)}
            />
          ))}
        </ul>
      </Secao>

      <Secao
        titulo="Alunos sumidos"
        total={sumidos.length}
        carregando={retencao.isLoading}
        erro={retencao.error}
        vazio="Ninguém sumido entre quem tem presença registrada."
      >
        <ul>
          {sumidos.slice(0, MAXIMO_DE_SUMIDOS).map((s) => (
            <LinhaDeContato
              key={s.alunoId}
              nome={s.nome}
              detalhe={`Sem treinar há ${s.dias} dias (última vez em ${dataBR(s.ultimoDia)})`}
              telefone={s.telefone}
              mensagem={mensagemParaSumido(s.nome)}
            />
          ))}
        </ul>
        {sumidos.length > MAXIMO_DE_SUMIDOS ? (
          <p className="pt-2 text-sm text-muted-foreground">
            Mostrando os {MAXIMO_DE_SUMIDOS} que pararam há menos tempo.
          </p>
        ) : null}
      </Secao>
    </main>
  );
}
