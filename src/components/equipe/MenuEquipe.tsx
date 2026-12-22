import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { LogOut } from "lucide-react";
import { CLASSE_CHIP, FERRAMENTAS } from "@/components/equipe/ferramentas";
import { useSair } from "@/components/relatorios/useSair";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { PAPEIS_DA_EQUIPE, podeAcessar, ROTULO_PAPEL } from "@/lib/papeis";
import { papeisDoUsuario } from "@/lib/staff";

/**
 * Menu das telas da equipe, o mesmo para todos os perfis: só aparece o que a pessoa pode abrir, e a
 * tela atual fica destacada. Aluno (sem papel de equipe) não vê nada.
 */
export function MenuEquipe() {
  const sair = useSair();
  const { data: papeis } = useQuery({
    queryKey: ["meus-papeis"],
    queryFn: async (): Promise<string[]> => {
      const { data } = await supabase.auth.getUser();
      return data.user ? papeisDoUsuario(supabase, data.user.id) : [];
    },
    staleTime: 5 * 60_000,
  });
  const papel = PAPEIS_DA_EQUIPE.find((p) => papeis?.includes(p));
  if (!papeis || !papel) return null;

  return (
    <div className="border-b border-brand-yellow/20 bg-brand-black print:hidden">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2 sm:px-6">
        <span className="text-[0.65rem] font-bold uppercase tracking-[0.3em] text-brand-yellow">
          Equipe · {ROTULO_PAPEL[papel]}
        </span>
        <Button
          type="button"
          onClick={() => void sair()}
          variant="outline"
          size="sm"
          className={`${CLASSE_CHIP} ml-auto`}
        >
          <LogOut className="size-3.5" aria-hidden /> Sair
        </Button>
        <nav
          aria-label="Menu da equipe"
          className="sem-barra-rolagem -mx-4 flex w-[calc(100%+2rem)] gap-2 overflow-x-auto px-4 pb-0.5 sm:mx-0 sm:w-full sm:flex-wrap sm:overflow-visible sm:px-0"
        >
          {FERRAMENTAS.filter((f) => podeAcessar(papeis, f.area)).map(({ to, rotulo, Icone }) => (
            <Button key={to} asChild variant="outline" size="sm" className={CLASSE_CHIP}>
              <Link
                to={to}
                activeProps={{
                  "aria-current": "page",
                  className: "!bg-brand-yellow !text-brand-black",
                }}
              >
                <Icone className="size-3.5" aria-hidden /> {rotulo}
              </Link>
            </Button>
          ))}
        </nav>
      </div>
    </div>
  );
}
