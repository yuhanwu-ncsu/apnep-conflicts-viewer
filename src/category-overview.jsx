import { SourceCredit } from "./source-credit.jsx";
import { ComparisonName } from "./comparison-name.jsx";
import { comparisonName } from "./comparison-name.js";
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Map as MapLibreMap } from 'maplibre-gl';
import { homeView } from './map-view.jsx';
import { KeyboardCellExplorer } from './keyboard-cell-explorer.prototype.jsx';
import { WorkspaceSkipLinks } from './workspace-skip-links.jsx';
import { SearchButton, SiteInformation } from './site-information.jsx';
import { NavigationIcon, ResetViewIcon, LegendIcon, HelpIcon } from './navigation-icons.jsx';
import { CategoryMapHelp, CategoryMapGuide } from './category-map-help.jsx';
import categories from './category-overview-manifest.json';
import { PairOptionPreview } from './pair-option-preview.jsx';
import { ReadingPanel } from './reading-panel.jsx';
import { sourceOverviewText } from './source-overview.js';
import { overviewColors, overviewTitle, overviewCountLabel, overviewMatches, validateOverview, overviewIndicator } from './category-overview-data.js';

export { categories as overviewCategories };

const introductions = {
  vessels: 'See where mapped VMS activity and AIS raster transit counts are in their highest mapped class, and where those high classes overlap.',
  community: 'See where Community Vulnerability and Marsh Openness are in their highest mapped class, separately or together. The tourism and conservation comparisons share SVI, so it is counted once.',
  coast: 'See where nearby mapped erosion, soil salinity, and NOAA low-lying area are in their highest mapped class, separately or together.',
};

export function CategoryOverviewCard({ view, onOpen, disabled, visitedCategories }) {
  const category = categories.find(item => item.views.includes(view));
  if (!category) return null;
  return <section className="landing-guide landing-category-overview" aria-labelledby="category-overview-card-title">
    <div className="landing-guide-head"><div><p className="landing-eyebrow">{category.name} · CATEGORY OVERVIEW</p><h2 id="category-overview-card-title">{overviewTitle(category)}</h2><p>{introductions[category.id]}</p></div><button id="category-overview-entry" className="summary-back" type="button" disabled={disabled} onClick={() => onOpen(category.id)}><NavigationIcon kind="map"/>{visitedCategories?.has(category.id)?'Return to category map':'Explore category map'}<span aria-hidden="true">→</span></button></div>
    <div className="overview-legend-preview" role="group" aria-label="Category map legend">{category.indicators.map((_,i)=><span key={i}><i aria-hidden="true" style={{background:overviewColors[i+1]}}/>{overviewCountLabel(i+1,category)}</span>)}</div><p className="overview-card-note">Open an individual comparison to explore its resource values alongside {category.id==='community'?'community or marsh condition':'pressure'}.</p>
  </section>;
}

function OverviewMap({ collection, matches, selected, onSelect, camera, onError, api, title, category, explorerKey, visible }) {
  const root=useRef(null),map=useRef(null),onSelectRef=useRef(onSelect),[ready,setReady]=useState(false);
  onSelectRef.current=onSelect;
  const explorationCells=useMemo(()=>matches.map(({properties})=>({...properties,h3_index:properties.cellId})),[matches]);
  const describeCell=cell=>`${overviewCountLabel(cell.highCount,category)}. ${category.indicators.map((indicator,index)=>`${indicator.name}: ${overviewIndicator(cell,index).level||overviewIndicator(cell,index).value}`).join('. ')}.`;
  useEffect(()=>{
    const instance=new MapLibreMap({container:root.current,...homeView,...camera.current,attributionControl:false,style:{version:8,sources:{osm:{type:'raster',tiles:['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],tileSize:256,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'}},layers:[{id:'background',type:'background',paint:{'background-color':'#e8eef2'}},{id:'basemap',type:'raster',source:'osm',paint:{'raster-saturation':-1,'raster-brightness-min':0.32,'raster-brightness-max':1}}]}});
    map.current=instance;api.current=instance;
    if(import.meta.env.DEV)window.__apnepCategoryMap=instance;
    const canvas=instance.getCanvas();canvas.setAttribute('aria-label',title+' interactive map');canvas.setAttribute('aria-describedby','category-map-help category-cell-explorer-help');
    instance.on('load',()=>{
      instance.addSource('overview',{type:'geojson',data:collection});instance.addSource('selected',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
      instance.addLayer({id:'overview-cells',type:'fill',source:'overview',paint:{'fill-color':['match',['get','highCount'],1,overviewColors[1],2,overviewColors[2],overviewColors[3]],'fill-opacity':0.95,'fill-outline-color':'#ffffff99'}});
      instance.addLayer({id:'keyboard-cell-outline',type:'line',source:'overview',filter:['==',['get','cellId'],'__no_selection__'],paint:{'line-color':'#884100','line-width':3}});
      for(const[id,color,width]of[['overview-selection-halo','#fff',6],['overview-selection','#173f5f',3]])instance.addLayer({id,type:'line',source:'selected',paint:{'line-color':color,'line-width':width}});
      setReady(true);
    });
    instance.on('click','overview-cells',event=>onSelectRef.current(event.features[0].properties));
    instance.on('mouseenter','overview-cells',()=>canvas.style.cursor='pointer');instance.on('mouseleave','overview-cells',()=>canvas.style.cursor='');
    instance.on('moveend',()=>{camera.current={center:instance.getCenter().toArray(),zoom:instance.getZoom(),bearing:instance.getBearing(),pitch:instance.getPitch()};});
    const failures=new Map(),failureKey=event=>`${event.sourceId||'map'}:${event.tile?.tileID?.toString()||''}`;
    instance.on('error',event=>{failures.set(failureKey(event),{sourceId:event.sourceId,message:event.sourceId==='osm'?'Some background tiles could not load. Indicator cells and the Data table remain available.':'Some indicator map content could not load. The Data table remains available.'});onError(failures.values().next().value.message);});
    instance.on('sourcedata',event=>{if(event.sourceDataType==='metadata'){for(const[key,failure]of failures)if(failure.sourceId===event.sourceId)failures.delete(key);}else if(event.tile?.state==='loaded')failures.delete(failureKey(event));onError(failures.values().next().value?.message||'');});
    const observer=new ResizeObserver(()=>instance.resize());observer.observe(root.current);
    return()=>{observer.disconnect();instance.remove();map.current=null;api.current=null;if(import.meta.env.DEV&&window.__apnepCategoryMap===instance)delete window.__apnepCategoryMap;};
  },[]);
  useEffect(()=>{
    if(!ready)return;
    map.current.setFilter('overview-cells',['in',['get','cellId'],['literal',matches.map(f=>f.properties.cellId)]]);
    const feature=collection.features.find(f=>f.properties.cellId===selected?.cellId);
    const geometry=feature?.geometry||(selected?{type:'Point',coordinates:[selected.longitude,selected.latitude]}:null);
    map.current.getSource('selected').setData({type:'FeatureCollection',features:geometry?[{type:'Feature',geometry,properties:{}}]:[]});
  },[ready,matches,selected,collection]);
  useEffect(()=>{if(!ready)return;const instance=map.current;instance.addLayer({id:'overview-location',type:'circle',source:'selected',filter:['==',['geometry-type'],'Point'],paint:{'circle-radius':7,'circle-color':'#fff','circle-stroke-color':'#173f5f','circle-stroke-width':3}});},[ready]);
  return <div className="overview-map-area"><div ref={root} className="map"/><p id="category-map-help" className="sr-only">Screen reader users need focus or interaction mode for map keys; NVDA+Space switches modes in NVDA. Arrow keys pan; plus and minus zoom; Enter explores cells; Tab leaves. Data table is also available.</p><p className="overview-map-help" aria-hidden="true"><strong>Hint:</strong> <span className="map-hint-action"><kbd>Arrows</kbd> pan</span> · <span className="map-hint-action"><kbd>+</kbd> / <kbd>−</kbd> zoom</span> · <span className="map-hint-action"><kbd>Enter</kbd> explores cells</span> · <span className="map-hint-action"><kbd>Tab</kbd> leaves</span></p>{ready&&visible&&<KeyboardCellExplorer key={explorerKey} map={map.current} cells={explorationCells} describeCell={describeCell} outlineField="cellId" onSelect={cell=>onSelectRef.current(cell)} helpId="category-cell-explorer-help"/>}</div>;
}

export function CategoryOverview({ category, onCategoryChange, onBack, canReturnToViewer, onOpenComparison, memory, initialCell, comparisonDetails, comparisonPairs, logoUrl, pickerFocus, onMethods, methodsDialog }) {
  const [comparisonPreview,setComparisonPreview]=useState(null);
  const previewTimer=useRef(null);
  useEffect(()=>()=>clearTimeout(previewTimer.current),[]);
  const leavePreview=()=>{clearTimeout(previewTimer.current);previewTimer.current=setTimeout(()=>{if(!document.querySelector('.pair-option-preview:hover'))setComparisonPreview(null);},200);};
  const showPreview=(view,option)=>{clearTimeout(previewTimer.current);if(tourStep===null&&comparisonDetails?.[view]?.source)setComparisonPreview({view,option});};
  const saved=memory.current.get(category.id);
  const [helpOpen,setHelpOpen]=useState(false),[tourStep,setTourStep]=useState(null);
  const tourSnapshot=useRef(null),helpButton=useRef(null);
  const [siteSection,setSiteSection]=useState(null);
  const siteOpener=useRef(null),helpOpener=useRef(null);
  const openHelp=event=>{helpOpener.current=event?.currentTarget||helpButton.current;setHelpOpen(true);};
  const openSite=(section,event)=>{if(!siteSection)siteOpener.current=helpOpen?helpButton.current:event.currentTarget;setHelpOpen(false);setSiteSection(section);};
  const closeSite=()=>{setSiteSection(null);requestAnimationFrame(()=>siteOpener.current?.isConnected&&siteOpener.current.focus({preventScroll:true}));};

  const camera=useRef(saved?.camera||null),mapApi=useRef(null),reading=useRef(saved?.reading||new Map());
  const [model,setModel]=useState(()=>{
    const selected=initialCell===undefined?saved?.selected||null:initialCell?{cellId:initialCell.h3_index,longitude:initialCell.longitude??initialCell.mapPosition?.[0],latitude:initialCell.latitude??initialCell.mapPosition?.[1]}:null;
    return {filter:'all',query:'',page:0,display:'map',panelOpen:true,legendVisible:false,...saved,selected,panel:selected?(initialCell&&initialCell.h3_index!==saved?.selected?.cellId?'selected':saved?.panel||'selected'):'sources'};
  });
  const [collection,setCollection]=useState(null),[error,setError]=useState(''),[retry,setRetry]=useState(0),[mapError,setMapError]=useState('');
  const latest=useRef(model),heading=useRef(null),details=useRef(null),returnRow=useRef(null),tableFocus=useRef(false),retryFocus=useRef(false);
  latest.current=model;
  useEffect(()=>{
    document.title=overviewTitle(category)+' — SOUND Plan';
    if(pickerFocus?.current){
      pickerFocus.current=false;
      const select=document.getElementById('overview-category');
      const control=select?.getClientRects().length?select:document.querySelector('input[name="overview-category-choice"]:checked');
      control?.focus({preventScroll:true});
    }else heading.current?.focus();
  },[category,pickerFocus]);
  useLayoutEffect(()=>()=>memory.current.set(category.id,{...latest.current,camera:camera.current,reading:reading.current}),[category.id,memory]);
  useEffect(()=>{
    const controller=new AbortController();setError('');
    fetch(new URL('./'+category.file,document.baseURI),{signal:controller.signal})
      .then(response=>{if(!response.ok)throw Error('Unavailable');return response.json();})
      .then(data=>{const validated=validateOverview(data,category);if(!controller.signal.aborted)setCollection(validated);})
      .catch(reason=>{if(reason.name!=='AbortError'&&!controller.signal.aborted)setError('The category overview could not be loaded. Your current category and selection are retained.');});
    return()=>controller.abort();
  },[category,retry]);
  useLayoutEffect(()=>{if(collection&&retryFocus.current){retryFocus.current=false;if(document.activeElement===document.body||document.activeElement===heading.current)heading.current?.focus();}},[collection]);
  const filtered=useMemo(()=>collection?.features.filter(f=>overviewMatches(f,model.filter,model.query))||[],[collection,model.filter,model.query]);
  const selectedFeature=collection?.features.find(f=>f.properties.cellId===model.selected?.cellId),p=selectedFeature?.properties;
  const outside=Boolean(selectedFeature&&!overviewMatches(selectedFeature,model.filter,model.query));
  const pages=Math.max(1,Math.ceil(filtered.length/25)),page=Math.min(model.page,pages-1);
  const update=values=>setModel(current=>({...current,...values}));
  useEffect(()=>{
    if(!model.panelOpen)return;
    const compact=window.matchMedia('(max-width:759px), (max-width:1100px) and (orientation:portrait)');
    const hide=()=>{if(compact.matches)setModel(current=>current.legendVisible?{...current,legendVisible:false}:current);};
    hide();compact.addEventListener('change',hide);return()=>compact.removeEventListener('change',hide);
  },[model.panelOpen]);
  const toggleLegend=()=>{const visible=!model.legendVisible;update({legendVisible:visible,...(visible&&window.matchMedia('(max-width:759px), (max-width:1100px) and (orientation:portrait)').matches?{panelOpen:false}:{})});};
  const focusDetails=()=>requestAnimationFrame(()=>details.current?.focus({preventScroll:window.matchMedia('(min-width:1101px), (min-width:760px) and (orientation:landscape)').matches}));
  const select=(cell,origin)=>{returnRow.current=origin;update({selected:{cellId:cell.cellId,longitude:cell.longitude,latitude:cell.latitude},panel:'selected',panelOpen:true});focusDetails();};
  const deselect=()=>{update({selected:null,panel:'sources'});requestAnimationFrame(()=>{
    const row=model.display==='table'&&document.getElementById(returnRow.current);
    (row||document.getElementById('overview-tab-'+model.display))?.focus();
  });};
  const togglePanel=()=>{
    const next=!model.panelOpen;update({panelOpen:next});
    requestAnimationFrame(()=>{if(next)document.getElementById('overview-information-'+model.panel)?.focus({preventScroll:true});else document.getElementById(window.matchMedia('(min-width:1101px), (min-width:760px) and (orientation:landscape)').matches?'overview-dock-toggle':'overview-panel-reopen-'+model.panel)?.focus({preventScroll:true});});
  };
  const showInTable=()=>{
    const visible=selectedFeature&&overviewMatches(selectedFeature,model.filter,model.query),rows=visible?filtered:collection.features,index=rows.findIndex(f=>f.properties.cellId===model.selected?.cellId);
    tableFocus.current=true;update({...(visible?{}:{filter:'all',query:''}),display:'table',page:Math.max(0,Math.floor(index/25))});
  };
  useLayoutEffect(()=>{if(model.display==='table'&&tableFocus.current){tableFocus.current=false;(document.getElementById('overview-row-'+model.selected?.cellId)||document.querySelector('.overview-table tbody button'))?.focus();}},[model.display,page,filtered]);
  const locate=()=>{const keepFocus=model.display==='map';update({display:'map'});requestAnimationFrame(()=>{mapApi.current?.resize();mapApi.current?.jumpTo({center:[model.selected.longitude,model.selected.latitude],zoom:10});if(!keepFocus)mapApi.current?.getCanvas().focus({preventScroll:true});});};
  const goTourStep=step=>{
    setTourStep(step);
    if(step===0)update({display:'map',legendVisible:false,panelOpen:false,filter:'all',query:'',page:0});
    if(step===1)update({display:'map',legendVisible:false,panelOpen:false});
    if(step===2)update({display:'map',legendVisible:true,panelOpen:false});
    if(step===3)update({legendVisible:false});
    if(step===4)update({display:'map',panelOpen:false});
    if(step===5)update({display:'table',filter:'all',query:'',page:0,panelOpen:false});
    if(step===6)update({panelOpen:true,panel:'selected',...(!model.selected&&collection?.features[0]?{selected:collection.features[0].properties}:{})});
    if(step>=7)update({panelOpen:true,panel:'sources'});
  };
  const endTour=()=>{
    const snapshot=tourSnapshot.current;if(!snapshot)return;
    setTourStep(null);setModel(snapshot.model);reading.current=snapshot.reading;camera.current=snapshot.camera;mapApi.current?.jumpTo(snapshot.camera||homeView);tourSnapshot.current=null;
    requestAnimationFrame(()=>{window.scrollTo(0,snapshot.scroll);helpButton.current?.focus({preventScroll:true});});
  };
  const startTour=()=>{setComparisonPreview(null);tourSnapshot.current={model:{...model},camera:camera.current,reading:reading.current,scroll:window.scrollY};reading.current=new Map(reading.current);setHelpOpen(false);setSiteSection(null);goTourStep(0);};
  const closeHelp=()=>{setHelpOpen(false);requestAnimationFrame(()=>(helpOpener.current?.isConnected?helpOpener.current:helpButton.current)?.focus());};
  const leaveOverview=destination=>{memory.current.set(category.id,{...latest.current,camera:camera.current,reading:reading.current});onBack({category,selected:model.selected,camera:camera.current,destination});};
  const openComparison=view=>onOpenComparison(view,model.selected,camera.current,model.display);
  const tabKeys=(event,values,active,onChange,idPrefix)=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
    event.preventDefault();const index=values.indexOf(active),next=event.key==='Home'?values[0]:event.key==='End'?values.at(-1):values[(index+(event.key==='ArrowLeft'?-1:1)+values.length)%values.length];
    onChange(next);document.getElementById(idPrefix+next)?.focus();
  };
  const allLabel=category.indicators.length===1?'High vulnerability':'Any indicator high';
  const countOptions=category.indicators.length===1?['all']:['all',...category.indicators.map((_,i)=>i+1)];
  const readingKey=`${category.id}:${model.panel}:${model.panel==='selected'?model.selected?.cellId:''}`;
  return <main id="main-content" className="category-overview-page" tabIndex={-1} onKeyDown={event=>{if(event.key==='Escape'&&model.legendVisible&&model.display==='map'&&!event.defaultPrevented){event.preventDefault();event.stopPropagation();update({legendVisible:false});document.getElementById('overview-legend-toggle')?.focus();return;}if(event.key==='Escape'&&model.panelOpen&&!event.defaultPrevented&&!event.target.closest('input,textarea,select')){event.stopPropagation();togglePanel();}}}>
    <header className="cell-summary-header overview-header"><div className="summary-brand"><img className="overview-brand-logo" src={logoUrl} alt="Albemarle-Pamlico National Estuary Partnership"/><strong>SOUND Plan</strong><span>Category overview</span></div><div className="overview-context"><h1 className="sr-only" ref={heading} tabIndex={-1}>Category overview</h1>{collection && <WorkspaceSkipLinks category table={model.display === "table"} informationOpen={model.panelOpen}/>}<div data-guide-target="category-scope" className="comparison-select hybrid-picker summary-category-picker"><div className="picker-field category-field"><label htmlFor="overview-category">Category</label><select id="overview-category" value={category.id} title={category.name} onChange={event=>onCategoryChange(event.target.value,model.selected)}><button type="button"><selectedcontent/></button>{categories.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select><div className="picker-choices" role="radiogroup" aria-label="Category choices">{categories.map(item=><label key={item.id} className="picker-choice"><input type="radio" name="overview-category-choice" value={item.id} checked={category.id===item.id} onChange={()=>onCategoryChange(item.id,model.selected)}/><span>{item.name}</span></label>)}</div></div></div></div><nav className="overview-navigation" aria-label="Viewer navigation">{canReturnToViewer&&<button type="button" className="summary-back" aria-label="Return to conflict viewer" onClick={()=>leaveOverview('viewer')}><NavigationIcon kind="map"/><span className="overview-return-full">Return to conflict viewer</span><span className="overview-return-short">Return to viewer</span></button>}<button type="button" className="overview-home header-utility" onClick={()=>leaveOverview('home')}><NavigationIcon kind="home"/><span>Home</span></button><SearchButton onClick={event=>openSite("search",event)}/><button ref={helpButton} type="button" className="header-utility" onClick={openHelp}><HelpIcon/><span>Help</span></button></nav></header>
    {error?<section className="overview-load-error" role="alert"><h2>Overview unavailable</h2><p>{error}</p><button type="button" className="summary-back" onClick={()=>{retryFocus.current=true;setRetry(value=>value+1);}}>Retry category overview</button></section>:!collection?<p className="overview-loading" role="status">Loading {category.name}…</p>:<>
      <div data-guide-target="category-filters" className="overview-toolbar" data-multiple-indicators={category.indicators.length>1}>
        <div className="presentation-tabs" role="tablist" aria-label="Category overview presentation" onKeyDown={event=>tabKeys(event,['map','table'],model.display,next=>update({display:next}),'overview-tab-')}>{['map','table'].map(mode=><button key={mode} data-guide-target={mode==='table'?'category-table-toggle':undefined} id={'overview-tab-'+mode} type="button" role="tab" aria-selected={model.display===mode} aria-controls={'overview-panel-'+mode} tabIndex={model.display===mode?0:-1} onClick={()=>update({display:mode})}><NavigationIcon kind={mode}/>{mode==='map'?'Map':'Data table'}</button>)}</div>
        <fieldset className="overview-count-filters filter-chips"><legend className="sr-only">Filter by number of high indicators</legend><span className="overview-filter-label" aria-hidden="true">Filter by</span>{countOptions.map(count=>{const active=category.indicators.length===1||model.filter===count;return <label key={count} data-count={category.indicators.length===1?1:count} className={'filter-chip overview-count-filter'+(active?' chosen':'')}><input type="radio" name="overview-high-count" value={count} checked={active} onChange={()=>update({filter:count,page:0})}/><span className="filter-dot" aria-hidden="true" style={{background:count==='all'&&category.indicators.length>1?'#94a3b8':overviewColors[count==='all'?1:count]}}/><span>{count==='all'?allLabel:overviewCountLabel(count,category)}</span><span className="overview-filter-count">{(count==='all'?category.total:category.counts[count]||0).toLocaleString()}</span></label>;})}</fieldset>
        {category.indicators.length>1&&<div className="overview-compact-filter"><label className="sr-only" htmlFor="overview-count-select">High indicators</label><select id="overview-count-select" value={model.filter} onChange={event=>update({filter:event.target.value==='all'?'all':Number(event.target.value),page:0})}>{countOptions.map(count=><option key={count} value={count}>{count==='all'?'Any high':count+' high'} · {(count==='all'?category.total:category.counts[count]||0).toLocaleString()}</option>)}</select><div className="overview-count-key" role="group" aria-label="Map count legend">{category.indicators.map((_,i)=><span key={i} role="img" aria-label={overviewCountLabel(i+1,category)}><i aria-hidden="true" style={{background:overviewColors[i+1]}}/>{i+1} high</span>)}</div></div>}
        <div className="overview-toolbar-actions">{model.selected&&<><span className={'overview-selection-status'+(outside?' is-excluded':'')}>{outside?'Selected cell outside filter':'1 cell selected'}</span><button type="button" className="summary-back overview-toolbar-deselect" aria-label="Deselect cell" onClick={deselect}>Deselect</button></>}{!model.panelOpen&&<div className="overview-panel-triggers">{[['sources','Sources & info'],['selected','Cell details']].map(([mode,label])=><button key={mode} id={'overview-panel-reopen-'+mode} type="button" className="summary-back" disabled={mode==='selected'&&!model.selected} aria-controls="overview-information" aria-expanded="false" onClick={()=>{update({panel:mode,panelOpen:true});requestAnimationFrame(()=>document.getElementById('overview-information-'+mode)?.focus({preventScroll:true}));}}><NavigationIcon kind={mode==='selected'?'details':'sources'}/>{label}</button>)}</div>}</div>
      </div>
      {mapError&&model.display==='map'&&<p className="overview-map-error" role="status">{mapError} <button type="button" onClick={()=>{update({display:'table'});document.getElementById('overview-tab-table')?.focus();}}>Open Data table</button></p>}
      <div className="overview-workspace" data-panel-open={model.panelOpen}>
        <section className="overview-presentation" aria-label="Category results">
          <div id="overview-panel-map" className="overview-map-panel" role="tabpanel" aria-labelledby="overview-tab-map" hidden={model.display!=='map'}>
            <OverviewMap collection={collection} matches={filtered} selected={model.selected} onSelect={cell=>select(cell,null)} camera={camera} onError={setMapError} api={mapApi} title={overviewTitle(category)} category={category} explorerKey={`${model.filter}:${model.query}`} visible={model.display==='map'&&tourStep===null}/>
            <div className="overview-map-controls" role="group" aria-label="Map controls"><div className="overview-map-tools"><button data-guide-target="category-legend-toggle" id="overview-legend-toggle" type="button" aria-label={model.legendVisible?'Hide legend':'Show legend'} title="Legend" aria-expanded={model.legendVisible} aria-controls="overview-map-legend" onClick={toggleLegend}><LegendIcon/></button><button type="button" aria-label="Locate selected cell" title="Locate selected cell" disabled={!model.selected} onClick={locate}><NavigationIcon kind="locate"/></button></div><div className="overview-zoom-controls"><button type="button" aria-label="Zoom in" title="Zoom in" onClick={()=>mapApi.current?.zoomIn({duration:0})}>+</button><button type="button" aria-label="Zoom out" title="Zoom out" onClick={()=>mapApi.current?.zoomOut({duration:0})}>−</button><button type="button" aria-label="Reset extent" title="Reset extent" onClick={()=>mapApi.current?.jumpTo({...homeView,bearing:0,pitch:0})}><ResetViewIcon/></button></div></div>
            {model.legendVisible&&<section data-guide-target="category-legend" id="overview-map-legend" className="overview-map-legend" role="region" aria-labelledby="overview-legend-title" tabIndex={0}>
              <h2 id="overview-legend-title">{category.id==='community'?'High community & marsh indicators':'High pressure indicators'}</h2>
              <p>{category.id==='community'?'Color shows how many community or marsh-condition indicators are High in a cell.':'Color shows how many pressure indicators are High in a cell.'}</p>
              <ul>{category.indicators.map((_,i)=><li key={i} data-selected={p?.highCount===i+1}><i aria-hidden="true" style={{background:overviewColors[i+1]}}/><span>{overviewCountLabel(i+1,category)}{p?.highCount===i+1&&<small>Selected cell{outside?' · outside filter':''}</small>}</span></li>)}</ul>
              <p>Other indicators may be Low, Medium or Unavailable.</p><p className="overview-legend-note">Blank areas are not necessarily Low. This is not a combined risk score.</p>
            </section>}
            {!filtered.length&&<div className="overview-map-empty"><h2>No cells match</h2><p>{model.query.trim()?'Clear the cell-ID search below, or change the filter.':'Choose a different high-indicator filter to see mapped cells.'}</p></div>}

          </div>
          <div id="overview-panel-table" className="overview-table" role="tabpanel" aria-labelledby="overview-tab-table" hidden={model.display!=='table'}>
            <label htmlFor="overview-cell-search">Find grid cell ID</label><input id="overview-cell-search" type="search" value={model.query} onChange={event=>update({query:event.target.value,page:0})} autoComplete="off" spellCheck="false"/>
            <div className="overview-table-scroll" tabIndex={0} role="region" aria-label="Cell values table"><table><caption>Cells with at least one indicator in its high class in {category.name}</caption><thead><tr><th scope="col">Grid cell</th><th scope="col">High indicators</th>{category.indicators.map(i=><th key={i.name} scope="col">{i.name}</th>)}<th scope="col">Action</th></tr></thead><tbody>{filtered.slice(page*25,page*25+25).map((feature,index)=><tr key={feature.id} className={feature.id===model.selected?.cellId?'overview-selected-row':undefined}><th scope="row">{feature.id}</th><td>{overviewCountLabel(feature.properties.highCount,category)}</td>{category.indicators.map((i,index)=>{const indicator=overviewIndicator(feature.properties,index);return <td key={i.name}>{indicator.level || indicator.value}</td>;})}<td><button data-guide-target={index===0?'category-first-cell':undefined} id={'overview-row-'+feature.id} type="button" className="summary-back" aria-label={'View details for cell '+feature.id} onClick={event=>select(feature.properties,event.currentTarget.id)}>View details</button></td></tr>)}{!filtered.length&&<tr><td colSpan={category.indicators.length+3}>No cells match. Clear the search or choose {allLabel}.</td></tr>}</tbody></table></div>
            <div className="overview-pagination"><button type="button" className="summary-back" disabled={!page} onClick={()=>update({page:page-1})}>Previous</button><span>Page {page+1} of {pages}</span><button type="button" className="summary-back" disabled={page>=pages-1} onClick={()=>update({page:page+1})}>Next</button></div>
          </div>
          <div className="overview-map-footer"><p className="overview-result-status" role="status" aria-atomic="true">{filtered.length.toLocaleString()} matching {filtered.length===1?'cell':'cells'}</p>{model.display==='map'&&model.query.trim()&&<div className="overview-active-search"><span>Cell ID: <code title={model.query.trim()}>{model.query.trim()}</code></span><button type="button" aria-label="Clear cell-ID search" onClick={()=>{update({query:'',page:0});requestAnimationFrame(()=>document.getElementById('overview-tab-map')?.focus());}}>Clear search</button></div>}{model.display==='map'&&<div className="overview-attribution" role="group" aria-label="Map attribution"><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" aria-label="© OpenStreetMap contributors (opens in a new tab)">© OpenStreetMap contributors</a><span aria-hidden="true"> · </span><a href="https://maplibre.org/" target="_blank" rel="noopener noreferrer" aria-label="MapLibre (opens in a new tab)">MapLibre</a></div>}</div>
        </section>
        <button id="overview-dock-toggle" className="overview-dock-toggle" type="button" aria-label={model.panelOpen?'Hide information panel':model.panel==='selected'?'Show cell details':'Show sources & info'} title={model.panelOpen?'Hide panel; keep selection':'Show information panel'} aria-expanded={model.panelOpen} aria-controls="overview-information" onClick={togglePanel}><NavigationIcon kind="collapse"/></button>
        <aside data-guide-target="category-information" className="overview-details" id="overview-information" aria-label="Cell and source information" hidden={!model.panelOpen}>
          <div className="overview-panel-header"><div className="information-tabs" role="tablist" aria-label="Overview information" onKeyDown={event=>tabKeys(event,model.selected?['sources','selected']:['sources'],model.panel,next=>update({panel:next}),'overview-information-')}>{[['sources','Sources & info'],['selected','Cell details']].map(([mode,label])=><button key={mode} id={'overview-information-'+mode} type="button" role="tab" disabled={mode==='selected'&&!model.selected} aria-selected={model.panel===mode} aria-controls="overview-information-body" tabIndex={model.panel===mode?0:-1} aria-label={label} onClick={()=>update({panel:mode})}>{mode==='sources'?'Sources':label}</button>)}</div>{model.selected&&<button className="summary-back overview-panel-deselect" type="button" aria-label="Deselect cell" onClick={deselect}>Deselect</button>}<button className="overview-panel-close" type="button" aria-label="Hide information panel" title="Hide panel; keep selection" onClick={togglePanel}><NavigationIcon kind="collapse"/></button></div>
          <ReadingPanel key={readingKey} memory={reading} memoryKey={readingKey} id="overview-information-body" role="tabpanel" aria-labelledby={'overview-information-'+model.panel}>
            <h2 id="overview-details-title" ref={details} tabIndex={-1} className="sr-only" aria-describedby={model.panel==='selected'&&model.selected?`${p?'overview-selected-count ':''}overview-selected-id`:undefined}>{model.panel==='selected'?'Selected cell':'Sources & info'}</h2>
            {model.panel==='selected'&&model.selected?<>
              {!p?<p className="overview-notice">This location has no indicator in its high class in this overview. Its location is retained; this does not establish low pressure.</p>:<>{outside&&<div className="overview-notice"><p>This cell is outside the current filter. It remains selected.</p><button type="button" className="summary-back" onClick={()=>{update({filter:'all',query:'',page:0});focusDetails();}}>Show all high-class cells</button></div>}<p id="overview-selected-count" className="overview-selected-label"><i aria-hidden="true" style={{background:overviewColors[p.highCount]}}/>{overviewCountLabel(p.highCount,category)}</p></>}
              <p className="overview-cell-caption">Grid cell</p><p id="overview-selected-id" className="overview-cell-id">{model.selected.cellId}</p><div className="overview-cell-measures">{p&&category.indicators.map((indicator,i)=><section className="overview-metric" data-high={p['level'+i]===3} key={indicator.name}><div><h3 className="overview-metric-name">{indicator.name}</h3>{overviewIndicator(p,i).level && <span className="overview-level" data-high={p['level'+i]===3}>{overviewIndicator(p,i).level}</span>}</div><strong>{overviewIndicator(p,i).value}</strong><p>{indicator.description}</p>{overviewIndicator(p,i).note&&<p>{overviewIndicator(p,i).note}</p>}</section>)}</div>
              {p&&<div className="overview-selection-actions"><button type="button" className="summary-back" onClick={locate}><NavigationIcon kind="locate"/>Show on map</button><button type="button" className="summary-back" onClick={showInTable}><NavigationIcon kind="table"/>View in table</button></div>}
            </>:<><h2 className="overview-source-title">{overviewTitle(category)}</h2><p className="overview-panel-intro">{introductions[category.id]}</p>{category.indicators.map((indicator,index)=>{
              const source=comparisonDetails[indicator.sourceView]?.source?.pressure || category.views.map(view=>comparisonDetails[view]?.source?.pressure).find(item=>item?.label.replace(/^(Pressure|Resources?)\s*[—-]\s*/, '')===indicator.name);
              return <section className="overview-metric overview-source" key={indicator.name}><div className="overview-source-heading"><span className="overview-source-kind">{String(index+1).padStart(2,'0')} / {indicator.kind==='vulnerability'?'Vulnerability indicator':indicator.kind==='condition'?'Condition indicator':'Pressure indicator'}</span><h3>{indicator.name}</h3></div><p>{source?sourceOverviewText(source):indicator.description}</p>{source&&<div className="dataset-source-footer"><SourceCredit credit={source.sourceCredit} note={source.sourceCreditNote}/><div className="source-links">{(source.links||[]).map((link,i)=><a key={`${link.url}-${i}`} href={link.url} target="_blank" rel="noopener noreferrer" aria-label={`${link.label} for ${indicator.name} (opens in a new tab)`}>{link.label} <span aria-hidden="true">↗</span></a>)}</div></div>}</section>;
            })}</>}
            <section data-guide-target="category-comparisons" className="overview-comparisons"><h3>Explore a comparison</h3><p>{model.selected?`Keep this cell selected and examine ${category.id==='community'?'community or ecosystem measures':'pressure'} alongside resources.`:`Examine ${category.id==='community'?'community or ecosystem measures':'each pressure indicator'} alongside a resource measure.`}</p>{category.views.map(view=><button key={view} type="button" className="summary-back" aria-describedby={comparisonPreview?.view===view?'overview-comparison-preview':undefined} onPointerEnter={event=>{if(event.pointerType!=='touch')showPreview(view,event.currentTarget);}} onPointerLeave={leavePreview} onFocus={event=>showPreview(view,event.currentTarget)} onBlur={leavePreview} onClick={()=>{setComparisonPreview(null);openComparison(view);}}><span className="overview-pair-name"><span className="overview-pair-pressure" data-vulnerability={view.startsWith('Community Vulnerability')}>{comparisonName(view).split(' × ')[0]}</span><span aria-hidden="true"> × </span><span className="sr-only"> and </span><span className="overview-pair-resource">{view.split(' x ')[1]}</span></span><span aria-hidden="true">→</span></button>)}</section>
            <details className="overview-interpretation"><summary>How to read this map</summary><p>{category.note}</p><p>Each indicator keeps its existing low, medium and high classes. The map includes only cells with at least one high indicator; other indicators may be lower or unavailable. Counts describe geographic overlap, not a combined impact score.</p><p>Blank areas have no displayed record. They may lack data or fall outside this overview’s selection.</p></details>{category.id==='community'&&<p className="overview-inline-note">The tourism and conservation comparisons reuse SVI, which is counted once. Marsh Openness describes marsh condition. Their High classes can overlap geographically; the count is not a combined risk score.</p>}{category.id==='coast'&&<p className="overview-inline-note">Soil salinity is based on SSURGO soil ratings. NOAA's 2 ft layer shows hydrologically unconnected low-lying areas, not observed flooding.</p>}
          </ReadingPanel>
        </aside>
      </div>
    </>}
    {comparisonPreview&&<PairOptionPreview id="overview-comparison-preview" view={comparisonPreview.view} info={comparisonDetails[comparisonPreview.view]} option={comparisonPreview.option} onClose={()=>setComparisonPreview(null)} onEnter={()=>clearTimeout(previewTimer.current)} onLeave={leavePreview}/>}
    {helpOpen&&<CategoryMapHelp ready={Boolean(collection)&&!error} onClose={closeHelp} onStart={startTour} onOpenSite={openSite}/>}
    {siteSection&&<SiteInformation section={siteSection} onOpen={openSite} onClose={closeSite} pairs={comparisonPairs||[]} details={comparisonDetails} onHelp={openHelp} onMethods={onMethods}/>}
    {methodsDialog}
    {tourStep!==null&&<CategoryMapGuide step={tourStep} onStep={goTourStep} onEnd={endTour}/>}
  </main>;
}
