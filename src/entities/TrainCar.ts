import * as THREE from 'three';
import { CAR, COLORS } from '../constants';
import { CarType, AnyCarStats, PlayerID, LauncherStats, GeneratorStats, EngineStats, BuilderStats } from '../types';

export class TrainCar {
  public id: string;
  public stats: AnyCarStats;
  public mesh: THREE.Group;
  public owner: PlayerID;
  public isSelected: boolean = false;
  public trainId: string | null = null;
  
  private bodyMesh: THREE.Mesh;
  private selectionIndicator: THREE.Mesh;
  private hpBar: THREE.Group;
  private originalColor: number;
  
  constructor(stats: AnyCarStats, owner: PlayerID, position: THREE.Vector3, rotation: number = 0) {
    this.id = `car_${Math.random().toString(36).substr(2, 9)}`;
    this.stats = { ...stats };
    this.owner = owner;
    
    this.originalColor = this.getColorForType(stats.type);
    this.mesh = this.createMesh();
    this.bodyMesh = this.mesh.getObjectByName('body') as THREE.Mesh;
    this.selectionIndicator = this.mesh.getObjectByName('selection') as THREE.Mesh;
    this.hpBar = this.mesh.getObjectByName('hpBar') as THREE.Group;
    
    this.mesh.position.copy(position);
    this.mesh.rotation.y = rotation;
    
    this.updateHPBar();
  }
  
  private getColorForType(type: CarType): number {
    switch (type) {
      case CarType.ENGINE: return COLORS.ENGINE;
      case CarType.GENERATOR: return COLORS.GENERATOR;
      case CarType.LAUNCHER: return COLORS.LAUNCHER;
      case CarType.BUILDER: return COLORS.BUILDER;
    }
  }
  
  private createMesh(): THREE.Group {
    const group = new THREE.Group();
    group.name = this.id;
    
    const bodyGeometry = new THREE.BoxGeometry(CAR.LENGTH, CAR.HEIGHT * 0.7, CAR.WIDTH);
    const bodyMaterial = new THREE.MeshStandardMaterial({
      color: this.originalColor,
      roughness: 0.6,
      metalness: 0.3,
    });
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.position.y = CAR.HEIGHT * 0.5;
    body.castShadow = true;
    body.receiveShadow = true;
    body.name = 'body';
    group.add(body);
    
    const ownerColor = this.owner === PlayerID.PLAYER_1 ? COLORS.PLAYER_1 : COLORS.PLAYER_2;
    const stripeGeometry = new THREE.BoxGeometry(CAR.LENGTH * 0.8, CAR.HEIGHT * 0.15, CAR.WIDTH + 0.02);
    const stripeMaterial = new THREE.MeshStandardMaterial({ color: ownerColor });
    const stripe = new THREE.Mesh(stripeGeometry, stripeMaterial);
    stripe.position.y = CAR.HEIGHT * 0.75;
    stripe.name = 'stripe';
    group.add(stripe);
    
    this.addWheels(group);
    this.addTypeIndicator(group);
    this.addSelectionIndicator(group);
    this.addHPBar(group);
    
    return group;
  }
  
  private addWheels(group: THREE.Group): void {
    const wheelGeometry = new THREE.CylinderGeometry(CAR.WHEEL_RADIUS, CAR.WHEEL_RADIUS, 0.1, 16);
    const wheelMaterial = new THREE.MeshStandardMaterial({ color: 0x333333 });
    
    const wheelPositions = [
      { x: -CAR.LENGTH * 0.35, z: CAR.WIDTH * 0.5 },
      { x: -CAR.LENGTH * 0.35, z: -CAR.WIDTH * 0.5 },
      { x: CAR.LENGTH * 0.35, z: CAR.WIDTH * 0.5 },
      { x: CAR.LENGTH * 0.35, z: -CAR.WIDTH * 0.5 },
    ];
    
    wheelPositions.forEach((pos, i) => {
      const wheel = new THREE.Mesh(wheelGeometry, wheelMaterial);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(pos.x, CAR.WHEEL_RADIUS, pos.z);
      wheel.name = `wheel_${i}`;
      group.add(wheel);
    });
  }
  
  private addTypeIndicator(group: THREE.Group): void {
    let indicatorGeometry: THREE.BufferGeometry;
    
    switch (this.stats.type) {
      case CarType.LAUNCHER:
        indicatorGeometry = new THREE.ConeGeometry(0.15, 0.4, 8);
        break;
      case CarType.GENERATOR:
        indicatorGeometry = new THREE.CylinderGeometry(0.2, 0.2, 0.3, 8);
        break;
      case CarType.ENGINE:
        indicatorGeometry = new THREE.BoxGeometry(0.4, 0.25, 0.25);
        break;
      case CarType.BUILDER:
        indicatorGeometry = new THREE.OctahedronGeometry(0.2);
        break;
    }
    
    const indicatorMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: this.originalColor,
      emissiveIntensity: 0.3,
    });
    
    const indicator = new THREE.Mesh(indicatorGeometry, indicatorMaterial);
    indicator.position.y = CAR.HEIGHT * 1.0;
    indicator.name = 'typeIndicator';
    
    if (this.stats.type === CarType.LAUNCHER) {
      indicator.rotation.x = -Math.PI / 4;
      indicator.position.x = CAR.LENGTH * 0.2;
    }
    
    group.add(indicator);
  }
  
  private addSelectionIndicator(group: THREE.Group): void {
    const ringGeometry = new THREE.RingGeometry(CAR.LENGTH * 0.6, CAR.LENGTH * 0.7, 32);
    const ringMaterial = new THREE.MeshBasicMaterial({
      color: COLORS.SELECTION,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
    });
    
    const ring = new THREE.Mesh(ringGeometry, ringMaterial);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.05;
    ring.name = 'selection';
    group.add(ring);
  }
  
  private addHPBar(group: THREE.Group): void {
    const hpBarGroup = new THREE.Group();
    hpBarGroup.name = 'hpBar';
    hpBarGroup.position.y = CAR.HEIGHT * 1.3;
    
    const bgGeometry = new THREE.PlaneGeometry(CAR.LENGTH * 0.9, 0.15);
    const bgMaterial = new THREE.MeshBasicMaterial({ color: 0x333333, side: THREE.DoubleSide });
    const bg = new THREE.Mesh(bgGeometry, bgMaterial);
    bg.name = 'hpBg';
    hpBarGroup.add(bg);
    
    const fillGeometry = new THREE.PlaneGeometry(CAR.LENGTH * 0.85, 0.1);
    const fillMaterial = new THREE.MeshBasicMaterial({ color: 0x00ff00, side: THREE.DoubleSide });
    const fill = new THREE.Mesh(fillGeometry, fillMaterial);
    fill.position.z = 0.01;
    fill.name = 'hpFill';
    hpBarGroup.add(fill);
    
    group.add(hpBarGroup);
  }
  
  public updateHPBar(): void {
    const fill = this.hpBar.getObjectByName('hpFill') as THREE.Mesh;
    if (!fill) return;
    
    const hpPercent = this.stats.hp / this.stats.maxHp;
    fill.scale.x = hpPercent;
    fill.position.x = (1 - hpPercent) * CAR.LENGTH * -0.425;
    
    const material = fill.material as THREE.MeshBasicMaterial;
    if (hpPercent > 0.6) {
      material.color.setHex(0x00ff00);
    } else if (hpPercent > 0.3) {
      material.color.setHex(0xffff00);
    } else {
      material.color.setHex(0xff0000);
    }
  }
  
  public setSelected(selected: boolean): void {
    this.isSelected = selected;
    const material = this.selectionIndicator.material as THREE.MeshBasicMaterial;
    material.opacity = selected ? 0.8 : 0;
  }
  
  public takeDamage(amount: number): boolean {
    this.stats.hp = Math.max(0, this.stats.hp - amount);
    this.updateHPBar();
    this.flashDamage();
    return this.stats.hp <= 0;
  }
  
  public heal(amount: number): void {
    this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + amount);
    this.updateHPBar();
  }
  
  private flashDamage(): void {
    const material = this.bodyMesh.material as THREE.MeshStandardMaterial;
    const originalEmissive = material.emissive.getHex();
    
    material.emissive.setHex(0xff0000);
    material.emissiveIntensity = 0.5;
    
    setTimeout(() => {
      material.emissive.setHex(originalEmissive);
      material.emissiveIntensity = 0;
    }, 150);
  }
  
  public getPosition(): THREE.Vector3 {
    return this.mesh.position.clone();
  }
  
  public setPosition(position: THREE.Vector3): void {
    this.mesh.position.copy(position);
  }
  
  public getRotation(): number {
    return this.mesh.rotation.y;
  }
  
  public setRotation(rotation: number): void {
    this.mesh.rotation.y = rotation;
  }
  
  public isLauncher(): this is TrainCar & { stats: LauncherStats } {
    return this.stats.type === CarType.LAUNCHER;
  }
  
  public isGenerator(): this is TrainCar & { stats: GeneratorStats } {
    return this.stats.type === CarType.GENERATOR;
  }
  
  public isEngine(): this is TrainCar & { stats: EngineStats } {
    return this.stats.type === CarType.ENGINE;
  }
  
  public isBuilder(): this is TrainCar & { stats: BuilderStats } {
    return this.stats.type === CarType.BUILDER;
  }
  
  public getObject3D(): THREE.Group {
    return this.mesh;
  }
  
  public dispose(): void {
    this.mesh.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
        if (Array.isArray(child.material)) {
          child.material.forEach(m => m.dispose());
        } else {
          child.material.dispose();
        }
      }
    });
  }
}
