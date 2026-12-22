# Conteúdo do site: fotos, horários, Instagram, equipe e depoimentos

O site já tem os espaços. Cada um **só aparece quando há conteúdo**; nada é inventado.

## O que mandar

| Item        | O que enviar                                                                              |
| ----------- | ----------------------------------------------------------------------------------------- |
| Fotos       | 8 a 15, na horizontal, da estrutura, piscina e aulas, com uma frase dizendo o que aparece |
| Horários    | Abertura e fechamento de cada dia, inclusive sábado e domingo                             |
| Instagram   | O usuário (ex.: `nomedaacademia`)                                                         |
| Equipe      | Nome, especialidade e, se quiser, foto de cada profissional                               |
| Depoimentos | Texto e nome de quem falou, com autorização                                               |

## Autorização

Só publique foto, nome ou depoimento de quem autorizou. Para menores de idade, a autorização é dos pais ou
responsáveis, por escrito.

## Para quem edita o código

Os dados ficam em `src/lib/conteudo-da-academia.ts` e as fotos em `public/fotos/` (até 600 KB cada, de preferência
`.webp` ou `.jpg` com 1600 px de largura). Remova os dados de localização (EXIF) antes de publicar. `bun run test`
confere se os arquivos citados existem e se horários e Instagram estão no formato certo.
