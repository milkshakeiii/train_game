import * as THREE from 'three';
import { Projectile } from '../entities/Projectile';
import { TrainCar } from '../entities/TrainCar';
import { Obstacle } from '../world/Obstacle';
import { PLAY_AREA } from '../constants';

export interface CollisionResult {
  type: 'car' | 'obstacle' | 'ground' | 'outOfBounds';
  target?: TrainCar | Obstacle;
  point: THREE.Vector3;
}

export class PhysicsSystem {
  private projectiles: Map<string, Projectile> = new Map();
  private cars: Map<string, TrainCar> = new Map();
  private obstacles: Obstacle[] = [];
  
  public addProjectile(projectile: Projectile): void {
    this.projectiles.set(projectile.id, projectile);
  }
  
  public removeProjectile(id: string): void {
    this.projectiles.delete(id);
  }
  
  public registerCar(car: TrainCar): void {
    this.cars.set(car.id, car);
  }
  
  public unregisterCar(id: string): void {
    this.cars.delete(id);
  }
  
  public setObstacles(obstacles: Obstacle[]): void {
    this.obstacles = obstacles;
  }
  
  public update(deltaTime: number, mouseWorldPos?: THREE.Vector3): CollisionResult[] {
    const collisions: CollisionResult[] = [];
    
    for (const projectile of this.projectiles.values()) {
      if (!projectile.active) continue;
      
      projectile.update(deltaTime, mouseWorldPos);
      
      const collision = this.checkCollisions(projectile);
      if (collision) {
        projectile.deactivate();
        collisions.push(collision);
      }
    }
    
    return collisions;
  }
  
  private checkCollisions(projectile: Projectile): CollisionResult | null {
    const pos = projectile.position;
    
    if (pos.y <= PLAY_AREA.GROUND_Y) {
      return {
        type: 'ground',
        point: new THREE.Vector3(pos.x, PLAY_AREA.GROUND_Y, pos.z),
      };
    }
    
    if (
      pos.x < -10 || pos.x > PLAY_AREA.WIDTH + 10 ||
      pos.z < -10 || pos.z > PLAY_AREA.DEPTH + 10 ||
      pos.y > 100
    ) {
      return {
        type: 'outOfBounds',
        point: pos.clone(),
      };
    }
    
    const projectileSphere = projectile.getBoundingSphere();
    
    for (const car of this.cars.values()) {
      if (car.owner === projectile.owner) continue;
      
      const carBox = new THREE.Box3().setFromObject(car.mesh);
      if (carBox.intersectsSphere(projectileSphere)) {
        return {
          type: 'car',
          target: car,
          point: pos.clone(),
        };
      }
    }
    
    for (const obstacle of this.obstacles) {
      if (obstacle.bounds.intersectsSphere(projectileSphere)) {
        return {
          type: 'obstacle',
          target: obstacle,
          point: pos.clone(),
        };
      }
    }
    
    return null;
  }
  
  public raycast(origin: THREE.Vector3, direction: THREE.Vector3, maxDistance: number): CollisionResult | null {
    const ray = new THREE.Ray(origin, direction.normalize());
    let closestHit: CollisionResult | null = null;
    let closestDistance = maxDistance;
    
    for (const obstacle of this.obstacles) {
      const hit = obstacle.intersectsRay(ray);
      if (hit) {
        const distance = origin.distanceTo(hit);
        if (distance < closestDistance) {
          closestDistance = distance;
          closestHit = {
            type: 'obstacle',
            target: obstacle,
            point: hit,
          };
        }
      }
    }
    
    const groundT = -origin.y / direction.y;
    if (groundT > 0 && groundT < closestDistance) {
      const groundHit = origin.clone().add(direction.clone().multiplyScalar(groundT));
      if (
        groundHit.x >= 0 && groundHit.x <= PLAY_AREA.WIDTH &&
        groundHit.z >= 0 && groundHit.z <= PLAY_AREA.DEPTH
      ) {
        closestDistance = groundT;
        closestHit = {
          type: 'ground',
          point: groundHit,
        };
      }
    }
    
    return closestHit;
  }
  
  public getActiveProjectiles(): Projectile[] {
    return Array.from(this.projectiles.values()).filter(p => p.active);
  }
  
  public clearProjectiles(): void {
    for (const projectile of this.projectiles.values()) {
      projectile.dispose();
    }
    this.projectiles.clear();
  }
}
