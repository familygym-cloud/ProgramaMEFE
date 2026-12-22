import { Link, useRouterState } from "@tanstack/react-router";
import { contatoDaAcademia, destinoFaleConosco, linksComoChegar } from "@/lib/site";
import { botaoMarca } from "./botoes";
import { ComoChegar } from "./ComoChegar";
import { FaleConosco } from "./FaleConosco";
import { useSessao } from "./sessao";

/**
 * Barra de ação do celular, colada no rodapé da tela enquanto a pessoa rola. Para o visitante:
 * "Matricule-se" e "Fale conosco". Para quem já entrou, ou já está no formulário de matrícula:
 * "Como chegar" e "Fale conosco". Só aparece em telas pequenas (`md:hidden`) e nas páginas públicas.
 *
 * Fica por último no fluxo da página e é `sticky`: acompanha a rolagem e, no fim da página, assenta
 * depois do rodapé em vez de cobri-lo, sem precisar reservar altura. O `z-40` fica abaixo do
 * cabeçalho e do menu do celular (`z-50`) e das janelas (`z-50`, que vêm depois no DOM).
 */
export function BarraDeContatoMobile() {
  const { logado } = useSessao();
  const caminho = useRouterState({ select: (s) => s.location.pathname });
  const matricular = !logado && caminho !== "/comece";
  const temContato =
    destinoFaleConosco(contatoDaAcademia) !== null ||
    linksComoChegar(contatoDaAcademia.endereco).length > 0;
  if (!matricular && !temContato) return null;

  return (
    <aside
      aria-label="Contato rápido"
      className="sticky bottom-0 z-40 border-t border-foreground/10 bg-background/90 px-4 pt-2 backdrop-blur pb-seguro md:hidden print:hidden"
    >
      <div className="mx-auto flex max-w-md gap-3">
        {matricular ? (
          <Link to="/comece" className={botaoMarca("primario", "md", "flex-1 px-3")}>
            Matricule-se
          </Link>
        ) : (
          <ComoChegar variante="secundario" tamanho="md" className="flex-1 px-3" />
        )}
        <FaleConosco
          variante={matricular ? "secundario" : "primario"}
          tamanho="md"
          className="flex-1 px-3"
        />
      </div>
    </aside>
  );
}
