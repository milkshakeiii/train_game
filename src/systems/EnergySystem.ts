import { TrainCar } from '../entities/TrainCar';
import { GeneratorStats, PlayerID } from '../types';

export class EnergySystem {
  private generators: Map<string, TrainCar> = new Map();
  
  public registerGenerator(car: TrainCar): void {
    if (car.isGenerator()) {
      this.generators.set(car.id, car);
    }
  }
  
  public unregisterGenerator(id: string): void {
    this.generators.delete(id);
  }
  
  public generateEnergy(owner: PlayerID): number {
    let totalGenerated = 0;
    
    for (const car of this.generators.values()) {
      if (car.owner !== owner || !car.isGenerator()) continue;
      
      const stats = car.stats as GeneratorStats;
      const spaceAvailable = stats.maxEnergy - stats.currentEnergy;
      const generated = Math.min(stats.energyPerTurn, spaceAvailable);
      
      stats.currentEnergy += generated;
      totalGenerated += generated;
    }
    
    return totalGenerated;
  }
  
  public getTotalEnergy(owner: PlayerID): number {
    let total = 0;
    
    for (const car of this.generators.values()) {
      if (car.owner !== owner || !car.isGenerator()) continue;
      total += (car.stats as GeneratorStats).currentEnergy;
    }
    
    return total;
  }
  
  public spendEnergy(owner: PlayerID, amount: number): boolean {
    const totalAvailable = this.getTotalEnergy(owner);
    if (totalAvailable < amount) return false;
    
    let remaining = amount;
    
    for (const car of this.generators.values()) {
      if (car.owner !== owner || !car.isGenerator() || remaining <= 0) continue;
      
      const stats = car.stats as GeneratorStats;
      const toSpend = Math.min(stats.currentEnergy, remaining);
      stats.currentEnergy -= toSpend;
      remaining -= toSpend;
    }
    
    return true;
  }
  
  public getGeneratorEnergy(carId: string): number {
    const car = this.generators.get(carId);
    if (!car || !car.isGenerator()) return 0;
    return (car.stats as GeneratorStats).currentEnergy;
  }
  
  public setGeneratorEnergy(carId: string, amount: number): void {
    const car = this.generators.get(carId);
    if (!car || !car.isGenerator()) return;
    
    const stats = car.stats as GeneratorStats;
    stats.currentEnergy = Math.max(0, Math.min(stats.maxEnergy, amount));
  }
}
