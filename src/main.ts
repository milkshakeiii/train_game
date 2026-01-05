import { Game } from './Game';

const container = document.getElementById('game-container');
if (!container) {
  throw new Error('Game container not found');
}

const game = new Game(container);
game.start();

declare global {
  interface ImportMeta {
    hot?: {
      dispose: (callback: () => void) => void;
    };
  }
}

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    game.dispose();
  });
}
