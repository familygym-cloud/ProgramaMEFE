#!/usr/bin/env bash
# Teste de ponta a ponta do site PUBLICADO (o mesmo pacote que vai para a Cloudflare), sem internet:
# constrói o site apontando para um Supabase de mentira, sobe o servidor de produção local (wrangler dev)
# e abre as telas da equipe e o diagnóstico em vários cenários de configuração errada.
#
#   supabase/verificacao/e2e/executar.sh
#   E2E_SO=financeiro supabase/verificacao/e2e/executar.sh   # só esse cenário (telas, alunos, financeiro, diagnostico)
#
# Precisa do Playwright (npm i -g playwright). Não toca em nenhum banco nem serviço real.
set -uo pipefail
cd "$(dirname "$0")/../../.."
FALSO=supabase/verificacao/e2e/supabase-falso.mjs
FUMACA=supabase/verificacao/e2e/fumaca.mjs
SITE=http://127.0.0.1:8787
FALHAS=0

# Matar só quem escuta a porta deixa para trás os "pais" do wrangler (bunx, node) e o workerd, que se
# acumulam a cada cenário e sobrecarregam a máquina. Os colchetes evitam casar com este próprio comando.
parar() {
  for porta in 54321 8787; do kill $(lsof -ti:$porta) 2>/dev/null; done
  pkill -f "[w]rangler dev --config .output/server/wrangler.json" 2>/dev/null
  pkill -f "[w]orkerd serve" 2>/dev/null
  return 0
}
trap parar EXIT

# Sem E2E_SO roda tudo; com E2E_SO=alunos,financeiro roda só esses cenários (útil ao mexer numa tela).
quero() { [ -z "${E2E_SO:-}" ] || [[ ",${E2E_SO}," == *",$1,"* ]]; }

echo "== construindo o site (aponta para o Supabase de mentira)"
VITE_SUPABASE_URL=http://127.0.0.1:54321 VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_teste \
  VITE_SITE_URL=$SITE bun run build >/tmp/e2e-build.log 2>&1 || { tail -20 /tmp/e2e-build.log; exit 1; }

conferir_log() { # o erro do servidor tem de deixar uma linha nos logs, sem chave nem e-mail
  local trecho
  trecho=$(grep -A14 "\[servidor\]" /tmp/e2e-worker.log)
  if ! echo "$trecho" | grep -q "falha em função do servidor"; then
    echo "FALHA o erro do servidor não apareceu nos logs"; FALHAS=$((FALHAS + 1)); return
  fi
  if echo "$trecho" | grep -q -E "sb_secret_teste|sb_publishable_teste|gestor@exemplo.com"; then
    echo "FALHA o log do servidor vazou chave ou e-mail"; FALHAS=$((FALHAS + 1)); return
  fi
  echo "ok    a falha ficou nos logs ($(echo "$trecho" | grep -o -m1 "funcao: '[A-Za-z]*'")), sem chave nem e-mail"
}

subir() { # $1 = variáveis do Supabase falso, $2 = variáveis do servidor
  parar; sleep 2
  env $1 node $FALSO >/tmp/e2e-falso.log 2>&1 &
  # A data de compatibilidade do build é a de hoje; o workerd local pode ser mais antigo.
  WRANGLER_SEND_METRICS=false bunx wrangler dev --config .output/server/wrangler.json \
    --compatibility-date "${E2E_COMPAT_DATE:-2026-10-08}" --port 8787 --ip 127.0.0.1 $2 >/tmp/e2e-worker.log 2>&1 &
  for _ in $(seq 1 60); do curl -s -m 2 $SITE/api/v1/saude >/dev/null && return 0; sleep 1; done
  echo "o servidor local não subiu"; tail -20 /tmp/e2e-worker.log; exit 1
}

verificar() { # $1 = título, resto = argumentos de fumaca.mjs
  local titulo="$1"; shift
  echo "== $titulo"
  node $FUMACA "$@" || FALHAS=$((FALHAS + 1))
}

CHAVES="--var SUPABASE_SERVICE_ROLE_KEY:sb_secret_teste --var STAFF_BOOTSTRAP_EMAIL:gestor@exemplo.com"
TELAS="/dashboard,/dashboard?aba=aulas,/dashboard?aba=treinos,/dashboard?aba=captacao,/dashboard?aba=catraca,/dashboard?aba=seguranca,/vinculos,/dados-pessoais,/interessados,/integracoes,/financeiro,/aulas,/termos,/planos,/prescricao-treinos,/registrar-avaliacao,/formularios-mefe,/diagnostico,/alunos,/hoje"

if quero telas; then
  subir "CHAVE_SECRETA=sb_secret_teste PAPEIS=staff" "$CHAVES"
  verificar "equipe (gestão): todas as telas carregam" --rotas "$TELAS"
fi

if quero alunos; then
  subir "CHAVE_SECRETA=sb_secret_teste PAPEIS=recepcao" "$CHAVES"
  echo "== recepção: cadastro de alunos (cadastrar, importar, inativar, buscar)"
  node supabase/verificacao/e2e/fluxo-alunos.mjs || FALHAS=$((FALHAS + 1))
fi

if quero financeiro; then
  DADOS_FINANCEIRO=$(node supabase/verificacao/e2e/dados-financeiro.mjs)
  subir "CHAVE_SECRETA=sb_secret_teste PAPEIS=recepcao DADOS=$DADOS_FINANCEIRO" "$CHAVES"
  echo "== recepção: financeiro (gerar mensalidades do mês, lançar parcelas, recusar repetição)"
  node supabase/verificacao/e2e/fluxo-financeiro.mjs || FALHAS=$((FALHAS + 1))
  echo "== recepção: financeiro (editar e excluir parcelas, em lote, sem tocar nas pagas)"
  node supabase/verificacao/e2e/fluxo-correcoes.mjs || FALHAS=$((FALHAS + 1))
  echo "== recepção: recibo de pagamento (conteúdo, impressão em uma folha, parcela em aberto, id inválido)"
  node supabase/verificacao/e2e/fluxo-recibo.mjs || FALHAS=$((FALHAS + 1))
fi

if quero hoje; then
  subir "CHAVE_SECRETA=sb_secret_teste PAPEIS=recepcao" "$CHAVES"
  echo "== recepção: tela Hoje (vencimentos, atrasos, aulas e pedidos do site)"
  node supabase/verificacao/e2e/fluxo-hoje.mjs || FALHAS=$((FALHAS + 1))
fi

if quero diagnostico; then
  subir "CHAVE_SECRETA=sb_secret_teste" "$CHAVES"
  verificar "primeira gestão: diagnóstico tudo certo e vínculos com o botão de ativar" --sem-aal2 \
    --rotas "/diagnostico" --espera "Tudo certo com a configuração"
  verificar "primeira gestão: botão de ativar" --sem-aal2 --rotas "/vinculos" --espera "Ativar perfil da equipe"

  subir "CHAVE_SECRETA=sb_secret_teste" "--var STAFF_BOOTSTRAP_EMAIL:gestor@exemplo.com"
  verificar "sem a chave secreta no servidor" --sem-aal2 --rotas "/diagnostico" \
    --espera "SUPABASE_SERVICE_ROLE_KEY não está definida"
  verificar "sem a chave secreta: vínculos explica o motivo" --sem-aal2 --rotas "/vinculos" \
    --espera "Abra /diagnostico para ver o que falta"
  conferir_log

  subir "CHAVE_SECRETA=sb_secret_teste" "--var SUPABASE_SERVICE_ROLE_KEY:sb_publishable_teste --var STAFF_BOOTSTRAP_EMAIL:gestor@exemplo.com"
  verificar "chave pública colada no lugar da secreta" --sem-aal2 --rotas "/diagnostico" \
    --espera "contém a chave PÚBLICA;O Supabase recusou a chave"

  subir "CHAVE_SECRETA=sb_secret_teste TABELAS_AUSENTES=registros_carga,lgpd_registros" "$CHAVES"
  verificar "atualizações do banco faltando" --sem-aal2 --rotas "/diagnostico" \
    --espera "Faltam 2 tabela(s): lgpd_registros, registros_carga"

  subir "CHAVE_SECRETA=sb_secret_teste" "--var SUPABASE_SERVICE_ROLE_KEY:sb_secret_teste"
  verificar "sem STAFF_BOOTSTRAP_EMAIL" --sem-aal2 --rotas "/diagnostico" --espera "STAFF_BOOTSTRAP_EMAIL não está definida"

  subir "CHAVE_SECRETA=sb_secret_teste" "--var SUPABASE_SERVICE_ROLE_KEY:sb_secret_teste --var STAFF_BOOTSTRAP_EMAIL:outra@pessoa.com"
  verificar "e-mail autorizado diferente do da conta" --sem-aal2 --rotas "/diagnostico" --espera "é diferente do e-mail desta conta"
fi

echo
if [ "$FALHAS" -eq 0 ]; then echo "E2E: TUDO CERTO"; else echo "E2E: $FALHAS verificação(ões) com falha"; exit 1; fi
