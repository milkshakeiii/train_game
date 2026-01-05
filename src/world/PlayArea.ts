import * as THREE from 'three';
import { PLAY_AREA, COLORS } from '../constants';

export class PlayArea {
  public ground: THREE.Mesh;
  public gridHelper: THREE.GridHelper;
  private group: THREE.Group;
  
  constructor() {
    this.group = new THREE.Group();
    this.ground = this.createGround();
    this.gridHelper = this.createGrid();
    
    this.group.add(this.ground);
    this.group.add(this.gridHelper);
  }
  
  private createGround(): THREE.Mesh {
    const geometry = new THREE.PlaneGeometry(PLAY_AREA.WIDTH, PLAY_AREA.DEPTH);
    const material = new THREE.MeshStandardMaterial({
      color: COLORS.GROUND,
      roughness: 0.9,
      metalness: 0.1,
    });
    
    const ground = new THREE.Mesh(geometry, material);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(PLAY_AREA.WIDTH / 2, PLAY_AREA.GROUND_Y, PLAY_AREA.DEPTH / 2);
    ground.receiveShadow = true;
    ground.name = 'ground';
    
    return ground;
  }
  
  private createGrid(): THREE.GridHelper {
    const gridSize = Math.max(PLAY_AREA.WIDTH, PLAY_AREA.DEPTH);
    const divisions = Math.floor(gridSize / 2);
    
    const grid = new THREE.GridHelper(gridSize, divisions, COLORS.GRID, COLORS.GRID);
    grid.position.set(PLAY_AREA.WIDTH / 2, 0.01, PLAY_AREA.DEPTH / 2);
    (grid.material as THREE.Material).opacity = 0.3;
    (grid.material as THREE.Material).transparent = true;
    
    return grid;
  }
  
  public getObject3D(): THREE.Group {
    return this.group;
  }
  
  public getBounds(): THREE.Box3 {
    return new THREE.Box3(
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(PLAY_AREA.WIDTH, 50, PLAY_AREA.DEPTH)
    );
  }
  
  public isInBounds(position: THREE.Vector3): boolean {
    return (
      position.x >= 0 &&
      position.x <= PLAY_AREA.WIDTH &&
      position.z >= 0 &&
      position.z <= PLAY_AREA.DEPTH
    );
  }
}
