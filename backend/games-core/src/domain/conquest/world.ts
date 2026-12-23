/** Mapa mundial clásico: 6 continentes, 42 territorios y sus fronteras (incluidas las rutas marítimas). */
export const CONTINENTS = {
  northAmerica: {
    bonus: 5,
    territories: ['alaska', 'northwest', 'greenland', 'alberta', 'ontario', 'quebec', 'westUs', 'eastUs', 'centralAmerica'],
  },
  southAmerica: { bonus: 2, territories: ['venezuela', 'peru', 'brazil', 'argentina'] },
  europe: { bonus: 5, territories: ['iceland', 'britain', 'scandinavia', 'northEurope', 'westEurope', 'southEurope', 'ukraine'] },
  africa: { bonus: 3, territories: ['northAfrica', 'egypt', 'eastAfrica', 'congo', 'southAfrica', 'madagascar'] },
  asia: {
    bonus: 7,
    territories: ['ural', 'siberia', 'yakutsk', 'kamchatka', 'irkutsk', 'mongolia', 'japan', 'afghanistan', 'china', 'middleEast', 'india', 'siam'],
  },
  oceania: { bonus: 2, territories: ['indonesia', 'newGuinea', 'westAustralia', 'eastAustralia'] },
} as const;

export const TERRITORIES: string[] = Object.values(CONTINENTS).flatMap((c) => [...c.territories]);

const BORDERS = `alaska:northwest,alberta,kamchatka northwest:alberta,ontario,greenland greenland:ontario,quebec,iceland
alberta:ontario,westUs ontario:westUs,eastUs,quebec quebec:eastUs westUs:eastUs,centralAmerica eastUs:centralAmerica
centralAmerica:venezuela venezuela:peru,brazil peru:brazil,argentina brazil:argentina,northAfrica iceland:britain,scandinavia
britain:scandinavia,northEurope,westEurope scandinavia:northEurope,ukraine northEurope:ukraine,southEurope,westEurope
westEurope:southEurope,northAfrica southEurope:ukraine,middleEast,egypt,northAfrica ukraine:middleEast,afghanistan,ural
northAfrica:egypt,eastAfrica,congo egypt:middleEast,eastAfrica eastAfrica:congo,southAfrica,madagascar,middleEast
congo:southAfrica southAfrica:madagascar ural:siberia,china,afghanistan siberia:yakutsk,irkutsk,mongolia,china
yakutsk:kamchatka,irkutsk kamchatka:irkutsk,mongolia,japan irkutsk:mongolia mongolia:japan,china afghanistan:china,india,middleEast
china:india,siam middleEast:india india:siam siam:indonesia indonesia:newGuinea,westAustralia newGuinea:westAustralia,eastAustralia
westAustralia:eastAustralia`;

export const NEIGHBORS: Record<string, string[]> = Object.fromEntries(TERRITORIES.map((t) => [t, [] as string[]]));
for (const entry of BORDERS.split(/\s+/)) {
  const [from, list] = entry.split(':') as [string, string];
  for (const to of list.split(',')) {
    NEIGHBORS[from]!.push(to);
    NEIGHBORS[to]!.push(from);
  }
}
