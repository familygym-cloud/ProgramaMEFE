import { conteudoDaAcademia, type ConteudoDaAcademia } from "@/lib/conteudo-da-academia";
import { CabecalhoSecao, Secao } from "./SecaoSite";

// Fotos, equipe e depoimentos. Sem conteúdo cadastrado, nenhuma das seções aparece.

export function SecaoFotos({ fotos = conteudoDaAcademia.fotos }: Partial<ConteudoDaAcademia>) {
  if (fotos.length === 0) return null;
  return (
    <Secao id="fotos">
      <CabecalhoSecao eyebrow="Por dentro" titulo="Conheça a academia" />
      <ul className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {fotos.map((f) => (
          <li key={f.arquivo}>
            <img
              src={`/fotos/${f.arquivo}`}
              alt={f.descricao}
              loading="lazy"
              decoding="async"
              className="aspect-[4/3] w-full rounded-2xl border border-foreground/10 object-cover"
            />
          </li>
        ))}
      </ul>
    </Secao>
  );
}

export function SecaoEquipe({ equipe = conteudoDaAcademia.equipe }: Partial<ConteudoDaAcademia>) {
  if (equipe.length === 0) return null;
  return (
    <Secao id="equipe">
      <CabecalhoSecao eyebrow="Quem acompanha você" titulo="Nossa equipe" />
      <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {equipe.map((p) => (
          <li key={p.nome} className="rounded-2xl border border-foreground/10 bg-card p-5">
            {p.foto ? (
              <img
                src={`/fotos/${p.foto}`}
                alt=""
                loading="lazy"
                decoding="async"
                className="mb-4 aspect-square w-full rounded-xl object-cover"
              />
            ) : null}
            <h3 className="font-semibold">{p.nome}</h3>
            <p className="text-sm text-muted-foreground">{p.especialidade}</p>
          </li>
        ))}
      </ul>
    </Secao>
  );
}

export function SecaoDepoimentos({
  depoimentos = conteudoDaAcademia.depoimentos,
}: Partial<ConteudoDaAcademia>) {
  if (depoimentos.length === 0) return null;
  return (
    <Secao id="depoimentos">
      <CabecalhoSecao eyebrow="Quem treina aqui" titulo="O que dizem os alunos" />
      <ul className="mt-10 grid gap-4 md:grid-cols-3">
        {depoimentos.map((d) => (
          <li key={d.nome} className="rounded-2xl border border-foreground/10 bg-card p-6">
            <figure className="space-y-4">
              <blockquote className="text-base text-pretty">“{d.texto}”</blockquote>
              <figcaption className="text-sm font-semibold text-muted-foreground">
                {d.nome}
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </Secao>
  );
}
