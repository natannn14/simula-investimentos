/**
 * Web Worker for Monte Carlo Simulation
 * 
 * Runs intensive Monte Carlo paths off the main thread.
 * Uses Box-Muller transform for standard normal distribution.
 */

// Box-Muller transform to generate standard normal random variable (mean=0, std=1)
function randomNormal(): number {
  let u = 0, v = 0;
  while(u === 0) u = Math.random(); // Converting [0,1) to (0,1)
  while(v === 0) v = Math.random();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

export interface MonteCarloInput {
  initialValue: number;
  monthlyContribution: number;
  contributionGrowthRate: number; // annual
  horizonMonths: number;
  monthlyReturnMean: number;
  monthlyVolatility: number; // std dev
  numSimulations: number;
}

export interface MonteCarloResult {
  percentiles: {
    p5: number[];
    p25: number[];
    p50: number[];
    p75: number[];
    p95: number[];
  };
  finalDistribution: number[]; // All final values to draw a histogram if needed
}

self.onmessage = (e: MessageEvent<MonteCarloInput>) => {
  const {
    initialValue,
    monthlyContribution,
    contributionGrowthRate,
    horizonMonths,
    monthlyReturnMean,
    monthlyVolatility,
    numSimulations
  } = e.data;

  // We want to return the values at each month for P5, P25, P50, P75, P95.
  // Instead of holding 10,000 arrays of length horizonMonths (which is huge),
  // we can transpose: for each month, keep an array of 10,000 values, sort them, 
  // and extract the percentiles.
  
  // Array of arrays: monthData[monthIndex][simIndex]
  const monthData: Float64Array[] = Array.from({ length: horizonMonths + 1 }, () => new Float64Array(numSimulations));
  
  // Initialize month 0
  for (let i = 0; i < numSimulations; i++) {
    monthData[0][i] = initialValue;
  }

  // Monthly contribution growth rate
  const monthlyContributionGrowth = Math.pow(1 + contributionGrowthRate, 1 / 12) - 1;
  
  // Perform simulation step-by-step
  // We process simulation batches to allow reporting progress
  const BATCH_SIZE = 500;
  let currentSim = 0;

  function runBatch() {
    const endSim = Math.min(currentSim + BATCH_SIZE, numSimulations);

    for (let sim = currentSim; sim < endSim; sim++) {
      let currentCapital = initialValue;
      let currentContrib = monthlyContribution;

      for (let month = 1; month <= horizonMonths; month++) {
        // Generate random return for this month
        const z = randomNormal();
        const r = monthlyReturnMean + z * monthlyVolatility;
        
        currentCapital = currentCapital * (1 + r) + currentContrib;
        currentContrib = currentContrib * (1 + monthlyContributionGrowth);
        
        monthData[month][sim] = currentCapital;
      }
    }

    currentSim = endSim;

    // Report progress (e.g. 0 to 90%)
    const progress = Math.round((currentSim / numSimulations) * 90);
    self.postMessage({ type: 'progress', progress });

    if (currentSim < numSimulations) {
      setTimeout(runBatch, 0);
    } else {
      finalize();
    }
  }

  function finalize() {
    self.postMessage({ type: 'progress', progress: 95 }); // Sorting phase

    // Extract percentiles
    const p5: number[] = new Array(horizonMonths + 1);
    const p25: number[] = new Array(horizonMonths + 1);
    const p50: number[] = new Array(horizonMonths + 1);
    const p75: number[] = new Array(horizonMonths + 1);
    const p95: number[] = new Array(horizonMonths + 1);

    const getPercentile = (sortedArr: Float64Array, p: number) => {
      const index = Math.max(0, Math.floor(p * (sortedArr.length - 1)));
      return sortedArr[index];
    };

    for (let month = 0; month <= horizonMonths; month++) {
      const arr = monthData[month];
      arr.sort(); // Float64Array inline sort is fast
      p5[month] = getPercentile(arr, 0.05);
      p25[month] = getPercentile(arr, 0.25);
      p50[month] = getPercentile(arr, 0.50);
      p75[month] = getPercentile(arr, 0.75);
      p95[month] = getPercentile(arr, 0.95);
    }

    const finalDistribution = Array.from(monthData[horizonMonths]);

    self.postMessage({ 
      type: 'complete', 
      result: {
        percentiles: { p5, p25, p50, p75, p95 },
        finalDistribution
      } as MonteCarloResult 
    });
  }

  // Start the first batch
  runBatch();
};
