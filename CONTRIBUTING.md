# Guia de Versionamento e Commits

Este projeto utiliza **Versionamento Semântico (SemVer)** totalmente automatizado via GitHub Actions e Semantic Release. Isso significa que as versões da nossa aplicação, o `CHANGELOG.md` e as tags no GitHub são gerados automaticamente com base nas mensagens dos nossos commits.

Para que a automação funcione perfeitamente, é **obrigatório** o uso do padrão [Conventional Commits](https://www.conventionalcommits.org/pt-br/v1.0.0/).

## 1 Como funcionam as versões

Nós não alteramos a versão no `package.json` manualmente. O robô faz isso por nós quando o código chega na branch `main`, seguindo esta lógica matemática:

*   **PATCH (1.0.x):** Quando corrigimos um bug (`fix`).
*   **MINOR (1.x.0):** Quando adicionamos uma nova funcionalidade (`feat`).
*   **MAJOR (x.0.0):** Quando fazemos uma alteração incompatível com a versão anterior (`BREAKING CHANGE`).

## 2 Padrão de Commits

Todo commit deve seguir a estrutura: `tipo(escopo opcional): descrição curta em minúsculas`.

Aqui estão os prefixos permitidos e seus impactos no projeto:

*   **`feat:`** Adiciona uma nova funcionalidade ao sistema. **(Gera nova versão Minor)**. 
    *   *Exemplo:* `feat: adiciona dashboard de entradas e saídas`
*   **`fix:`** Corrige um bug. **(Gera nova versão Patch)**.
    *   *Exemplo:* `fix: corrige cálculo de saldo negativo no fechamento`
*   **`refactor:`** Mudança no código que não corrige um bug nem adiciona uma funcionalidade. (Não altera versão).
    *   *Exemplo:* `refactor: simplifica a validação de dados do cartão de crédito`
*   **`docs:`** Alterações apenas na documentação ou no README. (Não altera versão).
*   **`chore:`** Atualização de dependências ou tarefas de manutenção que não afetam o código de produção. (Não altera versão).
*   **`test:`** Adiciona ou corrige testes automatizados. (Não altera versão).

> **Aviso de Breaking Change (Atualização MAJOR):**
> Se a sua alteração quebra a compatibilidade do sistema (ex: mudar a estrutura obrigatória do banco de dados), adicione um `!` após o tipo, ou coloque `BREAKING CHANGE:` no rodapé do commit. 
> *Exemplo:* `feat!: altera o formato do token de autenticação da API`

## 3 Dicas de Ouro no Dia a Dia

*   **Pular o CI:** Se você fez um commit muito simples (como corrigir um erro de digitação) e não quer gastar tempo rodando a pipeline de automação, basta adicionar `[skip ci]` na mensagem do seu commit.
*   **Pull Requests (Squash and Merge):** Se você trabalha em branches separadas e faz o merge pelo GitHub usando a opção "Squash and merge", o **título do seu Pull Request** deve obrigatoriamente seguir o padrão Conventional Commits (ex: `feat: adiciona exportação de relatórios`), pois ele se tornará a mensagem final do commit na `main`.
*   **Arquivos Automáticos:** Nunca commite alterações diretas no `CHANGELOG.md`. Ele é recriado e atualizado exclusivamente pelo bot de release.
