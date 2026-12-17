export function resetCamera(view = 'Exterior') {
  return {
    view,
    selected: '',
    pitch: view === 'Engine' ? 0.34 : view === 'Interior' ? 0.82 : 0.208,
    yaw: view === 'Interior' ? -2.27 : view === 'Exterior' ? 0.57 : 0.68,
    zoom: 1,
    spread: view === 'Engine' ? 1 : view === 'Interior' ? 0.42 : 0,
    solo: false,
  }
}
