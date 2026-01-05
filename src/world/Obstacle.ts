import * as THREE from 'three';
import { COLORS } from '../constants';

export interface ObstacleConfig {
  position: THREE.Vector3;
  size: THREE.Vector3;
  color?: number;
  name?: string;
}

export class Obstacle {
  public id: string;
  public mesh: THREE.Mesh;
  public bounds: THREE.Box3;
  public position: THREE.Vector3;
  public size: THREE.Vector3;
  
  constructor(config: ObstacleConfig) {
    this.id = `obstacle_${Math.random().toString(36).substr(2, 9)}`;
    this.position = config.position.clone();
    this.size = config.size.clone();
    
    this.mesh = this.createMesh(config.color ?? COLORS.OBSTACLE);
    this.mesh.name = config.name ?? this.id;
    
    this.bounds = new THREE.Box3().setFromObject(this.mesh);
  }
  
  private createMesh(color: number): THREE.Mesh {
    const geometry = new THREE.BoxGeometry(this.size.x, this.size.y, this.size.z);
    const material = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.8,
      metalness: 0.1,
    });
    
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.copy(this.position);
    mesh.position.y += this.size.y / 2;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    
    return mesh;
  }
  
  public containsPoint(point: THREE.Vector3): boolean {
    return this.bounds.containsPoint(point);
  }
  
  public intersectsRay(ray: THREE.Ray): THREE.Vector3 | null {
    const intersection = new THREE.Vector3();
    if (ray.intersectBox(this.bounds, intersection)) {
      return intersection;
    }
    return null;
  }
  
  public getObject3D(): THREE.Mesh {
    return this.mesh;
  }
}

export class ObstacleFactory {
  static createBox(x: number, z: number, width: number, depth: number, height: number): Obstacle {
    return new Obstacle({
      position: new THREE.Vector3(x, 0, z),
      size: new THREE.Vector3(width, height, depth),
    });
  }
  
  static createTallBox(x: number, z: number, size: number = 6): Obstacle {
    return new Obstacle({
      position: new THREE.Vector3(x, 0, z),
      size: new THREE.Vector3(size, size * 1.5, size),
      color: 0x7B5B3A,
    });
  }
  
  static createWideBox(x: number, z: number, width: number = 10, depth: number = 6): Obstacle {
    return new Obstacle({
      position: new THREE.Vector3(x, 0, z),
      size: new THREE.Vector3(width, 4, depth),
      color: 0x9B7B5B,
    });
  }
  
  static createRamp(x: number, z: number): Obstacle {
    return new Obstacle({
      position: new THREE.Vector3(x, 0, z),
      size: new THREE.Vector3(8, 3, 12),
      color: 0x6B5B4B,
    });
  }
}
