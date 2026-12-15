# solar-system

## Regra da tag 🔒

A mensagem de toda tag é **exatamente** `Versão X.Y.Z: <o que muda, numa frase>`, em português, sempre anotada:
`git tag -a v0.2.0 -m "Versão 0.2.0: visão de cada planeta"`.

## Padrão Acerola

Segue o perfil do **acerola-crew** (Vite sem framework, loop de render em canvas):

- **Formatação**: Prettier com 2 espaços, aspas simples, ponto e vírgula, `trailingComma: all`, `printWidth: 140`
  (`.prettierrc.json`, `.editorconfig`).
- **Arquivos** em kebab-case, sempre `<nome>.<tipo>.ts`, com tipo `component | module | util | data | type`. Não
  tem `index.ts`.
- **Exports** só nomeados, com `export function`, e todo export com um comentário `/** */` de uma frase.
- **Sem `enum` e sem `switch`**: use união de tipos + tabela, ou código sem ramificação.
- **Limites**:
  - arquivo ≤ 300 linhas
  - função ≤ 40 linhas, com ≤ 4 parâmetros (agrupe num objeto com nome)
  - complexidade ≤ 10, aninhamento ≤ 3
  - nomes que digam o que são (`dt` → `deltaSeconds`, `gl` → `context`)
- **Idioma**: código, comentários e identificadores em inglês. Texto de tela, testes, docs e commits em português.
- **Erros** tipados (`RenderError` com `code`), que dizem o que fazer. Nunca engolidos: o app mostra o erro na tela.
- **Testes** Vitest ao lado do código (`*.test.ts`) para toda lógica pura.

## Deste projeto

- `npm run dev`, `npm run build`, `npm test`, `npm run typecheck`, `npm run format`.
- **Unidades**: tudo em raios de Schwarzschild (rs = 1). O disco vai de 3 (ISCO) a 14, e os planetas ficam de 18 a 62.
- **Shader**: fica em `src/render/shaders/*.glsl`, juntado em `shader-source.data.ts` nesta ordem:
  `header → noise → disk → sky → planets → geodesic → main`. O `header` fica em primeiro porque tem o `#version`.
- **Camadas**:
  - `math` e `scene`: puros
  - `camera`: matemática pura em `camera-math.util.ts`, estado em `camera.module.ts`
  - `input`: ponteiro, roda e teclas para o rig
  - `render`: WebGL
  - `ui`: botões, página e erro
  - `app.module.ts`: liga tudo e roda o loop
  - `main.module.ts`: a entrada

## Desvios do padrão

- **Sem i18n**: decisão do dono do projeto. Os textos de tela ficam em `planets.data.ts`, `app.module.ts` e
  `render-error.module.ts`.
- **Sem a infraestrutura de repositório**: não tem `acerola.config.json`, `lefthook.yml`, `scripts/` nem `.github/`
  porque ainda não existe repositório git. O guard de qualidade do crew (`check-quality.mjs`) foi rodado à mão e passa.
- **App na raiz do repositório**, e não em `<repo>/<app>/`: é um app só.
- **GLSL fora do guard de qualidade**: o guard lê só `.ts`. Os shaders seguem as mesmas regras à mão:
  - sem cadeias de `if/else` e sem ternário em cascata (use `step`/`mix`)
  - no máximo 4 parâmetros (agrupe em `struct`)
  - comentários em inglês
- **`theme.data.ts`** guarda as cores da interface, com `// design-allow:` em cada linha, como o crew faz com cores
  de canvas.
- **Sem LICENSE** por enquanto: a licença é decisão do dono.
