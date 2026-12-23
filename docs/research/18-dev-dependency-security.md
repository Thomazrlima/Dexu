# Dependências de desenvolvimento e servidor local

Auditoria npm de 23/12/2026 no lock anterior retornou três entradas vulneráveis: Vite (crítica), source-map-js e PostCSS (alta transitiva). O risco crítico descrito no [aviso oficial do Vite](https://github.com/advisories/GHSA-p4f5-76q4-ffq7) exige exposição explícita do servidor de desenvolvimento à rede; a distribuição estática do Dexu não executa esse servidor. Ainda assim, o ambiente de desenvolvimento precisa da correção. O [aviso de source-map-js](https://github.com/advisories/GHSA-68fv-2mgg-jv7q) é de negação de serviço ao processar source maps indexados, com correção em 1.2.2.

- Fixado Vite 6.4.6, versão corrigida no mesmo major.
- Override transitivo source-map-js 1.2.2, sem introduzir nova biblioteca de produção.
- Vite dev escuta localhost por padrão; não publique o servidor dev nem use host aberto à rede. Para hospedagem use o artefato estático de `npm run build`.
- O lockfile permaneceu v3, sem novos pacotes/removidos; únicas alterações de versão: Vite 6.4.3→6.4.6 e source-map-js 1.2.1→1.2.2. `npm ci` passou com o novo lockfile; `npm ls` confirma a resolução.
- `npm audit --json` após instalação retornou 0 vulnerabilidades conhecidas em todas as severidades no momento da consulta. Isso não garante ausência de vulnerabilidades futuras.

Não foi usado `npm audit fix --force`. O fluxo CI continua verificando tipos, proveniência, build e testes automatizados.
