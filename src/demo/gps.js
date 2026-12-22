const points=[{latitude:37.5446,longitude:127.0559},{latitude:37.4979,longitude:127.0276}]
export function mockPoint(){
 const q=new URLSearchParams(location.search).get('gps')
 if(q){const [latitude,longitude]=q.split(',').map(Number);return {latitude,longitude}}
 return window.__momentDemoGPS||points[0]
}
export function demoIndex(c){return points.findIndex(p=>Math.abs(p.latitude-c.latitude)<.012&&Math.abs(p.longitude-c.longitude)<.018)}
