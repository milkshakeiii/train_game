import * as THREE from 'three';
import { SceneManager } from './core/Scene';
import { GameLoop } from './core/GameLoop';
import { InputManager } from './core/InputManager';
import { PlayArea } from './world/PlayArea';
import { Obstacle, ObstacleFactory } from './world/Obstacle';
import { TrainCar } from './entities/TrainCar';
import { Projectile } from './entities/Projectile';
import { PhysicsSystem } from './systems/PhysicsSystem';
import { AimingSystem } from './systems/AimingSystem';
import { TurnSystem } from './systems/TurnSystem';
import { EnergySystem } from './systems/EnergySystem';
import { DamageSystem } from './systems/DamageSystem';
import { CarType, ShotType, PlayerID, LauncherStats, GeneratorStats } from './types';
import { CAR_STATS } from './constants';

export class Game {
  private sceneManager: SceneManager;
  private gameLoop: GameLoop;
  private inputManager: InputManager;
  
  private playArea: PlayArea;
  private obstacles: Obstacle[] = [];
  private cars: Map<string, TrainCar> = new Map();
  private projectiles: Map<string, Projectile> = new Map();
  
  private physicsSystem: PhysicsSystem;
  private aimingSystem: AimingSystem;
  private turnSystem: TurnSystem;
  private energySystem: EnergySystem;
  private damageSystem: DamageSystem;
  
  private selectedCar: TrainCar | null = null;
  private isFollowingProjectile: boolean = false;
  private activeProjectile: Projectile | null = null;
  
  private hudElements: {
    turnIndicator: HTMLElement;
    playerName: HTMLElement;
    phase: HTMLElement;
    carInfo: HTMLElement;
    carName: HTMLElement;
    carHp: HTMLElement;
    carType: HTMLElement;
    carEnergy: HTMLElement;
    carEnergyStat: HTMLElement;
    carDamage: HTMLElement;
    carDamageStat: HTMLElement;
    carRange: HTMLElement;
    carRangeStat: HTMLElement;
    aimingUI: HTMLElement;
    powerFill: HTMLElement;
    powerValue: HTMLElement;
    aimAngle: HTMLElement;
    aimDistance: HTMLElement;
    shotTypeButtons: NodeListOf<HTMLElement>;
    fireButton: HTMLElement;
    endTurnButton: HTMLElement;
  };
  
  constructor(container: HTMLElement) {
    this.sceneManager = new SceneManager(container);
    this.gameLoop = new GameLoop();
    this.inputManager = new InputManager(
      this.sceneManager.renderer.domElement,
      this.sceneManager.camera
    );
    
    this.playArea = new PlayArea();
    this.physicsSystem = new PhysicsSystem();
    this.aimingSystem = new AimingSystem();
    this.turnSystem = new TurnSystem();
    this.energySystem = new EnergySystem();
    this.damageSystem = new DamageSystem();
    
    this.hudElements = this.getHUDElements();
    
    this.setupScene();
    this.setupEventListeners();
    this.setupTurnCallbacks();
    this.createDemoLevel();
    
    this.gameLoop.onUpdate(this.update.bind(this));
    this.gameLoop.onRender(this.render.bind(this));
  }
  
  private getHUDElements() {
    return {
      turnIndicator: document.getElementById('turn-indicator')!,
      playerName: document.querySelector('#turn-indicator .player-name')! as HTMLElement,
      phase: document.querySelector('#turn-indicator .phase')! as HTMLElement,
      carInfo: document.getElementById('car-info')!,
      carName: document.getElementById('car-name')!,
      carHp: document.getElementById('car-hp')!,
      carType: document.getElementById('car-type')!,
      carEnergy: document.getElementById('car-energy')!,
      carEnergyStat: document.getElementById('car-energy-stat')!,
      carDamage: document.getElementById('car-damage')!,
      carDamageStat: document.getElementById('car-damage-stat')!,
      carRange: document.getElementById('car-range')!,
      carRangeStat: document.getElementById('car-range-stat')!,
      aimingUI: document.getElementById('aiming-ui')!,
      powerFill: document.querySelector('.power-fill')! as HTMLElement,
      powerValue: document.querySelector('.power-value')! as HTMLElement,
      aimAngle: document.getElementById('aim-angle')!,
      aimDistance: document.getElementById('aim-distance')!,
      shotTypeButtons: document.querySelectorAll('.shot-type-btn') as NodeListOf<HTMLElement>,
      fireButton: document.querySelector('.fire-btn')! as HTMLElement,
      endTurnButton: document.getElementById('end-turn-btn')!,
    };
  }
  
  private setupScene(): void {
    this.sceneManager.add(this.playArea.getObject3D());
    
    for (const obj of this.aimingSystem.getObjects3D()) {
      this.sceneManager.add(obj);
    }
  }
  
  private setupEventListeners(): void {
    this.inputManager.onClick((event, _worldPos) => {
      if (event.button !== 0) return;
      if (this.aimingSystem.isActive()) return;
      
      const carMeshes = Array.from(this.cars.values()).map(c => c.mesh);
      const intersects = this.inputManager.raycast(carMeshes);
      
      if (intersects.length > 0) {
        const carMesh = this.findCarMesh(intersects[0].object);
        if (carMesh) {
          const car = Array.from(this.cars.values()).find(c => c.mesh === carMesh);
          if (car && this.turnSystem.isPlayerTurn(car.owner)) {
            this.selectCar(car);
          }
        }
      } else {
        this.deselectCar();
      }
    });
    
    this.inputManager.onMouseMove((_, worldPos) => {
      if (this.aimingSystem.isActive()) {
        this.aimingSystem.updateAim(worldPos);
        this.updateAimingUI();
      }
    });
    
    this.inputManager.onKeyDown((event) => {
      switch (event.code) {
        case 'Space':
          if (this.aimingSystem.isActive()) {
            this.fireProjectile();
          } else if (this.selectedCar?.isLauncher()) {
            this.startAiming();
          }
          break;
        case 'Escape':
          if (this.aimingSystem.isActive()) {
            this.cancelAiming();
          } else {
            this.deselectCar();
          }
          break;
        case 'Digit1':
          if (this.aimingSystem.isActive()) this.setShotType(ShotType.STRAIGHT);
          break;
        case 'Digit2':
          if (this.aimingSystem.isActive()) this.setShotType(ShotType.LOB);
          break;
        case 'Digit3':
          if (this.aimingSystem.isActive()) this.setShotType(ShotType.CURVE);
          break;
        case 'KeyQ':
          if (this.aimingSystem.isActive()) this.aimingSystem.adjustPower(-0.05);
          this.updateAimingUI();
          break;
        case 'KeyE':
          if (this.aimingSystem.isActive()) this.aimingSystem.adjustPower(0.05);
          this.updateAimingUI();
          break;
        case 'Enter':
          this.turnSystem.endTurn();
          break;
      }
    });
    
    this.hudElements.shotTypeButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const type = btn.dataset.type?.toUpperCase() as keyof typeof ShotType;
        if (type && ShotType[type]) {
          this.setShotType(ShotType[type]);
        }
      });
    });
    
    this.hudElements.fireButton.addEventListener('click', () => {
      this.fireProjectile();
    });
    
    this.hudElements.endTurnButton.addEventListener('click', () => {
      this.turnSystem.endTurn();
    });
  }
  
  private findCarMesh(object: THREE.Object3D): THREE.Group | null {
    let current: THREE.Object3D | null = object;
    while (current) {
      if (current.name.startsWith('car_')) {
        return current as THREE.Group;
      }
      current = current.parent;
    }
    return null;
  }
  
  private setupTurnCallbacks(): void {
    this.turnSystem.onTurnStart((player, _phase) => {
      this.energySystem.generateEnergy(player);
      this.updateTurnUI();
      this.deselectCar();
      this.cancelAiming();
    });
    
    this.turnSystem.onPhaseChange(() => {
      this.updateTurnUI();
    });
    
    this.damageSystem.onDamage((car, damage, destroyed) => {
      console.log(`${car.id} took ${damage} damage${destroyed ? ' and was destroyed!' : ''}`);
      if (destroyed) {
        this.removeCar(car);
        this.checkWinCondition();
      }
    });
  }
  
  private createDemoLevel(): void {
    this.obstacles = [
      ObstacleFactory.createTallBox(30, 18, 8),
      ObstacleFactory.createWideBox(15, 10, 12, 8),
      ObstacleFactory.createWideBox(45, 26, 10, 6),
      ObstacleFactory.createBox(25, 30, 6, 6, 5),
      ObstacleFactory.createBox(40, 8, 8, 4, 6),
    ];
    
    for (const obstacle of this.obstacles) {
      this.sceneManager.add(obstacle.getObject3D());
    }
    this.physicsSystem.setObstacles(this.obstacles);
    
    this.createPlayerCars(PlayerID.PLAYER_1, 8, 8, 0);
    this.createPlayerCars(PlayerID.PLAYER_2, 52, 28, Math.PI);
    
    this.turnSystem.startGame();
    this.turnSystem.skipToLaunchPhase();
  }
  
  private createPlayerCars(owner: PlayerID, x: number, z: number, rotation: number): void {
    const generatorStats: GeneratorStats = {
      type: CarType.GENERATOR,
      hp: CAR_STATS.STANDARD_GENERATOR.hp,
      maxHp: CAR_STATS.STANDARD_GENERATOR.hp,
      energyPerTurn: CAR_STATS.STANDARD_GENERATOR.energyPerTurn,
      maxEnergy: CAR_STATS.STANDARD_GENERATOR.maxEnergy,
      currentEnergy: CAR_STATS.STANDARD_GENERATOR.maxEnergy,
    };
    
    const launcherStats: LauncherStats = {
      type: CarType.LAUNCHER,
      hp: CAR_STATS.LAUNCHER_1.hp,
      maxHp: CAR_STATS.LAUNCHER_1.hp,
      energyCost: CAR_STATS.LAUNCHER_1.energyCost,
      range: CAR_STATS.LAUNCHER_1.range,
      damage: CAR_STATS.LAUNCHER_1.damage,
      shotType: ShotType.STRAIGHT,
    };
    
    const lobLauncherStats: LauncherStats = {
      type: CarType.LAUNCHER,
      hp: CAR_STATS.LOB_LAUNCHER.hp,
      maxHp: CAR_STATS.LOB_LAUNCHER.hp,
      energyCost: CAR_STATS.LOB_LAUNCHER.energyCost,
      range: CAR_STATS.LOB_LAUNCHER.range,
      damage: CAR_STATS.LOB_LAUNCHER.damage,
      shotType: ShotType.LOB,
    };
    
    const offset = new THREE.Vector3(Math.sin(rotation), 0, Math.cos(rotation));
    
    const generator = new TrainCar(generatorStats, owner, new THREE.Vector3(x, 0, z), rotation);
    const launcher1 = new TrainCar(launcherStats, owner, new THREE.Vector3(x + offset.x * 2.5, 0, z + offset.z * 2.5), rotation);
    const launcher2 = new TrainCar(lobLauncherStats, owner, new THREE.Vector3(x + offset.x * 5, 0, z + offset.z * 5), rotation);
    
    this.addCar(generator);
    this.addCar(launcher1);
    this.addCar(launcher2);
  }
  
  private addCar(car: TrainCar): void {
    this.cars.set(car.id, car);
    this.sceneManager.add(car.getObject3D());
    this.physicsSystem.registerCar(car);
    
    if (car.isGenerator()) {
      this.energySystem.registerGenerator(car);
    }
  }
  
  private removeCar(car: TrainCar): void {
    this.cars.delete(car.id);
    this.sceneManager.remove(car.getObject3D());
    this.physicsSystem.unregisterCar(car.id);
    
    if (car.isGenerator()) {
      this.energySystem.unregisterGenerator(car.id);
    }
    
    if (this.selectedCar === car) {
      this.deselectCar();
    }
    
    car.dispose();
  }
  
  private selectCar(car: TrainCar): void {
    if (this.selectedCar) {
      this.selectedCar.setSelected(false);
    }
    
    this.selectedCar = car;
    car.setSelected(true);
    this.updateCarInfoUI();
    
    if (car.isLauncher()) {
      this.hudElements.aimingUI.classList.add('visible');
    }
  }
  
  private deselectCar(): void {
    if (this.selectedCar) {
      this.selectedCar.setSelected(false);
      this.selectedCar = null;
    }
    this.hudElements.carInfo.classList.remove('visible');
    this.hudElements.aimingUI.classList.remove('visible');
  }
  
  private startAiming(): void {
    if (!this.selectedCar || !this.selectedCar.isLauncher()) return;
    
    const launcherStats = this.selectedCar.stats as LauncherStats;
    const currentPlayer = this.turnSystem.getCurrentPlayer();
    
    if (!this.energySystem.spendEnergy(currentPlayer, launcherStats.energyCost)) {
      console.log('Not enough energy!');
      return;
    }
    
    this.aimingSystem.startAiming(this.selectedCar);
    this.hudElements.aimingUI.classList.add('visible');
    this.updateAimingUI();
  }
  
  private cancelAiming(): void {
    this.aimingSystem.stopAiming();
    if (!this.selectedCar?.isLauncher()) {
      this.hudElements.aimingUI.classList.remove('visible');
    }
  }
  
  private setShotType(type: ShotType): void {
    this.aimingSystem.setShotType(type);
    
    this.hudElements.shotTypeButtons.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.type?.toUpperCase() === type);
    });
  }
  
  private fireProjectile(): void {
    if (!this.aimingSystem.isActive()) return;
    
    const projectile = this.aimingSystem.fire();
    if (!projectile) return;
    
    this.projectiles.set(projectile.id, projectile);
    this.physicsSystem.addProjectile(projectile);
    this.sceneManager.add(projectile.getObject3D());
    this.sceneManager.add(projectile.getTrailLine());
    
    this.activeProjectile = projectile;
    this.isFollowingProjectile = true;
    
    this.aimingSystem.stopAiming();
    this.hudElements.aimingUI.classList.remove('visible');
    
    this.turnSystem.recordAction();
  }
  
  private update(deltaTime: number): void {
    const mouseWorldPos = this.inputManager.mouseWorldPosition;
    const collisions = this.physicsSystem.update(deltaTime, mouseWorldPos);
    
    for (const collision of collisions) {
      const projectile = this.getProjectileAtPoint(collision.point);
      if (projectile) {
        this.damageSystem.processCollision(collision, projectile);
        this.cleanupProjectile(projectile);
      }
    }
    
    if (this.isFollowingProjectile && this.activeProjectile) {
      if (!this.activeProjectile.active) {
        this.isFollowingProjectile = false;
        this.activeProjectile = null;
        this.sceneManager.resetCamera();
      } else {
        this.sceneManager.followTarget(this.activeProjectile.position, 0.1);
      }
    }
    
    this.cleanupInactiveProjectiles();
  }
  
  private getProjectileAtPoint(point: THREE.Vector3): Projectile | null {
    for (const projectile of this.projectiles.values()) {
      if (projectile.position.distanceTo(point) < 1) {
        return projectile;
      }
    }
    return null;
  }
  
  private cleanupProjectile(projectile: Projectile): void {
    this.projectiles.delete(projectile.id);
    this.physicsSystem.removeProjectile(projectile.id);
    this.sceneManager.remove(projectile.getObject3D());
    this.sceneManager.remove(projectile.getTrailLine());
    projectile.dispose();
  }
  
  private cleanupInactiveProjectiles(): void {
    for (const [_id, projectile] of this.projectiles) {
      if (!projectile.active) {
        this.cleanupProjectile(projectile);
      }
    }
  }
  
  private checkWinCondition(): void {
    const player1Launchers = Array.from(this.cars.values())
      .filter(c => c.owner === PlayerID.PLAYER_1 && c.isLauncher());
    const player2Launchers = Array.from(this.cars.values())
      .filter(c => c.owner === PlayerID.PLAYER_2 && c.isLauncher());
    
    if (player1Launchers.length === 0) {
      this.announceWinner(PlayerID.PLAYER_2);
    } else if (player2Launchers.length === 0) {
      this.announceWinner(PlayerID.PLAYER_1);
    }
  }
  
  private announceWinner(player: PlayerID): void {
    const name = player === PlayerID.PLAYER_1 ? 'Player 1' : 'Player 2';
    alert(`${name} wins! All enemy launchers destroyed.`);
    this.gameLoop.pause();
  }
  
  private render(): void {
    this.sceneManager.update();
    this.sceneManager.render();
  }
  
  private updateTurnUI(): void {
    const player = this.turnSystem.getCurrentPlayer();
    const phase = this.turnSystem.getCurrentPhase();
    const playerName = player === PlayerID.PLAYER_1 ? 'Player 1' : 'Player 2';
    const playerClass = player === PlayerID.PLAYER_1 ? 'player-1' : 'player-2';
    
    this.hudElements.playerName.textContent = playerName;
    this.hudElements.playerName.className = `player-name ${playerClass}`;
    this.hudElements.phase.textContent = `${phase} Phase - Turn ${this.turnSystem.getTurnNumber()}`;
  }
  
  private updateCarInfoUI(): void {
    if (!this.selectedCar) {
      this.hudElements.carInfo.classList.remove('visible');
      return;
    }
    
    this.hudElements.carInfo.classList.add('visible');
    
    const car = this.selectedCar;
    const typeName = CarType[car.stats.type];
    
    this.hudElements.carName.textContent = typeName;
    this.hudElements.carHp.textContent = `${car.stats.hp} / ${car.stats.maxHp}`;
    this.hudElements.carType.textContent = typeName;
    
    if (car.isGenerator()) {
      const stats = car.stats as GeneratorStats;
      this.hudElements.carEnergyStat.style.display = 'flex';
      this.hudElements.carEnergy.textContent = `${stats.currentEnergy} / ${stats.maxEnergy}`;
      this.hudElements.carDamageStat.style.display = 'none';
      this.hudElements.carRangeStat.style.display = 'none';
    } else if (car.isLauncher()) {
      const stats = car.stats as LauncherStats;
      this.hudElements.carEnergyStat.style.display = 'none';
      this.hudElements.carDamageStat.style.display = 'flex';
      this.hudElements.carDamage.textContent = `${stats.damage}`;
      this.hudElements.carRangeStat.style.display = 'flex';
      this.hudElements.carRange.textContent = `${stats.range}"`;
    } else {
      this.hudElements.carEnergyStat.style.display = 'none';
      this.hudElements.carDamageStat.style.display = 'none';
      this.hudElements.carRangeStat.style.display = 'none';
    }
  }
  
  private updateAimingUI(): void {
    const state = this.aimingSystem.getState();
    
    const powerPercent = Math.round(state.power * 100);
    this.hudElements.powerFill.style.width = `${powerPercent}%`;
    this.hudElements.powerValue.textContent = `${powerPercent}%`;
    
    const angleDeg = Math.round(state.elevation * 180 / Math.PI);
    this.hudElements.aimAngle.textContent = `${angleDeg}°`;
    
    const distance = this.aimingSystem.getEstimatedDistance();
    this.hudElements.aimDistance.textContent = `${distance.toFixed(1)}"`;
    
    this.hudElements.shotTypeButtons.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.type?.toUpperCase() === state.shotType);
    });
  }
  
  public start(): void {
    this.gameLoop.start();
    this.updateTurnUI();
  }
  
  public dispose(): void {
    this.gameLoop.stop();
    this.inputManager.dispose();
    this.sceneManager.dispose();
    
    for (const car of this.cars.values()) {
      car.dispose();
    }
    for (const projectile of this.projectiles.values()) {
      projectile.dispose();
    }
  }
}
