---
name: registrar-atualizacao
description: Gera e publica no banco o aviso de novidades (modal "Novidades do sistema") de uma versão lançada do GBR Finance. Lê o que mudou desde a versão anterior, escreve os itens para leigos, escolhe os ícones, valida e grava com `npm run updates:publish`. Use quando o Lucas pedir para registrar, publicar ou gerar as novidades/atualização de uma versão.
argument-hint: "[versão]"
---

# Registrar atualização do sistema

Cada atualização gravada em `system_updates` aparece uma única vez, num modal,
para todos os usuários do sistema (administradores e membros). Ela também fica
listada na página `/updates`. Quem lê é o pessoal da granja, leigo em software.
Escreva tudo em português do Brasil, sem erro de digitação.

Versão alvo: `$ARGUMENTS`. Se vazio, pergunte ao Lucas o número da versão.

## 1. Descobrir o que mudou

1. Encontre o ponto de partida:
   - Com tags (`git tag --sort=-v:refname`): diff entre a tag anterior e a alvo.
   - Sem tags: a data da última versão publicada aparece na página
     `/updates`. Use `git log --oneline --since=<data>`. Se não houver versão
     publicada ou o ponto não estiver claro, pergunte ao Lucas.
2. Leia `git log --oneline <início>..HEAD` e `git diff --stat <início>..HEAD`.
   Abra os arquivos de tela alterados quando o commit não deixar claro o que o
   usuário passa a ver.
3. Fique só com o que o usuário percebe: tela nova, botão novo, relatório,
   gráfico, filtro, regra que muda o que ele vê. Descarte refatoração, testes,
   CI, dependências e correções invisíveis.
4. Nada perceptível? Pare e avise. Não publique atualização vazia.

## 2. Escrever os itens

- 1 a 6 itens, os mais importantes primeiro.
- Uma frase por item, até ~120 caracteres (limite duro: 160).
- Fale com o usuário, no estilo do WhatsApp: "Agora você pode…",
  "Acompanhe…", "Exporte…". Diga o benefício, não a implementação.
- Sem jargão técnico, sem nome de tabela, rota, componente ou commit.
- Não cite versão nem data: o modal não mostra.

Ícone: escolha o que melhor representa o item, desta lista fechada (validada
pelo script, em `src/lib/system-update-content.ts`):

`sparkles` (padrão) · `bell` · `calendar` · `chart` · `egg` · `warehouse` ·
`truck` · `bank` · `wallet` · `receipt` · `credit-card` · `users` ·
`user-plus` · `file-text` · `download` · `upload` · `message` · `mail` ·
`search` · `filter` · `settings` · `shield` · `smartphone` · `zap` ·
`palette` · `history` · `trash` · `check`

## 3. Gerar o arquivo

Salve em `system-updates/<versão>.json`. A pasta é ignorada pelo git; o
registro oficial é o banco.

```json
{
  "version": "1.1.0",
  "items": [
    { "icon": "egg", "text": "Acompanhe a produção de ovos de cada galpão no painel inicial." },
    { "icon": "download", "text": "Exporte a lista de vendas em planilha." }
  ]
}
```

## 4. Validar e publicar

1. `npm run updates:publish -- system-updates/<versão>.json --dry-run`.
   Corrija até passar.
2. Mostre ao Lucas os itens, os ícones e o banco de destino que o script
   imprimiu. Espere o ok dele antes de gravar.
3. Banco local: `npm run updates:publish -- system-updates/<versão>.json`.
4. Banco remoto: o script recusa sem `--yes`. Confira no dry-run que o destino
   é o banco esperado e só então rode com `--yes`. Nunca imprima, grave em
   arquivo nem peça no chat o `DATABASE_URL`.
5. Versão já publicada: o script recusa. Para corrigir o texto, use
   `--update` (quem já viu não recebe de novo). Se o número da versão estava
   errado, não use `--update`: corrija o número no arquivo.

## Regras do modal

- Cada usuário vê só a atualização mais recente criada depois do último
  "Continuar" dele (ou do cadastro, se nunca dispensou).
- Qualquer forma de fechar (botão, X, Esc, clique fora) conta como visto.
- Publicar duas versões seguidas sem ninguém entrar entre elas: só a segunda
  aparece. Se a anterior importa, junte os itens principais na nova.
- Um administrador também pode criar, editar e excluir atualizações na página
  `/updates`.
