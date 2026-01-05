import { PlayerID, GamePhase } from '../types';

type TurnEventCallback = (player: PlayerID, phase: GamePhase, turnNumber: number) => void;

export class TurnSystem {
  private currentPlayer: PlayerID = PlayerID.PLAYER_1;
  private currentPhase: GamePhase = GamePhase.GENERATE;
  private turnNumber: number = 1;
  private actionsThisTurn: number = 0;
  private maxActionsPerTurn: number = 1;
  
  private onTurnStartCallbacks: TurnEventCallback[] = [];
  private onTurnEndCallbacks: TurnEventCallback[] = [];
  private onPhaseChangeCallbacks: TurnEventCallback[] = [];
  
  public startGame(): void {
    this.currentPlayer = PlayerID.PLAYER_1;
    this.currentPhase = GamePhase.GENERATE;
    this.turnNumber = 1;
    this.actionsThisTurn = 0;
    
    this.notifyTurnStart();
  }
  
  public advancePhase(): void {
    const phases = Object.values(GamePhase);
    const currentIndex = phases.indexOf(this.currentPhase);
    
    if (currentIndex < phases.length - 1) {
      this.currentPhase = phases[currentIndex + 1];
      this.notifyPhaseChange();
    } else {
      this.endTurn();
    }
  }
  
  public endTurn(): void {
    this.notifyTurnEnd();
    
    this.currentPlayer = this.currentPlayer === PlayerID.PLAYER_1 
      ? PlayerID.PLAYER_2 
      : PlayerID.PLAYER_1;
    
    if (this.currentPlayer === PlayerID.PLAYER_1) {
      this.turnNumber++;
    }
    
    this.currentPhase = GamePhase.GENERATE;
    this.actionsThisTurn = 0;
    
    this.notifyTurnStart();
  }
  
  public skipToLaunchPhase(): void {
    this.currentPhase = GamePhase.LAUNCH;
    this.notifyPhaseChange();
  }
  
  public recordAction(): boolean {
    if (this.actionsThisTurn >= this.maxActionsPerTurn) {
      return false;
    }
    this.actionsThisTurn++;
    return true;
  }
  
  public canPerformAction(): boolean {
    return this.actionsThisTurn < this.maxActionsPerTurn;
  }
  
  public getCurrentPlayer(): PlayerID {
    return this.currentPlayer;
  }
  
  public getCurrentPhase(): GamePhase {
    return this.currentPhase;
  }
  
  public getTurnNumber(): number {
    return this.turnNumber;
  }
  
  public isPlayerTurn(player: PlayerID): boolean {
    return this.currentPlayer === player;
  }
  
  public onTurnStart(callback: TurnEventCallback): () => void {
    this.onTurnStartCallbacks.push(callback);
    return () => this.removeCallback(this.onTurnStartCallbacks, callback);
  }
  
  public onTurnEnd(callback: TurnEventCallback): () => void {
    this.onTurnEndCallbacks.push(callback);
    return () => this.removeCallback(this.onTurnEndCallbacks, callback);
  }
  
  public onPhaseChange(callback: TurnEventCallback): () => void {
    this.onPhaseChangeCallbacks.push(callback);
    return () => this.removeCallback(this.onPhaseChangeCallbacks, callback);
  }
  
  private removeCallback(array: TurnEventCallback[], callback: TurnEventCallback): void {
    const index = array.indexOf(callback);
    if (index > -1) array.splice(index, 1);
  }
  
  private notifyTurnStart(): void {
    for (const cb of this.onTurnStartCallbacks) {
      cb(this.currentPlayer, this.currentPhase, this.turnNumber);
    }
  }
  
  private notifyTurnEnd(): void {
    for (const cb of this.onTurnEndCallbacks) {
      cb(this.currentPlayer, this.currentPhase, this.turnNumber);
    }
  }
  
  private notifyPhaseChange(): void {
    for (const cb of this.onPhaseChangeCallbacks) {
      cb(this.currentPlayer, this.currentPhase, this.turnNumber);
    }
  }
}
