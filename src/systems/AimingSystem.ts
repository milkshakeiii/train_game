import * as THREE from 'three';
import { TrainCar } from '../entities/TrainCar';
import { Projectile, ProjectileConfig } from '../entities/Projectile';
import { ShotType, LauncherStats } from '../types';
import { SHOT_TYPES, PHYSICS, INCHES_TO_UNITS } from '../constants';

export interface AimState {
  active: boolean;
  sourceCar: TrainCar | null;
  direction: THREE.Vector3;
  elevation: number;
  azimuth: number;
  power: number;
  shotType: ShotType;
}

export class AimingSystem {
  private state: AimState = {
    active: false,
    sourceCar: null,
    direction: new THREE.Vector3(1, 0, 0),
    elevation: Math.PI / 6,
    azimuth: 0,
    power: 0.5,
    shotType: ShotType.STRAIGHT,
  };
  
  private trajectoryLine: THREE.Line;
  private trajectoryPoints: THREE.Vector3[] = [];
  private aimArrow: THREE.ArrowHelper;
  private rangeIndicator: THREE.Mesh;
  
  constructor() {
    const trajectoryGeometry = new THREE.BufferGeometry();
    const trajectoryMaterial = new THREE.LineDashedMaterial({
      color: 0x00ff00,
      dashSize: 0.5,
      gapSize: 0.25,
      transparent: true,
      opacity: 0.8,
    });
    this.trajectoryLine = new THREE.Line(trajectoryGeometry, trajectoryMaterial);
    this.trajectoryLine.visible = false;
    
    this.aimArrow = new THREE.ArrowHelper(
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(),
      3,
      0x00ff00,
      0.5,
      0.3
    );
    this.aimArrow.visible = false;
    
    const rangeGeometry = new THREE.RingGeometry(0.5, 12, 64);
    const rangeMaterial = new THREE.MeshBasicMaterial({
      color: 0x00ff00,
      transparent: true,
      opacity: 0.15,
      side: THREE.DoubleSide,
    });
    this.rangeIndicator = new THREE.Mesh(rangeGeometry, rangeMaterial);
    this.rangeIndicator.rotation.x = -Math.PI / 2;
    this.rangeIndicator.visible = false;
  }
  
  public startAiming(car: TrainCar): boolean {
    if (!car.isLauncher()) return false;
    
    this.state.active = true;
    this.state.sourceCar = car;
    this.state.power = 0.5;
    
    const launcherStats = car.stats as LauncherStats;
    this.state.shotType = launcherStats.shotType as ShotType;
    
    this.updateShotTypeVisuals();
    this.updateRangeIndicator(launcherStats.range);
    
    this.trajectoryLine.visible = true;
    this.aimArrow.visible = true;
    this.rangeIndicator.visible = true;
    
    return true;
  }
  
  public stopAiming(): void {
    this.state.active = false;
    this.state.sourceCar = null;
    
    this.trajectoryLine.visible = false;
    this.aimArrow.visible = false;
    this.rangeIndicator.visible = false;
  }
  
  public setShotType(type: ShotType): void {
    this.state.shotType = type;
    this.updateShotTypeVisuals();
  }
  
  public setPower(power: number): void {
    this.state.power = Math.max(0, Math.min(1, power));
  }
  
  public adjustPower(delta: number): void {
    this.setPower(this.state.power + delta);
  }
  
  public updateAim(targetWorldPos: THREE.Vector3): void {
    if (!this.state.active || !this.state.sourceCar) return;
    
    const sourcePos = this.state.sourceCar.getPosition();
    sourcePos.y += 1;
    
    const toTarget = new THREE.Vector3().subVectors(targetWorldPos, sourcePos);
    const horizontalDist = Math.sqrt(toTarget.x * toTarget.x + toTarget.z * toTarget.z);
    
    this.state.azimuth = Math.atan2(toTarget.x, toTarget.z);
    
    const baseElevation = Math.atan2(toTarget.y, horizontalDist);
    switch (this.state.shotType) {
      case ShotType.STRAIGHT:
        this.state.elevation = Math.max(0, Math.min(Math.PI / 6, baseElevation + 0.1));
        break;
      case ShotType.LOB:
        this.state.elevation = Math.max(Math.PI / 6, Math.min(Math.PI / 2.5, baseElevation + Math.PI / 4));
        break;
      case ShotType.CURVE:
        this.state.elevation = Math.max(0, Math.min(Math.PI / 3, baseElevation + 0.2));
        break;
    }
    
    this.state.direction.set(
      Math.sin(this.state.azimuth) * Math.cos(this.state.elevation),
      Math.sin(this.state.elevation),
      Math.cos(this.state.azimuth) * Math.cos(this.state.elevation)
    ).normalize();
    
    this.updateTrajectoryPreview();
    this.updateAimArrow();
    this.updateRangeIndicatorPosition();
  }
  
  private updateTrajectoryPreview(): void {
    if (!this.state.sourceCar) return;
    
    const sourcePos = this.state.sourceCar.getPosition().clone();
    sourcePos.y += 1;
    
    const speed = PHYSICS.MIN_PROJECTILE_SPEED + 
      (PHYSICS.MAX_PROJECTILE_SPEED - PHYSICS.MIN_PROJECTILE_SPEED) * this.state.power;
    const velocity = this.state.direction.clone().multiplyScalar(speed);
    
    this.trajectoryPoints = this.calculateTrajectory(sourcePos, velocity, 100);
    
    const positions = new Float32Array(this.trajectoryPoints.length * 3);
    this.trajectoryPoints.forEach((point, i) => {
      positions[i * 3] = point.x;
      positions[i * 3 + 1] = point.y;
      positions[i * 3 + 2] = point.z;
    });
    
    this.trajectoryLine.geometry.setAttribute(
      'position',
      new THREE.BufferAttribute(positions, 3)
    );
    this.trajectoryLine.geometry.attributes.position.needsUpdate = true;
    this.trajectoryLine.computeLineDistances();
  }
  
  private calculateTrajectory(startPos: THREE.Vector3, startVelocity: THREE.Vector3, steps: number): THREE.Vector3[] {
    const points: THREE.Vector3[] = [];
    const pos = startPos.clone();
    const vel = startVelocity.clone();
    const dt = 0.05;
    
    const shotConfig = SHOT_TYPES[this.state.shotType];
    const gravity = new THREE.Vector3(0, -PHYSICS.GRAVITY * shotConfig.gravityMultiplier, 0);
    
    for (let i = 0; i < steps; i++) {
      points.push(pos.clone());
      
      vel.add(gravity.clone().multiplyScalar(dt));
      pos.add(vel.clone().multiplyScalar(dt));
      
      if (pos.y < 0) break;
    }
    
    return points;
  }
  
  private updateAimArrow(): void {
    if (!this.state.sourceCar) return;
    
    const sourcePos = this.state.sourceCar.getPosition().clone();
    sourcePos.y += 1;
    
    this.aimArrow.position.copy(sourcePos);
    this.aimArrow.setDirection(this.state.direction);
    this.aimArrow.setLength(2 + this.state.power * 3, 0.5, 0.3);
  }
  
  private updateRangeIndicatorPosition(): void {
    if (!this.state.sourceCar) return;
    
    const sourcePos = this.state.sourceCar.getPosition();
    this.rangeIndicator.position.set(sourcePos.x, 0.1, sourcePos.z);
  }
  
  private updateRangeIndicator(range: number): void {
    const rangeUnits = range * INCHES_TO_UNITS;
    this.rangeIndicator.geometry.dispose();
    this.rangeIndicator.geometry = new THREE.RingGeometry(0.5, rangeUnits, 64);
  }
  
  private updateShotTypeVisuals(): void {
    const shotConfig = SHOT_TYPES[this.state.shotType];
    
    (this.trajectoryLine.material as THREE.LineDashedMaterial).color.setHex(shotConfig.color);
    this.aimArrow.setColor(shotConfig.color);
    (this.rangeIndicator.material as THREE.MeshBasicMaterial).color.setHex(shotConfig.color);
  }
  
  public fire(): Projectile | null {
    if (!this.state.active || !this.state.sourceCar || !this.state.sourceCar.isLauncher()) {
      return null;
    }
    
    const launcherStats = this.state.sourceCar.stats as LauncherStats;
    const sourcePos = this.state.sourceCar.getPosition().clone();
    sourcePos.y += 1;
    
    const speed = PHYSICS.MIN_PROJECTILE_SPEED + 
      (PHYSICS.MAX_PROJECTILE_SPEED - PHYSICS.MIN_PROJECTILE_SPEED) * this.state.power;
    const velocity = this.state.direction.clone().multiplyScalar(speed);
    
    const config: ProjectileConfig = {
      position: sourcePos,
      velocity,
      shotType: this.state.shotType,
      damage: launcherStats.damage,
      owner: this.state.sourceCar.owner,
      sourceCarId: this.state.sourceCar.id,
    };
    
    return new Projectile(config);
  }
  
  public getState(): Readonly<AimState> {
    return this.state;
  }
  
  public getObjects3D(): THREE.Object3D[] {
    return [this.trajectoryLine, this.aimArrow, this.rangeIndicator];
  }
  
  public isActive(): boolean {
    return this.state.active;
  }
  
  public getTrajectoryEndPoint(): THREE.Vector3 | null {
    if (this.trajectoryPoints.length === 0) return null;
    return this.trajectoryPoints[this.trajectoryPoints.length - 1].clone();
  }
  
  public getEstimatedDistance(): number {
    if (this.trajectoryPoints.length < 2 || !this.state.sourceCar) return 0;
    
    const start = this.state.sourceCar.getPosition();
    const end = this.trajectoryPoints[this.trajectoryPoints.length - 1];
    
    return Math.sqrt(
      Math.pow(end.x - start.x, 2) + Math.pow(end.z - start.z, 2)
    );
  }
}
