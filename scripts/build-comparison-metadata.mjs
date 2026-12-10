import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import {countComparisonCells,summaryPercentages} from '../src/comparison-summary.js';
import {validateResults} from '../src/results.js';
const root=fileURLToPath(new URL('../',import.meta.url));
const read=name=>JSON.parse(readFileSync(join(root,name),'utf8'));

export function correctErosionThresholdCopy(source) {
  const corrected={...source};
  for(const field of ['description','valueDescription','methodology']) if(typeof corrected[field]==='string') corrected[field]=corrected[field].replaceAll('at or below 0.01 km','below 0.01 km');
  return corrected;
}

export function buildComparisonMetadata({check=false}={}) {
  const integratedPairs=read('public/data/pairs.json');
  if(integratedPairs.every(pair=>pair.schema_version==='all8-r02-v1')) {
    assert.ok(check,'Integrated metadata is generated deliberately; use the integration generator, never an implicit build hook');
    const details=read('public/data/pair-details.json'),pop=read('public/data/summary-population.json');
    assert.equal(pop.regionCells,12715);
    for(const pair of integratedPairs){
      const rows=validateResults(read('public/'+pair.file.replace(/\.geojson$/,'.results.json')));
      assert.equal(rows.length,pair.canonicalCount);
      const summary=countComparisonCells(rows,pop.regionCells);
      assert.deepEqual(details[pair.label].summary,{...summary,populationId:pop.id});
      assert.equal(summary.mappedCells,pair.count);
      assert.deepEqual(details[pair.label].stats,summaryPercentages(summary));
    }
    return {comparisons:integratedPairs.length,regionCells:12715,check:true};
  }
  const evidencePath='fixtures/summary-population/sav_ais_legend.json';
  const evidenceBytes=readFileSync(join(root,evidencePath)),evidence=JSON.parse(evidenceBytes);
  assert.equal(evidence.cells_total,12715,'The reviewed regional population changed; confirm its provenance before rebuilding');
  const population={id:'apnep-h3-res7-regional-grid-20261111',regionCells:evidence.cells_total,gridResolution:7,
    denominator:'All regional analysis grid cells before per-comparison omissions',
    numerator:'Exported comparison records, independent of the current map extent and UI filter',
    omissions:'The seven established sources omit numerical both-zero cells. The marsh comparison retains mapped habitat and omits cells without that reference habitat. Other omissions can reflect source coverage; see each comparison for its domain.',
    unavailable:'Retained records with an unavailable measure still count as mapped. High counts use saved classes without reclassifying measurements.',
    source:{file:'data/phase2_viz/agol/sav_ais/sav_ais_legend.json',fixture:evidencePath,sha256:createHash('sha256').update(evidenceBytes).digest('hex')}};
  const pairs=read('public/data/pairs.json'),details=read('public/data/pair-details.json');
  assert.equal(pairs.length,8,'Expected seven established comparisons plus the marsh comparison');
  assert.ok(pairs.some(pair=>pair.label==='Marsh Openness x Biomass Carbon'));
  for(const pair of pairs) {
    assert.ok(details[pair.label]);
    const rows=validateResults(read('public/'+pair.file.replace(/\.geojson$/,'.results.json')));
    assert.equal(rows.length,pair.count,`Manifest count differs for ${pair.label}`);
    const summary=countComparisonCells(rows,population.regionCells);
    details[pair.label].summary={...summary,populationId:population.id};
    details[pair.label].stats=summaryPercentages(summary);
  }
  const erosion=details['Shoreline Erosion x Wetland Potential'];
  erosion.source.pressure=correctErosionThresholdCopy(erosion.source.pressure);
  const outputs={'public/data/pair-details.json':details,'public/data/summary-population.json':population};
  for(const [name,value]of Object.entries(outputs)) {
    if(check) assert.deepEqual(read(name),value,`${name} is stale: run npm run metadata:build`);
    else writeFileSync(join(root,name),JSON.stringify(value,null,2)+'\n');
  }
  return {comparisons:pairs.length,regionCells:population.regionCells,check};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url) console.log(JSON.stringify(buildComparisonMetadata({check:process.argv.includes('--check')})));
