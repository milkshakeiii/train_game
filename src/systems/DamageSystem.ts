import * as THREE from 'three';
import { TrainCar } from '../entities/TrainCar';
import { Projectile } from '../entities/Projectile';
import { CollisionResult } from './PhysicsSystem';

type DamageCallback = (car: TrainCar, damage: number, destroyed: boolean) => void;

export class DamageSystem {
  private onDamageCallbacks: DamageCallback[] = [];
  
  public processCollision(collision: CollisionResult, projectile: Projectile): void {
    if (collision.type !== 'car' || !collision.target) return;
    
    const car = collision.target as TrainCar;
    const destroyed = car.takeDamage(projectile.damage);
    
    this.createHitEffect(collision.point);
    this.notifyDamage(car, projectile.damage, destroyed);
  }
  
  private createHitEffect(position: THREE.Vector3): void {
    console.log(`Hit effect at ${position.x.toFixed(1)}, ${position.y.toFixed(1)}, ${position.z.toFixed(1)}`);
  }
  
  public onDamage(callback: DamageCallback): () => void {
    this.onDamageCallbacks.push(callback);
    return () => {
      const index = this.onDamageCallbacks.indexOf(callback);
      if (index > -1) this.onDamageCallbacks.splice(index, 1);
    };
  }
  
  private notifyDamage(car: TrainCar, damage: number, destroyed: boolean): void {
    for (const cb of this.onDamageCallbacks) {
      cb(car, damage, destroyed);
    }
  }
}
