/**
 * Game loop manager - handles RAF-based update/render cycle with delta time
 */

type UpdateCallback = (deltaTime: number, totalTime: number) => void;
type RenderCallback = () => void;

export class GameLoop {
  private isRunning: boolean = false;
  private isPaused: boolean = false;
  private animationFrameId: number | null = null;
  private lastTime: number = 0;
  private totalTime: number = 0;
  private frameCount: number = 0;
  private fps: number = 0;
  private fpsUpdateTime: number = 0;
  
  private updateCallbacks: UpdateCallback[] = [];
  private renderCallbacks: RenderCallback[] = [];
  
  // Fixed time step for physics (60 FPS)
  private readonly fixedTimeStep: number = 1 / 60;
  private accumulator: number = 0;
  
  constructor() {}
  
  /**
   * Register an update callback
   */
  public onUpdate(callback: UpdateCallback): () => void {
    this.updateCallbacks.push(callback);
    return () => {
      const index = this.updateCallbacks.indexOf(callback);
      if (index > -1) {
        this.updateCallbacks.splice(index, 1);
      }
    };
  }
  
  /**
   * Register a render callback
   */
  public onRender(callback: RenderCallback): () => void {
    this.renderCallbacks.push(callback);
    return () => {
      const index = this.renderCallbacks.indexOf(callback);
      if (index > -1) {
        this.renderCallbacks.splice(index, 1);
      }
    };
  }
  
  /**
   * Start the game loop
   */
  public start(): void {
    if (this.isRunning) return;
    
    this.isRunning = true;
    this.isPaused = false;
    this.lastTime = performance.now();
    this.fpsUpdateTime = this.lastTime;
    this.loop();
  }
  
  /**
   * Stop the game loop
   */
  public stop(): void {
    this.isRunning = false;
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }
  
  /**
   * Pause the game loop (continues rendering, stops updates)
   */
  public pause(): void {
    this.isPaused = true;
  }
  
  /**
   * Resume the game loop
   */
  public resume(): void {
    if (this.isPaused) {
      this.isPaused = false;
      this.lastTime = performance.now(); // Reset time to prevent jump
    }
  }
  
  /**
   * Toggle pause state
   */
  public togglePause(): boolean {
    if (this.isPaused) {
      this.resume();
    } else {
      this.pause();
    }
    return this.isPaused;
  }
  
  /**
   * Get current FPS
   */
  public getFPS(): number {
    return this.fps;
  }
  
  /**
   * Get total elapsed time
   */
  public getTotalTime(): number {
    return this.totalTime;
  }
  
  /**
   * Check if loop is paused
   */
  public getIsPaused(): boolean {
    return this.isPaused;
  }
  
  private loop = (): void => {
    if (!this.isRunning) return;
    
    this.animationFrameId = requestAnimationFrame(this.loop);
    
    const currentTime = performance.now();
    let deltaTime = (currentTime - this.lastTime) / 1000; // Convert to seconds
    this.lastTime = currentTime;
    
    // Cap delta time to prevent spiral of death
    deltaTime = Math.min(deltaTime, 0.1);
    
    // Update FPS counter
    this.frameCount++;
    if (currentTime - this.fpsUpdateTime >= 1000) {
      this.fps = this.frameCount;
      this.frameCount = 0;
      this.fpsUpdateTime = currentTime;
    }
    
    // Only update if not paused
    if (!this.isPaused) {
      this.totalTime += deltaTime;
      
      // Fixed timestep updates for physics stability
      this.accumulator += deltaTime;
      while (this.accumulator >= this.fixedTimeStep) {
        for (const callback of this.updateCallbacks) {
          callback(this.fixedTimeStep, this.totalTime);
        }
        this.accumulator -= this.fixedTimeStep;
      }
    }
    
    // Always render (even when paused)
    for (const callback of this.renderCallbacks) {
      callback();
    }
  };
}
