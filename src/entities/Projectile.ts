import * as THREE from 'three';
import { ShotType, PlayerID } from '../types';
import { SHOT_TYPES, PHYSICS } from '../constants';

export interface ProjectileConfig {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  shotType: ShotType;
  damage: number;
  owner: PlayerID;
  sourceCarId: string;
}

export class Projectile {
  public id: string;
  public mesh: THREE.Mesh;
  public position: THREE.Vector3;
  public velocity: THREE.Vector3;
  public shotType: ShotType;
  public damage: number;
  public owner: PlayerID;
  public sourceCarId: string;
  public active: boolean = true;
  public trail: THREE.Vector3[] = [];
  public curveTarget: THREE.Vector3 | null = null;
  
  private trailLine: THREE.Line;
  private trailMaterial: THREE.LineBasicMaterial;
  private maxTrailLength: number = 50;
  
  constructor(config: ProjectileConfig) {
    this.id = `projectile_${Math.random().toString(36).substr(2, 9)}`;
    this.position = config.position.clone();
    this.velocity = config.velocity.clone();
    this.shotType = config.shotType;
    this.damage = config.damage;
    this.owner = config.owner;
    this.sourceCarId = config.sourceCarId;
    
    this.mesh = this.createMesh();
    this.mesh.position.copy(this.position);
    
    const trailConfig = SHOT_TYPES[this.shotType];
    this.trailMaterial = new THREE.LineBasicMaterial({
      color: trailConfig.trailColor,
      transparent: true,
      opacity: 0.6,
    });
    
    const trailGeometry = new THREE.BufferGeometry();
    this.trailLine = new THREE.Line(trailGeometry, this.trailMaterial);
  }
  
  private createMesh(): THREE.Mesh {
    const shotConfig = SHOT_TYPES[this.shotType];
    const geometry = new THREE.SphereGeometry(0.3, 16, 16);
    const material = new THREE.MeshStandardMaterial({
      color: shotConfig.color,
      emissive: shotConfig.color,
      emissiveIntensity: 0.5,
      roughness: 0.3,
      metalness: 0.7,
    });
    
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.name = this.id;
    
    return mesh;
  }
  
  public update(deltaTime: number, mouseWorldPos?: THREE.Vector3): void {
    if (!this.active) return;
    
    const shotConfig = SHOT_TYPES[this.shotType];
    const gravity = new THREE.Vector3(0, -PHYSICS.GRAVITY * shotConfig.gravityMultiplier, 0);
    
    this.velocity.add(gravity.multiplyScalar(deltaTime));
    
    if (this.shotType === ShotType.CURVE && mouseWorldPos) {
      const toMouse = new THREE.Vector3()
        .subVectors(mouseWorldPos, this.position)
        .normalize();
      
      const curveForce = toMouse.multiplyScalar(SHOT_TYPES.CURVE.curveStrength * deltaTime * 50);
      this.velocity.add(curveForce);
    }
    
    const speed = this.velocity.length();
    if (speed > PHYSICS.MAX_PROJECTILE_SPEED) {
      this.velocity.normalize().multiplyScalar(PHYSICS.MAX_PROJECTILE_SPEED);
    }
    
    this.position.add(this.velocity.clone().multiplyScalar(deltaTime));
    this.mesh.position.copy(this.position);
    
    this.mesh.lookAt(this.position.clone().add(this.velocity));
    
    this.trail.push(this.position.clone());
    if (this.trail.length > this.maxTrailLength) {
      this.trail.shift();
    }
    this.updateTrail();
  }
  
  private updateTrail(): void {
    if (this.trail.length < 2) return;
    
    const positions = new Float32Array(this.trail.length * 3);
    this.trail.forEach((point, i) => {
      positions[i * 3] = point.x;
      positions[i * 3 + 1] = point.y;
      positions[i * 3 + 2] = point.z;
    });
    
    this.trailLine.geometry.setAttribute(
      'position',
      new THREE.BufferAttribute(positions, 3)
    );
    this.trailLine.geometry.attributes.position.needsUpdate = true;
  }
  
  public deactivate(): void {
    this.active = false;
    this.mesh.visible = false;
    this.trailLine.visible = false;
  }
  
  public getTrailLine(): THREE.Line {
    return this.trailLine;
  }
  
  public getObject3D(): THREE.Mesh {
    return this.mesh;
  }
  
  public getBoundingSphere(): THREE.Sphere {
    return new THREE.Sphere(this.position, 0.3);
  }
  
  public dispose(): void {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    this.trailLine.geometry.dispose();
    this.trailMaterial.dispose();
  }
}
