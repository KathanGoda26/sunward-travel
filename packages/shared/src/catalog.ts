import type { Catalog, PackageDay, TravelPackage } from './contracts'

const solhara: PackageDay[] = [
  { title: 'Arrive at Saffron Camp', description: 'Settle into a shaded tent, meet your guide over cardamom tea and watch the slopes turn copper.', stops: ['Camp check-in', 'Saffron Ridge sunset'] },
  { title: 'Follow the dune line', description: 'Walk wind-carved ridges while the sand is cool. Break for lunch in a sheltered fold of the dunes.', stops: ['Dawn ridge walk', 'Sheltered trail lunch', 'Campfire dinner'] },
  { title: 'Into the painted canyon', description: 'Trace a dry streambed past layered red rock, then spend the afternoon at camp.', stops: ['Painted Canyon walk', 'Camp downtime', 'Guided stargazing'] },
  { title: 'One last sunrise', description: 'Take a short unguided walk before breakfast and your transfer out of Solhara.', stops: ['Sunrise viewpoint', 'Camp breakfast', 'Departure transfer'] },
]

const neralune: PackageDay[] = [
  { title: 'Settle in above the sea', description: 'Meet your host at a cliffside guesthouse and follow the stairs down to the harbour.', stops: ['Guesthouse check-in', 'Harbour walk'] },
  { title: 'The headland trail', description: 'Take the coastal footpath to Blue Tip Point and return along the shell beach at low tide.', stops: ['Blue Tip Point', 'Shell Beach picnic'] },
  { title: 'Coves by kayak', description: 'Paddle sheltered inlets with a guide when sea conditions allow. A shore walk is the backup.', stops: ['Guided cove outing', 'Harbour supper'] },
  { title: 'A slow coast day', description: 'Spend the day at your own pace, with time for tide pools and a late lunch overlooking the water.', stops: ['Tide pool walk', 'Seaside lunch'] },
  { title: 'Breakfast on the terrace', description: 'Have breakfast above the water and catch your onward transfer.', stops: ['Terrace breakfast', 'Departure transfer'] },
]

const alto: PackageDay[] = [
  { title: 'Arrive in Pineglass', description: 'Check in at the lakeside lodge and take a short acclimatisation walk through the pines.', stops: ['Lodge check-in', 'Pineglass boardwalk'] },
  { title: 'Pineglass Lake loop', description: 'Follow an unhurried shoreline route to the far meadow with a picnic stop.', stops: ['Lakeshore trail', 'Far Meadow picnic'] },
  { title: 'Climb to Greycrown Saddle', description: 'A longer guided hike climbs above the tree line to views across the valley.', stops: ['Guided saddle hike', 'Lodge dinner'] },
  { title: 'Rest by the water', description: 'A flexible day for reading, sketching or taking the shorter woodland trail.', stops: ['Free morning', 'Woodland walk'] },
  { title: 'The upper tarns', description: 'Walk past three small high lakes and pause for lunch beneath the old stone shelter.', stops: ['Upper Tarns loop', 'Stone shelter lunch'] },
  { title: 'Say goodbye to the valley', description: 'Catch morning light on the lake before checking out.', stops: ['Early lake walk', 'Departure transfer'] },
]

const emberwick: PackageDay[] = [
  { title: 'First evening in the old town', description: 'Check in to a courtyard inn and explore the lanes around Lantern Square.', stops: ['Inn check-in', 'Lantern Square walk'] },
  { title: 'Clay, courtyards and spice', description: 'Join a local host for a market walk, then make a small tile in an open-air studio.', stops: ['Market breakfast', 'Tile-making workshop', 'Courtyard dinner'] },
  { title: 'The rooftop morning', description: 'Have breakfast with a view of the sandstone arches and take a final walk before leaving.', stops: ['Rooftop breakfast', 'Archway lane', 'Departure transfer'] },
]

const packages: TravelPackage[] = [
  {
    id: 'golden-dunes-escape', name: 'Golden Dunes Escape', destinationId: 'solhara-dunes', image: 'solhara',
    pricePerPerson: 24900, duration: 4, pace: 'Balanced', featured: true,
    intro: 'Spend four days among warm dunes and cool canyon walls, with slow evenings around the fire.',
    inclusions: ['Three nights at Saffron Camp', 'Breakfasts and guided walks', 'Campfire dinner', 'Arrival and departure transfers'],
    itinerary: solhara,
  },
  {
    id: 'coves-and-clifftops', name: 'Coves & Clifftops', destinationId: 'neralune-coast', image: 'neralune',
    pricePerPerson: 32900, duration: 5, pace: 'Easygoing', featured: true,
    intro: 'Follow a quieter stretch of coast from sheltered coves to cliffside tables and late breakfasts.',
    inclusions: ['Four guesthouse nights', 'Daily breakfast', 'Guided coastal walk and cove outing', 'Arrival and departure transfers'],
    itinerary: neralune,
  },
  {
    id: 'high-lakes-traverse', name: 'High Lakes Traverse', destinationId: 'alto-vale', image: 'alto',
    pricePerPerson: 42900, duration: 6, pace: 'Active', featured: true,
    intro: 'Wake up by Pineglass Lake and spend six days exploring the ridges and tarns above Alto Vale.',
    inclusions: ['Five lodge nights', 'Daily breakfast and two trail lunches', 'Guides on ridge and tarn hikes', 'Arrival and departure transfers'],
    itinerary: alto,
  },
  {
    id: 'emberwick-slow-weekend', name: 'Emberwick Slow Weekend', destinationId: 'emberwick', image: 'emberwick',
    pricePerPerson: 17900, duration: 3, pace: 'Easygoing',
    intro: 'A long weekend among sandstone lanes, rooftop breakfasts and the small studios of Emberwick.',
    inclusions: ['Two courtyard-inn nights', 'Breakfasts and one dinner', 'Tile workshop materials', 'Guided market walk'],
    itinerary: emberwick,
  },
  {
    id: 'sandstone-and-spice', name: 'Sandstone & Spice', destinationId: 'solhara-dunes', image: 'solhara',
    pricePerPerson: 48900, duration: 7, pace: 'Balanced',
    intro: 'Link the stillness of Solhara with the markets and courtyard kitchens of Emberwick.',
    inclusions: ['Six nights at camp and a courtyard inn', 'Daily breakfast', 'Canyon guide and studio workshop', 'Inter-destination transfer'],
    itinerary: [
      ...solhara.slice(0, 3),
      { title: 'Across to Emberwick', description: 'Leave camp after breakfast and travel to Emberwick for a late courtyard lunch.', stops: ['Camp breakfast', 'Emberwick transfer', 'Courtyard lunch'] },
      ...emberwick,
    ],
  },
  {
    id: 'peaks-to-tidepools', name: 'Peaks to Tide Pools', destinationId: 'alto-vale', image: 'alto',
    pricePerPerson: 59900, duration: 8, pace: 'Active',
    intro: 'Begin in cool pine country and finish by the water, with time for a full coastal afternoon.',
    inclusions: ['Seven lodge and guesthouse nights', 'Daily breakfast', 'One guided ridge hike and cove outing', 'Inter-destination transfer'],
    itinerary: [
      ...alto.slice(0, 3),
      { title: 'Down to Neralune', description: 'Travel from the valley to the coast with a stop for lunch en route.', stops: ['Lodge checkout', 'Neralune transfer', 'Harbour evening'] },
      ...neralune.slice(1),
    ],
  },
]

export const demoCatalog: Catalog = {
  destinations: [
    {
      id: 'solhara-dunes', name: 'Solhara Dunes', region: 'Saffron Range', category: 'Desert', image: 'solhara',
      alt: 'Sculpted copper sand dunes with deep red shadows',
      tagline: 'Copper ridges, painted canyons and long evenings under the stars.',
      description: 'Follow a narrow wash into folded sandstone, then climb out onto an open line of dunes. Days here are built around the light, with shade at midday and time on the ridges when the sand cools.',
      bestTime: 'October to March', highlights: ['Saffron Ridge at sunset', 'The Painted Canyon trail', 'Wide skies above Saffron Camp'],
    },
    {
      id: 'neralune-coast', name: 'Neralune Coast', region: 'Aster Shore', category: 'Coast', image: 'neralune',
      alt: 'Coastal cliffs above a blue-green sea',
      tagline: 'Quiet coves and cliff walks along a bright stretch of coast.',
      description: 'The Aster Shore curves around a working harbour, with footpaths that descend to tide pools and sheltered beaches. Spend the morning on the water or let the day unfold from a table above the quay.',
      bestTime: 'April to September', highlights: ['Blue Tip Point footpath', 'Shell Beach at low tide', 'Kayaking in sheltered coves'],
    },
    {
      id: 'alto-vale', name: 'Alto Vale', region: 'Greycrown Highlands', category: 'Mountains', image: 'alto',
      alt: 'Turquoise alpine lake beneath a snowy peak and pine forest',
      tagline: 'Pine-fringed lakes, clear air and trails into the high country.',
      description: 'At the foot of Greycrown Ridge, Pineglass Lake is ringed by forest and short paths. Longer routes climb past stone shelters and quiet tarns, with days at the lodge between climbs.',
      bestTime: 'June to September', highlights: ['The Pineglass lakeshore', 'Greycrown Saddle', 'A loop of three upper tarns'],
    },
    {
      id: 'emberwick', name: 'Emberwick', region: 'Redstone Quarter', category: 'Culture', image: 'emberwick',
      alt: 'Sunlit ochre alley with a sandstone archway',
      tagline: 'Warm sandstone lanes, tile studios and courtyard kitchens.',
      description: 'Lantern Square sits at the heart of old Emberwick. Small workshops open onto shaded lanes, and the best way to see the quarter is a slow walk from the morning market to its rooftop cafés.',
      bestTime: 'November to February', highlights: ['The Lantern Square market', 'Hand-painted tile workshops', 'Breakfast on the old-town rooftops'],
    },
  ],
  packages,
}
