export const initialState = {
  group: 0,
  view: "",
  filter: "all",
  tab: "info",
  collapsed: false,
  selectedCell: null,
};

export function reduceViewerState(state, action) {
  if (action.type === "restore") return action.value;
  if (action.type === "view") {
    if (state.view === action.value) return state;
    const cell = state.selectedCell;
    return { ...state, view: action.value, group: action.group ?? state.group, selectedCell: cell ? { h3_index: cell.h3_index, latitude: cell.latitude, longitude: cell.longitude, mapPosition: cell.mapPosition, comparison: action.value, availability: "loading" } : null };
  }
  if (action.type === "filter") return { ...state, filter: state.filter === action.value ? "all" : action.value };
  if (action.type === "setFilter") return { ...state, filter: action.value };
  if (action.type === "selectionRecord") {
    const cell = state.selectedCell;
    if (!cell || state.view !== action.view || cell.h3_index !== action.cellId) return state;
    return { ...state, selectedCell: action.record ? { ...action.record, comparison: action.view, availability: "ready" } : { ...cell, availability: action.error ? "error" : "missing" } };
  }
  if (action.type === "tab") return { ...state, tab: action.value };
  if (action.type === "collapsed") return { ...state, collapsed: action.value };
  if (action.type === "selectedCell") return { ...state, selectedCell: action.value, tab: action.value ? "popup" : state.tab, collapsed: action.value ? false : state.collapsed };
  return state;
}
