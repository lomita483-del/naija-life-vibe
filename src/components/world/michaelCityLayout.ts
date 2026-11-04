/**
 * MICHAEL CITY master layout.
 *
 * Coordinates are authored once in normalized 0..100 map space. Database
 * locations.map_x/map_y use these exact values; the renderer converts them
 * to world units with michaelWorldPoint(). Keep Oasis/Downtown coordinates
 * and worldData.ts independent.
 */
export type MichaelDistrict =
  | "Airport District" | "Stadium District" | "University District"
  | "Civic District" | "Legal District" | "Island District"
  | "Nightlife District" | "Residential District" | "Commercial District"
  | "Healthcare District" | "Security District" | "Market District"
  | "Entertainment District" | "Transport District" | "Port District"
  | "Beachfront District";

export type MichaelLandmark = {
  slug: string;
  name: string;
  district: MichaelDistrict;
  x: number;
  y: number;
  icon: string;
  kind: "landmark" | "terminal" | "residential" | "recreation";
  footprint: [number, number];
  height: number;
};

export type MichaelRoadKind = "highway" | "arterial" | "street" | "bridge" | "promenade";
export type MichaelRoad = { id: string; name: string; kind: MichaelRoadKind; points: [number, number][] };

export const MICHAEL_CITY = {
  id: "michael_city",
  name: "MICHAEL CITY",
  tagline: "Live • Work • Play • Thrive",
  bounds: { minX: 0, minY: 0, maxX: 100, maxY: 100 },
  roundabout: { x: 52, y: 51, radius: 6.4 },
  island: { center: [7, 28] as [number, number], radius: [7, 8] as [number, number] },
} as const;

/** Landmark positions follow the labelled master map; coordinates are 0..100. */
export const MICHAEL_LANDMARKS: MichaelLandmark[] = [
  { slug:"michael-airport", name:"Airport", district:"Airport District", x:48, y:8, icon:"airport", kind:"terminal", footprint:[19,10], height:4 },
  { slug:"michael-stadium", name:"Stadium", district:"Stadium District", x:83, y:13, icon:"stadium", kind:"landmark", footprint:[14,13], height:5 },
  { slug:"michael-island", name:"Island (Bridge Access)", district:"Island District", x:7, y:28, icon:"island", kind:"recreation", footprint:[13,15], height:1 },
  { slug:"michael-club-party", name:"Club Party", district:"Nightlife District", x:14, y:24, icon:"club", kind:"landmark", footprint:[8,7], height:2 },
  { slug:"michael-lounge", name:"Lounge", district:"Nightlife District", x:14, y:31, icon:"lounge", kind:"landmark", footprint:[7,5], height:2 },
  { slug:"michael-bar", name:"Bar", district:"Nightlife District", x:15, y:37, icon:"bar", kind:"landmark", footprint:[6,4], height:1 },
  { slug:"michael-university", name:"University Campus", district:"University District", x:38, y:26, icon:"university", kind:"landmark", footprint:[13,11], height:3 },
  { slug:"michael-government", name:"Government Building", district:"Civic District", x:59, y:26, icon:"government", kind:"landmark", footprint:[11,9], height:4 },
  { slug:"michael-federal-court", name:"Federal Court of Law", district:"Legal District", x:73, y:26, icon:"court", kind:"landmark", footprint:[10,8], height:3 },
  { slug:"michael-high-court", name:"High Court", district:"Legal District", x:86, y:28, icon:"court", kind:"landmark", footprint:[8,7], height:3 },
  { slug:"michael-social-grounds", name:"Social Grounds", district:"Beachfront District", x:96, y:33, icon:"park", kind:"recreation", footprint:[8,11], height:1 },
  { slug:"michael-estates", name:"Estates", district:"Residential District", x:16, y:48, icon:"house", kind:"residential", footprint:[14,13], height:2 },
  { slug:"michael-residential-area", name:"Residential Area", district:"Residential District", x:9, y:57, icon:"house", kind:"residential", footprint:[10,9], height:2 },
  { slug:"michael-retail-shops", name:"Retail Shops", district:"Commercial District", x:29, y:45, icon:"shop", kind:"landmark", footprint:[8,8], height:2 },
  { slug:"michael-boutique", name:"Boutique", district:"Commercial District", x:41, y:45, icon:"boutique", kind:"landmark", footprint:[6,5], height:2 },
  { slug:"michael-car-dealership", name:"Car Dealership", district:"Commercial District", x:43, y:54, icon:"car", kind:"landmark", footprint:[9,7], height:2 },
  { slug:"michael-city-roundabout", name:"City Roundabout", district:"Commercial District", x:52, y:51, icon:"roundabout", kind:"landmark", footprint:[14,14], height:1 },
  { slug:"michael-hospital", name:"Hospital", district:"Healthcare District", x:61, y:48, icon:"hospital", kind:"landmark", footprint:[9,9], height:5 },
  { slug:"michael-pharmacy", name:"Pharmacy", district:"Healthcare District", x:70, y:48, icon:"pharmacy", kind:"landmark", footprint:[6,5], height:1 },
  { slug:"michael-police-station", name:"Police Station", district:"Security District", x:79, y:48, icon:"police", kind:"landmark", footprint:[8,7], height:2 },
  { slug:"michael-police", name:"Police", district:"Security District", x:89, y:49, icon:"police", kind:"landmark", footprint:[6,5], height:2 },
  { slug:"michael-efcc-office", name:"EFCC Office", district:"Security District", x:97, y:51, icon:"efcc", kind:"landmark", footprint:[6,6], height:3 },
  { slug:"michael-groceries-stores", name:"Groceries Stores", district:"Commercial District", x:34, y:53, icon:"grocery", kind:"landmark", footprint:[6,5], height:1 },
  { slug:"michael-market-square", name:"Market Square", district:"Market District", x:29, y:65, icon:"market", kind:"landmark", footprint:[10,8], height:2 },
  { slug:"michael-food-stalls", name:"Food Stalls", district:"Market District", x:41, y:66, icon:"food", kind:"landmark", footprint:[7,6], height:1 },
  { slug:"michael-transit-hub", name:"Transit Hub", district:"Transport District", x:53, y:67, icon:"bus", kind:"terminal", footprint:[10,8], height:3 },
  { slug:"michael-movie-theater", name:"Movie Theater", district:"Entertainment District", x:64, y:66, icon:"cinema", kind:"landmark", footprint:[8,7], height:2 },
  { slug:"michael-nightlife-venue", name:"Nightlife Venue", district:"Entertainment District", x:76, y:66, icon:"nightlife", kind:"landmark", footprint:[9,8], height:3 },
  { slug:"michael-casino", name:"Casino", district:"Entertainment District", x:87, y:67, icon:"casino", kind:"landmark", footprint:[8,7], height:3 },
  { slug:"michael-black-market", name:"Black Market", district:"Market District", x:96, y:72, icon:"market", kind:"landmark", footprint:[6,6], height:1 },
  { slug:"michael-convenience-store", name:"Convenience Store", district:"Commercial District", x:96, y:79, icon:"store", kind:"landmark", footprint:[5,4], height:1 },
  { slug:"michael-seaport", name:"Seaport", district:"Port District", x:14, y:86, icon:"port", kind:"landmark", footprint:[14,9], height:3 },
  { slug:"michael-train-station", name:"Train Station", district:"Transport District", x:35, y:85, icon:"train", kind:"terminal", footprint:[9,7], height:2 },
  { slug:"michael-employment-center", name:"Employment Center", district:"Civic District", x:49, y:86, icon:"briefcase", kind:"landmark", footprint:[8,7], height:3 },
  { slug:"michael-job-board", name:"Job Board", district:"Civic District", x:60, y:86, icon:"jobs", kind:"landmark", footprint:[6,5], height:2 },
  { slug:"michael-ccyaba-center-office", name:"CCYABA Center Office", district:"Civic District", x:66, y:79, icon:"office", kind:"landmark", footprint:[7,6], height:3 },
  { slug:"michael-city-hall", name:"City Hall", district:"Civic District", x:72, y:86, icon:"government", kind:"landmark", footprint:[8,8], height:4 },
  { slug:"michael-license-center", name:"License Center", district:"Civic District", x:83, y:86, icon:"license", kind:"landmark", footprint:[7,6], height:2 },
  { slug:"michael-gas-station", name:"Gas Station", district:"Commercial District", x:96, y:89, icon:"fuel", kind:"landmark", footprint:[6,5], height:1 },
  { slug:"michael-busstop", name:"Busstop", district:"Transport District", x:86, y:95, icon:"busstop", kind:"terminal", footprint:[4,3], height:1 },
  { slug:"michael-beach", name:"Beach", district:"Beachfront District", x:56, y:97, icon:"beach", kind:"recreation", footprint:[22,5], height:1 },
];

export const MICHAEL_ROADS: MichaelRoad[] = [
  {id:"airport-perimeter",name:"Airport Perimeter",kind:"highway",points:[[28,8],[31,4],[66,4],[69,9],[67,16],[31,16],[28,8]]},
  {id:"north-arterial",name:"Airport Boulevard",kind:"arterial",points:[[20,20],[32,20],[48,20],[63,20],[79,20],[91,21]]},
  {id:"north-connector",name:"Stadium Link",kind:"arterial",points:[[79,20],[82,17],[83,13]]},
  {id:"western-nightlife",name:"Island Avenue",kind:"street",points:[[20,20],[18,26],[18,38],[20,45],[26,50]]},
  {id:"island-bridge",name:"Michael Island Bridge",kind:"bridge",points:[[18,29],[12,29],[8,29],[7,28]]},
  {id:"western-residential",name:"Estate Boulevard",kind:"arterial",points:[[7,40],[17,40],[27,40],[38,40],[45,44],[49,48],[52,51]]},
  {id:"central-ring-north",name:"Roundabout North Link",kind:"arterial",points:[[52,20],[52,33],[52,42],[52,44]]},
  {id:"central-ring-east",name:"Civic Boulevard",kind:"arterial",points:[[58,51],[54,55],[54,58],[68,58],[82,58],[97,58]]},
  {id:"central-ring-south",name:"Market Avenue",kind:"arterial",points:[[52,58],[48,62],[47,66],[47,76],[47,83]]},
  {id:"central-ring-west",name:"Commercial Boulevard",kind:"arterial",points:[[20,58],[31,58],[41,60],[46,58],[52,58]]},
  {id:"east-north-link",name:"Judiciary Road",kind:"street",points:[[63,20],[65,32],[73,33],[86,34],[93,36]]},
  {id:"east-social-link",name:"Social Grounds Road",kind:"street",points:[[91,21],[94,27],[96,33]]},
  {id:"health-security-link",name:"Hospital Road",kind:"arterial",points:[[58,39],[68,39],[78,39],[89,39],[96,42]]},
  {id:"market-loop",name:"Market Loop",kind:"street",points:[[25,75],[29,75],[41,75],[53,75],[64,75],[76,75],[88,76],[92,77],[92,85]]},
  {id:"south-civic-link",name:"Civic Centre Road",kind:"arterial",points:[[25,76],[25,91],[35,94],[49,94],[60,94],[72,94],[83,94],[96,92]]},
  {id:"port-access",name:"Seaport Access",kind:"arterial",points:[[5,78],[8,82],[20,82],[26,86],[35,88]]},
  {id:"beachfront-promenade",name:"Beachfront Promenade",kind:"promenade",points:[[5,93],[18,96],[35,98],[56,99],[77,98],[91,96],[98,92]]},
  {id:"southern-coastal-road",name:"Coastal Highway",kind:"highway",points:[[7,89],[18,91],[34,91],[52,92],[72,92],[90,92],[98,89]]},
  {id:"residential-grid-west",name:"Estate Local Streets",kind:"street",points:[[9,45],[10,54],[15,61],[22,59],[26,52]]},
  {id:"campus-loop",name:"University Campus Road",kind:"street",points:[[32,20],[34,28],[43,31],[47,24],[48,20]]},
  {id:"market-connector",name:"Market Connector",kind:"street",points:[[26,58],[37,58],[47,59],[58,58],[68,58],[79,58],[89,59],[96,62]]},
  {id:"airport-south-connector",name:"Airport Access Road",kind:"arterial",points:[[48,16],[48,20],[48,33],[48,42],[52,44]]},
  {id:"university-west-loop",name:"Campus West Loop",kind:"street",points:[[27,20],[27,29],[32,34],[44,34],[48,28],[48,20]]},
  {id:"university-east-link",name:"Campus East Link",kind:"street",points:[[48,27],[55,27],[59,31],[59,39],[52,42]]},
  {id:"government-grid",name:"Civic Quarter Street",kind:"street",points:[[58,20],[58,31],[68,32],[78,32],[89,31],[94,37]]},
  {id:"stadium-approach-loop",name:"Stadium Approach",kind:"street",points:[[74,13],[76,6],[83,4],[90,6],[93,13],[90,20],[83,22],[76,20],[74,13]]},
  {id:"west-neighbourhood-loop",name:"West Estate Loop",kind:"street",points:[[6,42],[5,51],[8,60],[17,64],[25,61],[28,53]]},
  {id:"west-neighbourhood-cross",name:"Estate Cross Street",kind:"street",points:[[8,50],[18,51],[27,51],[34,48],[39,43]]},
  {id:"central-commercial-grid",name:"Commercial Local Street",kind:"street",points:[[24,40],[24,50],[24,58],[31,60],[39,60],[47,59]]},
  {id:"central-hospital-grid",name:"Hospital District Local Road",kind:"street",points:[[54,39],[54,47],[54,55],[67,56],[77,56],[89,56],[96,58]]},
  {id:"east-security-cross",name:"Security District Connector",kind:"street",points:[[93,38],[93,58],[96,62]]},
  {id:"market-south-grid",name:"Market South Street",kind:"street",points:[[25,68],[26,76],[35,79],[47,79],[59,79],[72,79],[85,80],[96,82]]},
  {id:"southwest-harbour-road",name:"Harbour Boulevard",kind:"arterial",points:[[7,77],[13,82],[22,86],[29,88],[35,85]]},
  {id:"south-civic-local",name:"Civic Centre Local Street",kind:"street",points:[[43,77],[43,87],[43,93],[55,94],[68,94],[82,93],[94,92]]},
  {id:"east-coastal-connector",name:"East Coast Connector",kind:"street",points:[[93,59],[92,70],[92,82],[92,90],[96,92]]},
  {id:"island-local-loop",name:"Island Loop Road",kind:"street",points:[[2,24],[3,19],[8,17],[13,20],[15,26],[14,32],[9,37],[3,34],[2,24]]},
  {id:"outer-west-link",name:"Western Coast Road",kind:"street",points:[[5,42],[2,50],[2,65],[5,76],[7,89]]},
  {id:"outer-east-link",name:"Eastern Coast Road",kind:"street",points:[[95,21],[99,30],[99,45],[98,58],[99,73],[98,88]]},
  {id:"beach-access-west",name:"West Beach Access",kind:"street",points:[[35,91],[35,96],[45,98],[56,99]]},
  {id:"beach-access-east",name:"East Beach Access",kind:"street",points:[[72,92],[72,97],[83,97],[91,96]]},
];

export const MICHAEL_HILLS:[number,number,number,number,number][] = [[5,69,5,7,2.1],[22,37,5,4,1.4],[32,38,4,3,1.1],[94,42,4,6,1.8],[72,95,5,2,1.2]];\n\nexport function michaelWorldPoint(x:number,y:number):[number,number] {
  return [(x-50)*3.25,(y-50)*3.25];
}
export function michaelMapPoint(x:number,z:number):[number,number] {
  return [Math.max(0,Math.min(100,50+x/3.25)),Math.max(0,Math.min(100,50+z/3.25))];
}
export function getMichaelLandmark(slug:string){return MICHAEL_LANDMARKS.find(l=>l.slug===slug);}

/** Collision boundary for Michael City's mainland and bridge-linked offshore island. */
export function michaelCanStand(x:number,z:number,pad=0.5):boolean {
  const mx=50+x/3.25,my=50+z/3.25;
  const main=((mx-50)/53)**2+((my-51)/52)**2<=1;
  const island=((mx-7)/8)**2+((my-28)/9)**2<=1;
  if(!main&&!island){
    // The bridge corridor is the only traversable connection across the water.
    const onBridge=mx>=7&&mx<=19&&my>=27&&my<=31;
    if(!onBridge)return false;
  }
  for(const l of MICHAEL_LANDMARKS){
    if(l.kind==="recreation"||l.slug==="michael-city-roundabout")continue;
    if(l.kind==="residential"){
      for(let row=0;row<2;row++)for(let col=0;col<3;col++){
        const hx=l.x+(col-1)*l.footprint[0]*.28,hy=l.y+(row-.5)*l.footprint[1]*.42;
        if(Math.abs(mx-hx)<l.footprint[0]*.11+pad/3.25&&Math.abs(my-hy)<l.footprint[1]*.12+pad/3.25)return false;
      }
      continue;
    }
    const dx=Math.abs(mx-l.x),dy=Math.abs(my-l.y);
    if(dx<l.footprint[0]/2+pad/3.25&&dy<l.footprint[1]/2+pad/3.25)return false;
  }
  return true;
}
export function michaelSurfaceY(x:number,z:number):number {
  const mx=50+x/3.25,my=50+z/3.25;
  for(const road of MICHAEL_ROADS){
    for(let i=1;i<road.points.length;i++){
      const a=road.points[i-1],b=road.points[i],dx=b[0]-a[0],dy=b[1]-a[1];
      const t=Math.max(0,Math.min(1,((mx-a[0])*dx+(my-a[1])*dy)/(dx*dx+dy*dy||1)));
      const d=Math.hypot(mx-a[0]-t*dx,my-a[1]-t*dy)*3.25;
      if(d<(road.kind==="highway"?4.8:road.kind==="arterial"?3.6:road.kind==="bridge"?3.8:road.kind==="promenade"?2.3:2.6))return road.kind==="bridge"?.24:.04;
    }
  }
  return .14;
}
export function michaelTripSeconds(from:[number,number],to:[number,number],mode:string):number {
  const distance=Math.hypot(to[0]-from[0],to[1]-from[1]);
  const speed=mode==="suv"?20:mode==="uber"||mode==="indrive"?17:13;
  return Math.max(7,Math.min(48,distance/speed*1.8+5));
}
