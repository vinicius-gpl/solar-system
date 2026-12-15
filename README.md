# solar-system

O sistema solar com um buraco negro de Schwarzschild no lugar do Sol, desenhado em WebGL2 puro, sem
biblioteca. Cada pixel acompanha um raio de luz pela métrica de Schwarzschild, então a lente gravitacional, o
anel de fótons e o disco que aparece dobrado por cima e por baixo da sombra saem da própria física.

## Começar

```sh
npm install
npm run dev
```

- **Mouse**: arrastar gira a câmera. Soltar ainda arrastando dá impulso. A roda aproxima e afasta.
- **Botões** (ou teclas `0`–`8`): **Livre** orbita o buraco negro, e cada planeta leva a câmera até ele. Lá,
  arrastar vira o olhar e a roda aproxima ou afasta do planeta.

## Estrutura

```
src/
  main.module.ts            entrada: sobe o app ou mostra o erro na tela
  app.module.ts             liga cena, câmera, input, botões e render; roda o loop
  math/                     vetores, easing, mola (puros)
  scene/                    planetas e órbitas de Kepler (puros)
  camera/                   rig da câmera: órbita livre, visão de planeta, transições
  input/                    ponteiro, roda, pinça e teclas
  render/                   WebGL2: programa, renderer, resolução adaptativa, erros
    shaders/                o traçador de raios em GLSL, dividido por assunto
  ui/                       página, botões de visão, tela de erro, cores
```

## Padrão

Segue o padrão Acerola, no perfil do acerola-crew. As regras e os desvios estão no [CLAUDE.md](CLAUDE.md).
Antes de enviar: `npm run format`, `npm run typecheck` e `npm test`.

## Licença

A definir.
