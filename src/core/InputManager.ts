import * as THREE from 'three';

/**
 * Input manager - centralized input handling
 */

type MouseEventCallback = (event: MouseEvent, worldPos: THREE.Vector3) => void;
type KeyEventCallback = (event: KeyboardEvent) => void;
type WheelEventCallback = (event: WheelEvent) => void;

export class InputManager {
  private canvas: HTMLCanvasElement;
  private camera: THREE.Camera;
  
  // Mouse state
  public mousePosition: THREE.Vector2 = new THREE.Vector2();
  public mouseWorldPosition: THREE.Vector3 = new THREE.Vector3();
  public isMouseDown: boolean = false;
  public mouseButton: number = -1;
  
  // Keyboard state
  public keysDown: Set<string> = new Set();
  
  // Raycaster for world position
  private raycaster: THREE.Raycaster = new THREE.Raycaster();
  private groundPlane: THREE.Plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  
  // Event callbacks
  private clickCallbacks: MouseEventCallback[] = [];
  private mouseMoveCallbacks: MouseEventCallback[] = [];
  private mouseDownCallbacks: MouseEventCallback[] = [];
  private mouseUpCallbacks: MouseEventCallback[] = [];
  private keyDownCallbacks: KeyEventCallback[] = [];
  private keyUpCallbacks: KeyEventCallback[] = [];
  private wheelCallbacks: WheelEventCallback[] = [];
  
  constructor(canvas: HTMLCanvasElement, camera: THREE.Camera) {
    this.canvas = canvas;
    this.camera = camera;
    
    // Bind event listeners
    canvas.addEventListener('mousemove', this.handleMouseMove);
    canvas.addEventListener('mousedown', this.handleMouseDown);
    canvas.addEventListener('mouseup', this.handleMouseUp);
    canvas.addEventListener('click', this.handleClick);
    canvas.addEventListener('wheel', this.handleWheel, { passive: true });
    canvas.addEventListener('contextmenu', this.handleContextMenu);
    
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
  }
  
  private updateMouseWorldPosition(): void {
    this.raycaster.setFromCamera(this.mousePosition, this.camera);
    this.raycaster.ray.intersectPlane(this.groundPlane, this.mouseWorldPosition);
  }
  
  private getNormalizedMousePosition(event: MouseEvent): void {
    const rect = this.canvas.getBoundingClientRect();
    this.mousePosition.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.mousePosition.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  }
  
  private handleMouseMove = (event: MouseEvent): void => {
    this.getNormalizedMousePosition(event);
    this.updateMouseWorldPosition();
    
    for (const callback of this.mouseMoveCallbacks) {
      callback(event, this.mouseWorldPosition.clone());
    }
  };
  
  private handleMouseDown = (event: MouseEvent): void => {
    this.isMouseDown = true;
    this.mouseButton = event.button;
    this.getNormalizedMousePosition(event);
    this.updateMouseWorldPosition();
    
    for (const callback of this.mouseDownCallbacks) {
      callback(event, this.mouseWorldPosition.clone());
    }
  };
  
  private handleMouseUp = (event: MouseEvent): void => {
    this.isMouseDown = false;
    this.mouseButton = -1;
    this.getNormalizedMousePosition(event);
    this.updateMouseWorldPosition();
    
    for (const callback of this.mouseUpCallbacks) {
      callback(event, this.mouseWorldPosition.clone());
    }
  };
  
  private handleClick = (event: MouseEvent): void => {
    this.getNormalizedMousePosition(event);
    this.updateMouseWorldPosition();
    
    for (const callback of this.clickCallbacks) {
      callback(event, this.mouseWorldPosition.clone());
    }
  };
  
  private handleWheel = (event: WheelEvent): void => {
    for (const callback of this.wheelCallbacks) {
      callback(event);
    }
  };
  
  private handleContextMenu = (event: MouseEvent): void => {
    event.preventDefault();
  };
  
  private handleKeyDown = (event: KeyboardEvent): void => {
    // Ignore if typing in an input field
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
      return;
    }
    
    this.keysDown.add(event.code);
    
    for (const callback of this.keyDownCallbacks) {
      callback(event);
    }
  };
  
  private handleKeyUp = (event: KeyboardEvent): void => {
    this.keysDown.delete(event.code);
    
    for (const callback of this.keyUpCallbacks) {
      callback(event);
    }
  };
  
  private handleBlur = (): void => {
    // Clear all keys when window loses focus
    this.keysDown.clear();
    this.isMouseDown = false;
    this.mouseButton = -1;
  };
  
  // Event subscription methods
  public onClick(callback: MouseEventCallback): () => void {
    this.clickCallbacks.push(callback);
    return () => this.removeCallback(this.clickCallbacks, callback);
  }
  
  public onMouseMove(callback: MouseEventCallback): () => void {
    this.mouseMoveCallbacks.push(callback);
    return () => this.removeCallback(this.mouseMoveCallbacks, callback);
  }
  
  public onMouseDown(callback: MouseEventCallback): () => void {
    this.mouseDownCallbacks.push(callback);
    return () => this.removeCallback(this.mouseDownCallbacks, callback);
  }
  
  public onMouseUp(callback: MouseEventCallback): () => void {
    this.mouseUpCallbacks.push(callback);
    return () => this.removeCallback(this.mouseUpCallbacks, callback);
  }
  
  public onKeyDown(callback: KeyEventCallback): () => void {
    this.keyDownCallbacks.push(callback);
    return () => this.removeCallback(this.keyDownCallbacks, callback);
  }
  
  public onKeyUp(callback: KeyEventCallback): () => void {
    this.keyUpCallbacks.push(callback);
    return () => this.removeCallback(this.keyUpCallbacks, callback);
  }
  
  public onWheel(callback: WheelEventCallback): () => void {
    this.wheelCallbacks.push(callback);
    return () => this.removeCallback(this.wheelCallbacks, callback);
  }
  
  private removeCallback<T>(array: T[], callback: T): void {
    const index = array.indexOf(callback);
    if (index > -1) {
      array.splice(index, 1);
    }
  }
  
  // Query methods
  public isKeyDown(code: string): boolean {
    return this.keysDown.has(code);
  }
  
  public isAnyKeyDown(...codes: string[]): boolean {
    return codes.some(code => this.keysDown.has(code));
  }
  
  /**
   * Raycast against scene objects
   */
  public raycast(objects: THREE.Object3D[]): THREE.Intersection[] {
    this.raycaster.setFromCamera(this.mousePosition, this.camera);
    return this.raycaster.intersectObjects(objects, true);
  }
  
  /**
   * Get ray for custom raycasting
   */
  public getRay(): THREE.Ray {
    this.raycaster.setFromCamera(this.mousePosition, this.camera);
    return this.raycaster.ray;
  }
  
  /**
   * Set ground plane height for world position calculation
   */
  public setGroundHeight(height: number): void {
    this.groundPlane.constant = -height;
  }
  
  public dispose(): void {
    this.canvas.removeEventListener('mousemove', this.handleMouseMove);
    this.canvas.removeEventListener('mousedown', this.handleMouseDown);
    this.canvas.removeEventListener('mouseup', this.handleMouseUp);
    this.canvas.removeEventListener('click', this.handleClick);
    this.canvas.removeEventListener('wheel', this.handleWheel);
    this.canvas.removeEventListener('contextmenu', this.handleContextMenu);
    
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
  }
}
