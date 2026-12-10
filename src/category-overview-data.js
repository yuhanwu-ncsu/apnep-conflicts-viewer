import { axisUnavailableLabel, axisLevelText, axisStatusText } from './axis-status.js';

export function overviewIndicator(properties, index) {
  const level = properties['level' + index];
  const cell = {
    pressure: level == null ? null : properties['value' + index],
    Pressure_Level: level,
    pressure_status: properties['status' + index] ?? (index === 1 ? properties.soil_ec_status : undefined),
  };
  if(properties.schema_version==='all8-r02-v1')Object.assign(cell,{schema_version:properties.schema_version,pressure_supported:properties['support'+index]});
  const missing = axisUnavailableLabel(cell, null, 'pressure');
  return {
    value: missing || Number(cell.pressure).toLocaleString('en-US', { maximumFractionDigits: 4 }),
    level: missing ? '' : level === 0 ? 'No class' : axisLevelText(cell, null, 'pressure'),
    note: missing ? axisStatusText(cell, null, 'pressure') || 'Missing records do not establish zero activity.' : '',
  };
}

export const overviewColors = { 1: '#e8b477', 2: '#ce752a', 3: '#853b12' };
export const overviewTitle = (category) => ({ vessels:'Vessel activity overview', community:'Community & marsh condition overview', coast:'Coastal pressure overview' })[category.id];
export const overviewCountLabel = (count, category) => category.indicators.length === 1 ? 'High vulnerability' : count === 1 ? '1 indicator high' : count === category.indicators.length ? (count === 2 ? 'Both indicators high' : `All ${count} indicators high`) : `${count} indicators high`;

export function validateOverview(collection, category) {
  if (collection?.type !== 'FeatureCollection' || !Array.isArray(collection.features) || collection.features.length !== category.total) throw Error('Invalid overview data');
  const ids = new Set(), counts = {};
  for (const feature of collection.features) {
    const p = feature.properties, ring = feature.geometry?.coordinates?.[0];
    if (!p || !/^[0-9a-f]{15}$/i.test(p.cellId) || feature.id !== p.cellId || ids.has(p.cellId) || ![p.longitude, p.latitude].every(Number.isFinite) || Math.abs(p.longitude)>180 || Math.abs(p.latitude)>90 || feature.geometry.type !== 'Polygon' || !Array.isArray(ring) || ring.length<4 || !ring.every(point=>Array.isArray(point)&&point.length>=2&&point.slice(0,2).every(Number.isFinite))) throw Error('Invalid overview cell');
    let high = 0;
    category.indicators.forEach((_, i) => {
      if (![null,0,1,2,3].includes(p['level'+i]) || !(p['value'+i] === null || Number.isFinite(p['value'+i]))) throw Error('Invalid indicator value');
      if(category.schema_version==='all8-r02-v1'&&(p.schema_version!==category.schema_version||typeof p['support'+i]!=='boolean'||p['support'+i]!== (p['level'+i]>0)||(p['support'+i]&&!Number.isFinite(p['value'+i]))))throw Error('Invalid indicator support');
      if (p['level'+i] === 3) high++;
    });
    if (!high || p.highCount !== high) throw Error('Invalid high indicator count');
    counts[high] = (counts[high] || 0) + 1; ids.add(p.cellId);
  }
  if (Object.keys(counts).length !== Object.keys(category.counts).length || !Object.entries(category.counts).every(([key,value])=>counts[key]===value)) throw Error('Overview count mismatch');
  return collection;
}

export function overviewMatches(feature, filter, query) {
  return (filter === 'all' || feature.properties.highCount === filter) && feature.properties.cellId.includes(query.trim().toLowerCase());
}

// Carry location only: destination values must be loaded from its own comparison.
export function overviewComparisonCell(cell) {
  return cell ? { h3_index:cell.cellId, longitude:cell.longitude, latitude:cell.latitude, mapPosition:[cell.longitude,cell.latitude], availability:'loading' } : null;
}

export function overviewComparisonView(category, currentView, rememberedView) {
  if (category.views.includes(currentView)) return currentView;
  return category.views.includes(rememberedView) ? rememberedView : category.views[0];
}
