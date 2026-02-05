
export interface Point {
  x: number;
  y: number;
}

export interface PhysicsMetrics {
  t: number[]; // Kinetic Energy across path
  v: number[]; // Potential Energy across path
  l: number[]; // Lagrangian L = T - V
  s: number;   // Total Action (Integral of L)
}

export class PhysicsEngine {
  gridSize: { cols: number; rows: number };
  potentialField: number[][];

  constructor(cols: number, rows: number) {
    this.gridSize = { cols, rows };
    this.potentialField = Array(rows).fill(0).map(() => Array(cols).fill(0.5));
  }

  /**
   * Generates Potential Field V(x,y)
   */
  generateField(rain: number, temp: number, drought: number, humidity: number, conflictPoints: Point[]) {
    for (let r = 0; r < this.gridSize.rows; r++) {
      for (let c = 0; c < this.gridSize.cols; c++) {
        const x = c / this.gridSize.cols;
        const y = r / this.gridSize.rows;

        // V = Environment Costs (Drought/Temp) - Benefits (Rain/Humidity)
        let v = (temp / 55) * 0.4 + (drought * 0.5) - (rain / 120) - (humidity / 250);

        // Conflict Peaks (Strong Repellors)
        conflictPoints.forEach(p => {
          const dist = Math.sqrt(Math.pow(x - p.x, 2) + Math.pow(y - p.y, 2));
          v += 1.5 * Math.exp(-dist * 15); 
        });

        // Water Valleys (Strong Attractors)
        const waterSource = { x: 0.8, y: 0.2 };
        const distWater = Math.sqrt(Math.pow(x - waterSource.x, 2) + Math.pow(y - waterSource.y, 2));
        v -= 0.7 * Math.exp(-distWater * 5);

        this.potentialField[r][c] = Math.max(0.05, Math.min(1.5, v));
      }
    }
    return this.potentialField;
  }

  /**
   * Computes the Lagrangian physics for a given trajectory.
   * L = T - V, where T = Kinetic (0.5 * v^2) and V = Potential (Map Cost)
   */
  computePhysics(path: Point[]): PhysicsMetrics {
    const t: number[] = [];
    const v: number[] = [];
    const l: number[] = [];
    let totalS = 0;

    for (let i = 0; i < path.length; i++) {
      const p = path[i];
      const prev = path[i - 1] || p;

      // 1. Calculate Kinetic Energy T (Proxy: squared velocity)
      const dx = p.x - prev.x;
      const dy = p.y - prev.y;
      const velSq = (dx * dx + dy * dy) * 1000; // Scaled for visibility
      const kinetic = 0.5 * velSq;

      // 2. Calculate Potential Energy V (Sample field)
      const gridR = Math.min(this.gridSize.rows - 1, Math.max(0, Math.floor(p.y * this.gridSize.rows)));
      const gridC = Math.min(this.gridSize.cols - 1, Math.max(0, Math.floor(p.x * this.gridSize.cols)));
      const potential = this.potentialField[gridR][gridC];

      // 3. Lagrangian L = T - V
      const lagrange = kinetic - potential;

      t.push(kinetic);
      v.push(potential);
      l.push(lagrange);
      totalS += lagrange;
    }

    return { t, v, l, s: totalS };
  }

  /**
   * Finds the path that minimizes Action S using A*
   */
  solveLagrangianPath(start: Point, end: Point): Point[] {
    const startNode = { r: Math.floor(start.y * (this.gridSize.rows-1)), c: Math.floor(start.x * (this.gridSize.cols-1)) };
    const endNode = { r: Math.floor(end.y * (this.gridSize.rows-1)), c: Math.floor(end.x * (this.gridSize.cols-1)) };

    const openSet: any[] = [{ ...startNode, g: 0, h: 0, f: 0, parent: null }];
    const closedSet = new Set<string>();

    while (openSet.length > 0) {
      openSet.sort((a, b) => a.f - b.f);
      const current = openSet.shift();

      if (current.r === endNode.r && current.c === endNode.c) {
        const path: Point[] = [];
        let curr = current;
        while (curr) {
          path.push({ x: curr.c / this.gridSize.cols, y: curr.r / this.gridSize.rows });
          curr = curr.parent;
        }
        return path.reverse();
      }

      const key = `${current.r},${current.c}`;
      if (closedSet.has(key)) continue;
      closedSet.add(key);

      const dr = [-1, 1, 0, 0, -1, -1, 1, 1];
      const dc = [0, 0, -1, 1, -1, 1, -1, 1];

      for (let i = 0; i < 8; i++) {
        const nr = current.r + dr[i];
        const nc = current.c + dc[i];

        if (nr >= 0 && nr < this.gridSize.rows && nc >= 0 && nc < this.gridSize.cols) {
          // Cost is the Potential Energy V at that cell
          const vCost = this.potentialField[nr][nc];
          const g = current.g + vCost;
          const h = Math.sqrt(Math.pow(nr - endNode.r, 2) + Math.pow(nc - endNode.c, 2)) * 0.1;
          openSet.push({ r: nr, c: nc, g, h, f: g + h, parent: current });
        }
      }
    }
    return [start, end];
  }
}
