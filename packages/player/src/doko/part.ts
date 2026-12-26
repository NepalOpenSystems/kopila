import type { Find } from '../shared/page.ts';
import type { DokoPlayer, State } from './player.ts';
import type { DokoView } from './view.ts';

/** One part of the scene. */
export abstract class Part {
  protected readonly player: DokoPlayer;

  constructor(player: DokoPlayer) {
    this.player = player;
  }

  /** The layout of this moment. It changes when the screen turns, so animations ask again on every frame. */
  protected get view(): DokoView {
    return this.player.view;
  }

  protected get state(): State {
    return this.player.state;
  }

  protected find: Find = id => this.player.find(id);
}
