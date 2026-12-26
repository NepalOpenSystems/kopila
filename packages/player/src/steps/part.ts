import type { Find } from '../shared/page.ts';
import type { State, StepsPlayer } from './player.ts';

/** One part of the player. */
export abstract class Part {
  protected readonly player: StepsPlayer;

  constructor(player: StepsPlayer) {
    this.player = player;
  }

  protected get state(): State {
    return this.player.state;
  }

  protected find: Find = id => this.player.find(id);
}
