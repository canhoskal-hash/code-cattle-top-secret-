
export interface MLAlgorithmRecommendation {
  name: string;
  suitability: string;
  architectureDetails: string[];
  dataRequirements: string[];
  citationLink: string;
}

export interface MapLayer {
  id: string;
  name: string;
  type: 'rangeland' | 'cattle_density' | 'prediction' | 'conflict';
  visible: boolean;
  opacity: number;
}

export interface RegionMetric {
  label: string;
  value: number;
  unit: string;
  trend: 'up' | 'down' | 'stable';
  status?: 'normal' | 'warning' | 'critical';
}

export interface LagrangianData {
  time: string;
  predictedAction: number;
  actualAction: number;
  naturalness: number;
  entropy: number;
}
