/** The collections page: every raccoon, outfit, place, vehicle and clip, in words. */

export const COLLECTIONS_PAGE = {
  title: 'Everything in the city, in one place.',
  intro:
    'Every raccoon, every outfit, every place and every set of wheels, each marked honestly: in the game today, being built, or planned.',
  updated: '21 December 2026',
  updatedIso: '2026-12-21',
} as const;

export const COLLECTIONS_TEXT = {
  sections: {
    characters: {
      title: 'Characters',
      lede: 'Twenty raccoons. Most you can play; a few run the place.',
    },
    outfits: {
      title: 'Outfits and accessories',
      lede: 'Barefoot by default. Everything else is on the rail in the wardrobe.',
    },
    places: {
      title: 'Places',
      lede: 'Doors you can walk through today, and the districts still going up.',
    },
    vehicles: {
      title: 'Vehicles',
      lede: 'What drives past your window, and what is being built in the garage.',
    },
    media: {
      title: 'Media',
      lede: "Clips and stills. Staged with the game's own characters and street.",
    },
  },
  playable: 'Playable',
  resident: 'Runs the place',
  slots: {
    body: 'Tops',
    outer: 'Jackets and coats',
    legs: 'Bottoms',
    head: 'Hats',
    neck: 'Neck',
    back: 'Bags',
    face: 'Eyewear',
  },
  venues: 'Doors you can open',
  districts: 'Districts',
  onTheRoad: 'On the road',
  classes: {
    cycle: 'Two wheels',
    city: 'City cars',
    family: 'Family cars',
    utility: 'Work vehicles',
    luxury: 'Big and fast',
    service: 'Public service',
  },
  notForSale: 'Not for sale',
  makers: 'The makers',
  garage: 'In the garage',
  paints: 'Paints',
  clips: 'Clips',
  stills: 'Stills',
  playClip: 'Play',
} as const;

export type CollectionId = keyof typeof COLLECTIONS_TEXT.sections;

export const COLLECTION_IDS: readonly CollectionId[] = [
  'characters',
  'outfits',
  'places',
  'vehicles',
  'media',
];
