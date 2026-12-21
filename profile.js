/* Linear references for the route inspector. All distances are in route metres.
   Street labels are approximate OSRM step names, never evidence for a facility. */
const VTProfile=(()=>{
  // December 2026. Adapted from Ville de Gatineau, VOIE_PUBLIQUE,
  // TROTTOIR, PISTE_CYCLABLE and the winter network (https://creativecommons.org/licenses/by/4.0/)
  // and © OpenStreetMap contributors (https://www.openstreetmap.org/copyright).
  // Cross-checked against Gouvernement du Québec, Orthomosaïque Outaouais
  // 20 cm, 9 November 2024. Each note covers one directed stretch of road or path.
  // They never change the facility lookup or score.
  // Rue Front, OSM way 22939513, from Principale to Derwin. Bound each
  // direction by the same junctions so a turn never inherits the next block.
  const front=[
    [-75.854452,45.394298],[-75.854460,45.394359],[-75.854462,45.394378],
    [-75.854495,45.394602],[-75.854549,45.394976],[-75.854553,45.395021],
    [-75.854619,45.395553],[-75.854648,45.395766],[-75.854693,45.396103],
    [-75.854752,45.396544],[-75.854808,45.396964],[-75.854825,45.397092],
    [-75.854866,45.397403],[-75.854896,45.397626]
  ];
  function frontBlock(code,start,end,north,south){
    const points=front.slice(start,end+1);
    return [north,south].map(([to,en,fr],i)=>({
      id:'front-'+code+(i?'-south':'-north'),street:'Rue Front',
      en:['To Rue '+to+' · 40 km/h limit',en],
      fr:['Vers la rue '+to+' · Limite de 40 km/h',fr],
      points:i?points.slice().reverse():points
    }));
  }
  // Saint-Raymond, Alexandre-Taché to Marcel-Chaput. The west path
  // (OSM 802179448) runs south in way order. Both crossings are outside it.
  const saintRaymondPath=[
    [-75.761107,45.419900],[-75.761090,45.419691],[-75.761035,45.419496],
    [-75.760909,45.418634],[-75.760838,45.418160],[-75.760786,45.417843],
    [-75.760753,45.417718],[-75.760752,45.417669],[-75.760754,45.417619],
    [-75.760760,45.417576],[-75.760783,45.417517],[-75.760795,45.417476]
  ];
  // Rue Main runs south in OSM ways 1489006371 and 162874723. Store
  // the reviewed portions northbound. The west path (117892275) splits
  // at the pedestrian link north of Canipco, not at the road junction.
  const mainRoad=[
    [-75.650045,45.477160],[-75.650131,45.478025],[-75.650172,45.478396],
    [-75.650225,45.478915],[-75.650241,45.479051],[-75.650252,45.479130],
    [-75.650293,45.479239],[-75.650332,45.479324],[-75.650472,45.479515],
    [-75.650510,45.479577],[-75.650536,45.479637],[-75.650551,45.479706],
    [-75.650554,45.479730],[-75.650699,45.480923],[-75.650759,45.481411]
  ];
  const mainPath=[
    [-75.650045,45.477160],[-75.650102,45.477161],[-75.650170,45.477647],
    [-75.650217,45.477948],[-75.650324,45.478908],[-75.650348,45.479121],
    [-75.650353,45.479162],[-75.650444,45.479340],[-75.650519,45.479454],
    [-75.650561,45.479521],[-75.650590,45.479581],[-75.650621,45.479659],
    [-75.650630,45.479725],[-75.650655,45.480015],[-75.650676,45.480057],
    [-75.650711,45.480097],[-75.650729,45.480133],[-75.650804,45.480918],
    [-75.650861,45.481359]
  ];
  function mainSection(key,points,north,south){
    return [north,south].map(([en,fr],i)=>({
      id:'main-'+key+(i?'-south':'-north'),street:'Rue Main',en,fr,
      points:i?points.slice().reverse():points
    }));
  }
  // Alexandre-Taché. OSM 161997742 runs west, opposite the morning
  // reservation in Gatineau bylaw 300-2006, Annex I (Hull). Stop the
  // separate path note before the crossing of Rue des Orchidées.
  const tacheWest=[
    [-75.754596,45.419923],[-75.754728,45.419898],[-75.755149,45.419812],
    [-75.755499,45.419740],[-75.755883,45.419654],[-75.756184,45.419584],
    [-75.756556,45.419480],[-75.756721,45.419432],[-75.756898,45.419373],
    [-75.757015,45.419328],[-75.757130,45.419280],[-75.757265,45.419219],
    [-75.757397,45.419155],[-75.757514,45.419094],[-75.757933,45.418868],
    [-75.758680,45.418458],[-75.759302,45.418103]
  ];
  const tachePath=[[-75.755636,45.419818],[-75.754701,45.419999]];
  const tacheStreet='Boulevard Alexandre-Taché';
  // Rue Nobert, way 40750308. Split at the footpath to des Dunes
  // (node 1749122247) so a turn there never inherits the dead end.
  const nobert=[
    [-75.684501,45.497264],[-75.684476,45.497245],[-75.684429,45.497208],
    [-75.684199,45.497058],[-75.684120,45.497015],[-75.684017,45.496976],
    [-75.683891,45.496940],[-75.683751,45.496912],[-75.683509,45.496868],
    [-75.683428,45.496856],[-75.683347,45.496853],[-75.683267,45.496856],
    [-75.683167,45.496866],[-75.683056,45.496888],[-75.682964,45.496916],
    [-75.682878,45.496954],[-75.682782,45.497010],[-75.682601,45.497133],
    [-75.682186,45.497526],[-75.682114,45.497609],[-75.682024,45.497717],
    [-75.681931,45.497836],[-75.681147,45.499117]
  ];
  function nobertBlock(start,end,outbound,returning){
    const points=nobert.slice(start,end+1);
    return [outbound,returning].map(([id,en,fr],i)=>({
      id:'nobert-'+id,street:'Rue Nobert',en,fr,
      points:i?points.slice().reverse():points
    }));
  }
  // Rue de Vernon, OSM way 26320481, Pink to the exit of the first bend.
  // Stop at the driveway at node 12569810603. The path across Pink has its own geometry.
  const vernon=[
    [-75.799990,45.443029],[-75.800038,45.443345],[-75.800194,45.444357],
    [-75.800252,45.444737],[-75.800345,45.445343],[-75.800351,45.445382],
    [-75.800628,45.447181],[-75.800965,45.449375],[-75.801046,45.449898],
    [-75.801159,45.450637],[-75.801288,45.451476],[-75.801332,45.451726],
    [-75.801395,45.452171],[-75.801431,45.452322],[-75.801485,45.452445],
    [-75.801501,45.452468],[-75.801555,45.452548],[-75.801662,45.452659],
    [-75.801707,45.452695],[-75.801772,45.452745],[-75.801874,45.452809],
    [-75.801918,45.452837],[-75.802064,45.452903],[-75.802149,45.452929],
    [-75.802221,45.452951],[-75.802397,45.452984],[-75.802574,45.453000],
    [-75.802804,45.453006],[-75.802831,45.453004]
  ];
  function vernonBlock(start,end,outbound,returning){
    const points=vernon.slice(start,end+1);
    return [outbound,returning].map(([id,en,fr],i)=>({
      id:'vernon-'+id,street:'Rue de Vernon',en,fr,
      points:i?points.slice().reverse():points
    }));
  }
  // Hautes-Plaines. The divided road and the north path use separate chains.
  // OSM 1254088040 eastbound and 192005738 westbound, before the eastern loop.
  const hautesEast=[
    [-75.756733,45.471385],[-75.755506,45.471339],[-75.754943,45.471319],
    [-75.754576,45.471305],[-75.753835,45.471270],[-75.753566,45.471257]
  ];
  const hautesWest=[
    [-75.753552,45.471380],[-75.753720,45.471393],[-75.754022,45.471406],
    [-75.754342,45.471421],[-75.754753,45.471436],[-75.756604,45.471505]
  ];
  // 1530558319 between the crossings, then the two Citadelle arms and island.
  const hautesPath=[
    [-75.756544,45.471574],[-75.756508,45.471574],[-75.756185,45.471559],
    [-75.754550,45.471496],[-75.754278,45.471483],[-75.753627,45.471450]
  ];
  const citadelleCrossing=[
    [-75.756966,45.471589],[-75.756885,45.471587],[-75.756824,45.471585],
    [-75.756679,45.471580],[-75.756609,45.471578],[-75.756544,45.471574]
  ];
  const hautesStreet='Boulevard des Hautes-Plaines';
  // Riel between Alie and Normandie. The roadways (12909790, 1489622869)
  // and the marked crossing west of Alie (1529520516) have distinct endpoints.
  const rielEast=[
    [-75.760943,45.464092],[-75.760606,45.464115],[-75.759113,45.464219],
    [-75.758146,45.464275],[-75.758008,45.464275],[-75.757856,45.464267],
    [-75.757698,45.464250],[-75.757580,45.464230],[-75.757389,45.464187]
  ];
  const rielWest=[
    [-75.757302,45.464308],[-75.757494,45.464353],[-75.757649,45.464379],
    [-75.757833,45.464400],[-75.758016,45.464410],[-75.758181,45.464412],
    [-75.759143,45.464355],[-75.760839,45.464226],[-75.760961,45.464217]
  ];
  const rielCrossing=[
    [-75.761046,45.464252],[-75.761040,45.464212],[-75.761025,45.464086],
    [-75.761021,45.464043]
  ];
  // Atmosphère between Firmament and Équateur. The crossing and the
  // two-way road share just one vertex. The divided approaches differ.
  const atmosphereMain=[
    [-75.784081,45.439017],[-75.783874,45.439173],[-75.783771,45.439240],
    [-75.783559,45.439379],[-75.783450,45.439449],[-75.783382,45.439493],
    [-75.783240,45.439576],[-75.783106,45.439647],[-75.782963,45.439711],
    [-75.782807,45.439776],[-75.782723,45.439807],[-75.782648,45.439835],
    [-75.782513,45.439880],[-75.782418,45.439911]
  ];
  const atmosphereEast=[
    [-75.782418,45.439911],[-75.782221,45.439950],[-75.781989,45.440001],
    [-75.781863,45.440034],[-75.781631,45.440069],[-75.781502,45.440085]
  ];
  const atmosphereWest=[
    [-75.781523,45.440145],[-75.781645,45.440129],[-75.781880,45.440086],
    [-75.781953,45.440076],[-75.782021,45.440059],[-75.782265,45.440002],
    [-75.782418,45.439911]
  ];
  const atmosphereCross=[
    [-75.783313,45.439460],[-75.783382,45.439493],[-75.783446,45.439546]
  ];
  // Chemin Fogarty, municipal 1285. OSM 1313340515 runs south here.
  // The city's 70 km/h limit is from Règlement 303-2007, art. 2, 3° i).
  const fogartySouth=[
    [-75.661468,45.536459],[-75.661313,45.535466],[-75.661108,45.533997],
    [-75.660844,45.532090],[-75.660561,45.530120]
  ];
  // Chemin Fraser at Diane-Aldred. Separate one-way roads 13611 and
  // 13535 (OSM 1204675649 and 1204675642) meet at the parking entrances.
  const fraserSouth=[
    [-75.825827,45.400031],[-75.825769,45.399525],[-75.825767,45.399501],
    [-75.825696,45.399165],[-75.825664,45.399083],[-75.825560,45.398858],
    [-75.825172,45.398264],[-75.824911,45.398068]
  ];
  const fraserNorth=[
    [-75.824911,45.398068],[-75.824930,45.398204],[-75.825475,45.399004],
    [-75.825532,45.399123],[-75.825577,45.399301],[-75.825620,45.399782],
    [-75.825642,45.399943],[-75.825656,45.400041]
  ];
  // Queen's Park, OSM 92903820 from the island to du Corail. Split at
  // 969470976 before the bends. Only 44453628 runs east around the island.
  const queensPark=[
    [-75.876283,45.406098],[-75.876402,45.406160],[-75.876714,45.406289],
    [-75.876992,45.406398],[-75.879593,45.407417],[-75.879970,45.407539],
    [-75.880239,45.407612],[-75.880526,45.407661],[-75.880831,45.407681],
    [-75.881161,45.407679],[-75.881489,45.407664],[-75.882647,45.407594],
    [-75.882943,45.407585],[-75.883106,45.407594],[-75.883231,45.407623],
    [-75.883327,45.407672],[-75.883379,45.407754],[-75.883409,45.407852],
    [-75.883426,45.408046],[-75.883465,45.408344],[-75.883512,45.408444],
    [-75.883590,45.408509],[-75.883691,45.408552],[-75.883841,45.408580],
    [-75.884155,45.408645],[-75.884328,45.408699],[-75.884490,45.408762],
    [-75.884826,45.408933]
  ];
  const queensIsland=[
    [-75.876283,45.406098],[-75.876145,45.406008],[-75.876054,45.405978],
    [-75.875856,45.405951],[-75.875647,45.405943],[-75.875365,45.405918]
  ];
  const queensShore=queensPark.slice(0,12),queensBends=queensPark.slice(11);
  // Rue Notre-Dame, OSM 973129873 and 1536867930. Split at de Vimy.
  const notreDame=[
    [-75.639671,45.481381],[-75.639580,45.481375],[-75.638732,45.481313],
    [-75.638054,45.481239],[-75.637165,45.481144],[-75.636476,45.481060],
    [-75.636406,45.481052],[-75.635539,45.480962]
  ];
  const labrosseVimy=notreDame.slice(0,7),vimyGroulx=notreDame.slice(6);
  // Chemin Dufresne. Keep the bridge (OSM 498807584) separate from
  // its approaches and require both legs of the bend at Myre.
  const dufresneBridge=[
    [-75.606551,45.522438],[-75.606425,45.522580]
  ];
  const dufresneBend=[
    [-75.604008,45.526881],[-75.603943,45.526948],[-75.603833,45.527030]
  ];
  // Boulevard du Plateau. The two one-way roads and the two-way path
  // have distinct node chains, even where the same driveway crosses them.
  const plateauEast=[
    [-75.807858,45.421747],[-75.807702,45.421813],[-75.807554,45.421883],
    [-75.807496,45.421919]
  ];
  const plateauNorth=[
    [-75.806959,45.422300],[-75.806861,45.422396],[-75.806757,45.422511],
    [-75.806672,45.422611],[-75.806609,45.422708],[-75.806559,45.422795]
  ];
  const plateauSouth=[
    [-75.806802,45.422649],[-75.806879,45.422557],[-75.806961,45.422468]
  ];
  const plateauWest=[
    [-75.808112,45.421781],[-75.808282,45.421733],[-75.808426,45.421697]
  ];
  const plateauPath=[
    [-75.808824,45.421445],[-75.808725,45.421461],[-75.808148,45.421595]
  ];
  // Promenade Crescent. Require the complete crossing, bend or pair of junctions.
  const crescentVanier=[
    [-75.806086,45.396513],[-75.805974,45.396504],[-75.805899,45.39651],
    [-75.805859,45.396513],[-75.80562,45.396555]
  ];
  const crescentBend=[
    [-75.803257,45.397151],[-75.803028,45.397143],[-75.802909,45.39714],
    [-75.802533,45.397104]
  ];
  const crescentAspen=[
    [-75.801098,45.396593],[-75.800919,45.396473],[-75.80066,45.396225],
    [-75.800437,45.395986]
  ];
  // Davidson Est. Two crossings on the north path and a separate one on the road.
  const davidsonMingan=[
    [-75.64912,45.507837],[-75.649,45.507847],[-75.648883,45.507856]
  ];
  const davidsonRichmond=[
    [-75.645493,45.508164],[-75.645406,45.508172],[-75.645303,45.508181]
  ];
  const davidsonLarcher=[
    [-75.647565,45.507901],[-75.646711,45.507973],[-75.646611,45.507983]
  ];
  // Laurier. The south path crosses Eddy's slip lane separately from Eddy.
  const laurierSlip=[
    [-75.719536,45.424503],[-75.719519,45.424468],[-75.7195,45.424424]
  ];
  const laurierJos=[
    [-75.716688,45.424583],[-75.716599,45.424587],[-75.716505,45.424586]
  ];
  // Kelly, OSM 90042822. Keep the western access=private way out of these chains.
  const kellyDaly=[
    [-75.882641,45.482561],[-75.880926,45.482686],[-75.875683,45.483076]
  ];
  const kellyStream=[
    [-75.870692,45.483358],[-75.870509,45.483409],[-75.870252,45.483458],
    [-75.869967,45.483503],[-75.869715,45.483526]
  ];
  const kellyMontagne=[
    [-75.867654,45.483882],[-75.867584,45.483987],[-75.867435,45.484608],[-75.867426,45.484678]
  ];
  // Davidson Ouest. Separate the path on the north side from both road approaches.
  const davidsonOuestSignal=[
    [-75.677023,45.504842],[-75.677028,45.504869],[-75.677037,45.504946],[-75.677038,45.505001]
  ];
  const davidsonOuestShops=[
    [-75.676995,45.505015],[-75.6765,45.505039],[-75.676482,45.50504],[-75.67607,45.505069],
    [-75.676037,45.505071],[-75.675813,45.505089],[-75.675706,45.505103]
  ];
  const davidsonOuestCrossing=[
    [-75.674698,45.505453],[-75.674655,45.505471],[-75.674578,45.505504]
  ];
  // Boulevard des Affaires. Keep the turn lane and the two pedestrian crossings separate.
  const affairesAccessEast=[
    [-75.647651,45.514492],[-75.646882,45.514554],[-75.646465,45.514587],[-75.646379,45.514594]
  ];
  const affairesLabrosseEast=[
    [-75.645443,45.51467],[-75.645197,45.51469],[-75.644918,45.514713],[-75.644838,45.514734],
    [-75.644819,45.514736]
  ];
  const affairesLabrosseWest=[
    [-75.643848,45.514913],[-75.644012,45.5149],[-75.644474,45.514866],[-75.644506,45.514864],
    [-75.644656,45.514851]
  ];
  const affairesAccessWest=[
    [-75.644804,45.514837],[-75.645575,45.514777],[-75.64568,45.514769],[-75.645971,45.514745],
    [-75.646318,45.514716],[-75.6464,45.514709]
  ];
  const affairesTurnSouth=[
    [-75.644918,45.514713],[-75.644847,45.514674],[-75.644805,45.51465],[-75.64476,45.514625],
    [-75.644603,45.514536]
  ];
  const affairesIslandEast=[
    [-75.644835,45.514626],[-75.644805,45.51465],[-75.644775,45.514676],[-75.644726,45.514679],
    [-75.64471,45.514681],[-75.644628,45.514687],[-75.644509,45.514697],[-75.644488,45.5147]
  ];
  // Boulevard Fournier. City bylaw 300-2006, annex I. Keep the ramp and river path separate.
  const fournierSouth=[
    [-75.703159,45.455208],[-75.703218,45.455154],[-75.706034,45.452513],[-75.706667,45.452042]
  ];
  const fournierNorth=[
    [-75.706526,45.451953],[-75.705862,45.452426],[-75.703028,45.455006],[-75.702987,45.455044],
    [-75.702936,45.455091]
  ];
  const fournierParkOut=[
    [-75.703206,45.45533],[-75.70322,45.455306],[-75.703249,45.455254],[-75.703285,45.455221],
    [-75.703313,45.455196],[-75.703274,45.455178],[-75.703218,45.455154],[-75.702987,45.455044],
    [-75.702951,45.455026],[-75.70293,45.455015]
  ];
  const fournierUnderWest=[
    [-75.701439,45.455488],[-75.701468,45.455638],[-75.701515,45.455747],[-75.701534,45.455791],
    [-75.701618,45.455939],[-75.701688,45.456036],[-75.701724,45.456075],[-75.701871,45.456164],
    [-75.702018,45.456228],[-75.702169,45.456306],[-75.702224,45.456318],[-75.702272,45.456316],
    [-75.702401,45.456289]
  ];
  const fournierRampUp=[
    [-75.701439,45.455488],[-75.701493,45.455512],[-75.701586,45.455565],[-75.70165,45.455593],
    [-75.701688,45.455607],[-75.701737,45.455624],[-75.701815,45.455641],[-75.701926,45.455656],
    [-75.702031,45.455702],[-75.702058,45.455737],[-75.702066,45.455774],[-75.702045,45.455816],
    [-75.701812,45.456028]
  ];
  // Montée Mineault. The railway crosses at grade. The A-50 passes underneath.
  const mineaultMongeon=[
    [-75.527642,45.515208],[-75.527451,45.51508],[-75.527349,45.515003],[-75.527258,45.514936]
  ];
  const mineaultChauret=[
    [-75.528729,45.518506],[-75.5287,45.518322],[-75.528388,45.516121]
  ];
  const mineaultOverpass=[
    [-75.529292,45.52216],[-75.529177,45.521409]
  ];
  // Amérique-Française. Match the road, west path and crossing sequence independently.
  const ameriqueDriveways=[
    [-75.802131,45.4286],[-75.802305,45.429841],[-75.802358,45.430221],[-75.802364,45.430263],
    [-75.802427,45.430712],[-75.802446,45.430844]
  ];
  const ameriquePath=[
    [-75.802354,45.429583],[-75.802399,45.429837],[-75.802456,45.430213],[-75.802462,45.430255],
    [-75.802525,45.430705],[-75.802538,45.430786],[-75.802567,45.430986]
  ];
  const ameriqueMaille=[
    [-75.802683,45.431718],[-75.802689,45.431795],[-75.80269,45.431862],[-75.802596,45.431866],
    [-75.802521,45.431869]
  ];
  // Galène. The two-stage crossing of Cité-des-Jeunes has its own geometry.
  const galeneMineurs=[
    [-75.783745,45.47454],[-75.783799,45.4745],[-75.784147,45.474279],[-75.78417,45.474263],
    [-75.784243,45.474213]
  ];
  const galeneSilex=[
    [-75.785342,45.477282],[-75.784057,45.476582],[-75.784,45.476544],[-75.783949,45.476503],
    [-75.783905,45.476448],[-75.783875,45.476388],[-75.783848,45.476301],[-75.783831,45.476228],
    [-75.783819,45.476152],[-75.783623,45.474973]
  ];
  const galeneGranite=[
    [-75.787548,45.477688],[-75.786979,45.477428],[-75.78693,45.477412],[-75.786849,45.477392],
    [-75.786749,45.477379],[-75.786636,45.47737],[-75.786516,45.477375]
  ];
  const galeneCrossing=[
    [-75.784423,45.474265],[-75.784404,45.474277],[-75.784385,45.47429],[-75.784353,45.474313],
    [-75.784334,45.474327],[-75.784311,45.474344]
  ];
  // Cheval-Blanc. Distinguish the road bridge from the path along its west side.
  const chevalMaloney=[
    [-75.580107,45.494329],[-75.580114,45.494376],[-75.580169,45.494786],[-75.580233,45.495162],
    [-75.580246,45.495235]
  ];
  const chevalRita=[
    [-75.580265,45.495348],[-75.580609,45.497403],[-75.580619,45.49746],[-75.580714,45.498035]
  ];
  const chevalRoad=[
    [-75.580843,45.498812],[-75.580936,45.499371],[-75.581022,45.499818],[-75.581098,45.50031]
  ];
  const chevalChateau=[
    [-75.5806,45.496708],[-75.58072,45.497395],[-75.580727,45.497451],[-75.58074,45.497531],
    [-75.580746,45.497555]
  ];
  const chevalPath=[
    [-75.580746,45.497555],[-75.580831,45.498026],[-75.58088,45.498302],[-75.580919,45.498519],
    [-75.580932,45.498596],[-75.580968,45.498807],[-75.580982,45.498888],[-75.581049,45.49916],
    [-75.580997,45.499327],[-75.581079,45.499823],[-75.581119,45.499891],[-75.581163,45.500199],
    [-75.581163,45.500259]
  ];
  // Duquette Ouest, from Main to Laviolette. Way 40833262 runs east.
  const duquetteMain=[
    [-75.651864,45.490831],[-75.651985,45.490822],[-75.652054,45.490817],
    [-75.652244,45.490802],[-75.65282,45.490757]
  ];
  const duquetteHetu=[
    [-75.653608,45.490699],[-75.653671,45.490694],[-75.65443,45.490627],
    [-75.65457,45.49061]
  ];
  const duquetteVigneau=[
    [-75.656619,45.49045],[-75.657217,45.490408],[-75.657328,45.4904],
    [-75.657555,45.490383],[-75.65766,45.490377]
  ];
  const duquetteSchool=[
    [-75.658689,45.490308],[-75.658771,45.490303],[-75.659614,45.490243],
    [-75.659712,45.490236]
  ];
  const duquetteLaviolette=[
    [-75.659712,45.490236],[-75.660646,45.49018],[-75.660748,45.490174]
  ];
  // Chemin McConnell eastbound. The route uses the north path after Samuel-Edey.
  const mcConnellWilfrid=[
    [-75.838804,45.410097],[-75.838725,45.410102],[-75.838607,45.410111],
    [-75.836325,45.410271]
  ];
  const mcConnellTrappeurs=[
    [-75.833102,45.410605],[-75.832507,45.410647],[-75.832343,45.410656],
    [-75.831444,45.410716]
  ];
  const mcConnellGap=[
    [-75.831444,45.410716],[-75.829662,45.41083],[-75.829545,45.410837]
  ];
  const mcConnellTurn=[
    [-75.829545,45.410837],[-75.829432,45.410844],[-75.829442,45.410925],
    [-75.829337,45.410969],[-75.829243,45.410962]
  ];
  const mcConnellEmerald=[
    [-75.828331,45.410996],[-75.828254,45.410971],[-75.828164,45.410977],
    [-75.828058,45.410984],[-75.827959,45.411031]
  ];
  // Rue Ernest-Gaboury northbound, from Nelligan to de Grondines. The park path is separate.
  const ernestGabouryNelligan=[
    [-75.697548,45.486672],[-75.697537,45.486727],[-75.697529,45.48677],
    [-75.697451,45.487289]
  ];
  const ernestGabouryRene=[
    [-75.697675,45.488781],[-75.697681,45.488851],[-75.697695,45.488925],
    [-75.697792,45.489508]
  ];
  const ernestGabouryVerendrye=[
    [-75.697818,45.489661],[-75.697834,45.489753],[-75.697848,45.489834],
    [-75.697865,45.489937]
  ];
  const ernestGabouryPark=[
    [-75.698032,45.490869],[-75.698035,45.490974],[-75.69803,45.491054],
    [-75.698011,45.491149],[-75.697989,45.491235],[-75.697956,45.49132],
    [-75.697917,45.491403]
  ];
  const ernestGabouryMorency=[
    [-75.697727,45.491648],[-75.697612,45.491741],[-75.697522,45.491822],
    [-75.697399,45.491915],[-75.697238,45.49203],[-75.696785,45.492354]
  ];
  // Chemin Daly northbound from Baillie to Kelly.
  const dalyBaillie=[
    [-75.878042,45.467531],[-75.87808,45.46775],[-75.878589,45.470642]
  ];
  const dalyKelly=[
    [-75.879725,45.476604],[-75.88003,45.478201],[-75.880926,45.482686]
  ];
  // Rue Jolicoeur westbound from Isabelle to Riel.
  const jolicoeurIsabelle=[
    [-75.746087,45.459837],[-75.746129,45.459853],[-75.746839,45.460055]
  ];
  const jolicoeurChouinard=[
    [-75.747107,45.460134],[-75.747183,45.460157],[-75.747263,45.460187]
  ];
  const jolicoeurPhilias=[
    [-75.747287,45.460196],[-75.748639,45.460846],[-75.748717,45.460883],
    [-75.748788,45.460917]
  ];
  const jolicoeurMeilleur=[
    [-75.750764,45.460995],[-75.750989,45.460983],[-75.751084,45.460978],
    [-75.751637,45.460947],[-75.751747,45.46094],[-75.751865,45.460933]
  ];
  const jolicoeurRiel=[
    [-75.753191,45.460826],[-75.753713,45.460681],[-75.753747,45.460671],
    [-75.753806,45.460655]
  ];
  // Rue Boisvert from Perry to Cook, opposite OSM way 48725404. Ville de Gatineau, règlement 300-2006, annexe XII.
  const boisvertPerry=[
    [-75.88282,45.450565],[-75.880474,45.450779],[-75.880311,45.450703]
  ];
  const boisvertSouth=[
    [-75.880311,45.450703],[-75.879312,45.445692],[-75.876265,45.446039]
  ];
  const boisvertCook=[
    [-75.876265,45.446039],[-75.877565,45.452796]
  ];
  // Montée Chauret from Maloney Est to Mineault, OSM ways 44308756 and 1435311810. Québec orthophotos, 2024.
  const chauretMaloney=[
    [-75.541052,45.510044],[-75.541108,45.510161],[-75.541296,45.510555],
    [-75.541346,45.510739]
  ];
  const chauretEntrances=[
    [-75.541346,45.510739],[-75.541688,45.512821],[-75.541914,45.514173],
    [-75.541883,45.515169]
  ];
  const chauretRail=[
    [-75.541883,45.515169],[-75.541874,45.515288],[-75.541763,45.51581]
  ];
  const chauretRiver=[
    [-75.541763,45.51581],[-75.541597,45.516158],[-75.541341,45.516317],
    [-75.53908,45.517087],[-75.537995,45.517151],[-75.534439,45.517436],
    [-75.533339,45.517542],[-75.531967,45.517784]
  ];
  const chauretMineault=[
    [-75.531967,45.517784],[-75.529127,45.518431],[-75.528852,45.518487],
    [-75.528811,45.518495],[-75.528771,45.518501],[-75.528729,45.518506]
  ];
  // Rue de Bourdon opposite OSM 44330965. Québec orthophotos, 2024. Gatineau, règlement 300-2006, annexe XII.
  const bourdonEast=[
    [-75.734488,45.512544],[-75.733285,45.512019],[-75.733119,45.511921],
    [-75.733057,45.511794],[-75.733065,45.511685],[-75.733166,45.511517],
    [-75.733295,45.511338],[-75.733366,45.511161],[-75.733183,45.509421]
  ];
  const bourdonSoutheast=[
    [-75.733183,45.509421],[-75.733171,45.509218],[-75.733193,45.509053],
    [-75.733296,45.508932],[-75.733498,45.508844],[-75.733939,45.508797],
    [-75.734379,45.508756],[-75.735002,45.508521]
  ];
  const bourdonSouth=[
    [-75.735002,45.508521],[-75.735214,45.508437],[-75.735437,45.508369],
    [-75.736948,45.508272],[-75.737124,45.508291],[-75.737282,45.508337],
    [-75.737461,45.508506],[-75.737484,45.508634],[-75.737275,45.509248],
    [-75.7372,45.509462],[-75.737222,45.509961],[-75.73728,45.510416]
  ];
  const bourdonMedian=[
    [-75.73728,45.510416],[-75.737293,45.51052]
  ];
  const bourdonWest=[
    [-75.737293,45.51052],[-75.737426,45.511705],[-75.737396,45.511896],
    [-75.737348,45.512034],[-75.735678,45.513951],[-75.735604,45.514072],
    [-75.735577,45.514176],[-75.735547,45.514325]
  ];
  const bourdonPath=[
    [-75.735547,45.514325],[-75.735479,45.514452],[-75.735346,45.514545],
    [-75.73521,45.514584],[-75.73387,45.514663]
  ];
  const bourdonNorth=[
    [-75.73387,45.514663],[-75.732926,45.514723]
  ];
  // Route 148, from the western Mongeon junction to Kamouraska. Gatineau
  // shoulders 102 and 170, bylaw 303-2007 art. 2, Québec orthophotos (2024).
  // Separate carriageways at the median (OSM 88424097 east, 88424093 west).
  const montrealOuestMongeon=[
    [-75.528148,45.514123],[-75.52705,45.514355],[-75.526675,45.514447],
    [-75.526282,45.514552],[-75.525942,45.514658],[-75.525648,45.514763],
    [-75.525375,45.514865],[-75.524558,45.515183]
  ];
  const montrealOuestBridge=[
    [-75.524558,45.515183],[-75.523693,45.515526],[-75.523187,45.515739]
  ];
  const montrealOuestRiver=[
    [-75.523187,45.515739],[-75.522414,45.516047],[-75.521691,45.51633],
    [-75.521442,45.516434],[-75.520976,45.516614],[-75.520594,45.516743],
    [-75.520186,45.516863],[-75.519743,45.516984]
  ];
  const montrealOuestHomes=[
    [-75.519743,45.516984],[-75.51938,45.517067],[-75.519039,45.517131],
    [-75.518575,45.517217],[-75.517094,45.517444],[-75.516884,45.517476],
    [-75.512676,45.518113]
  ];
  const montrealOuestFields=[
    [-75.512676,45.518113],[-75.512645,45.518117],[-75.511604,45.518291],
    [-75.511076,45.518384],[-75.510574,45.518486],[-75.510135,45.518595],
    [-75.50899,45.518891],[-75.507012,45.519419],[-75.506442,45.519572],
    [-75.505515,45.519791],[-75.505318,45.519837]
  ];
  const montrealOuestMedianEast=[
    [-75.505318,45.519837],[-75.504179,45.520084],[-75.503807,45.520165],
    [-75.503361,45.520217],[-75.503235,45.520236],[-75.502898,45.520309],
    [-75.502663,45.520377],[-75.502386,45.520461]
  ];
  const montrealOuestMedianWest=[
    [-75.502386,45.520461],[-75.50278,45.520414],[-75.50295,45.520385],
    [-75.503241,45.520327],[-75.503268,45.520322],[-75.50339,45.520292],
    [-75.503807,45.520165],[-75.504179,45.520084],[-75.505318,45.519837]
  ];
  const montrealOuestKamouraska=[
    [-75.502386,45.520461],[-75.502023,45.520537],[-75.501586,45.520628],
    [-75.500649,45.520823]
  ];
  // Rue d’Auvergne from Saint-Louis to Gascogne. Gatineau road inventory,
  // Québec 2024 orthophotos and OSM ways 1583746491, 1487064246 and
  // 40242696 in reverse. Keep the sidewalk and planned cycle lines separate.
  const auvergne=[
    [-75.727252,45.472937],[-75.72711,45.472996],[-75.727054,45.473019],
    [-75.727022,45.473032],[-75.726905,45.473081],[-75.726805,45.473128],
    [-75.726764,45.47315],[-75.726751,45.473157],[-75.726714,45.473192],
    [-75.726685,45.473235],[-75.726599,45.473452],[-75.726548,45.473596],
    [-75.726356,45.474077],[-75.726146,45.474604],[-75.726109,45.474675],
    [-75.725982,45.474872],[-75.725897,45.47498],[-75.725828,45.475062],
    [-75.725759,45.475128],[-75.725683,45.475195],[-75.725594,45.475265],
    [-75.72542,45.475402],[-75.725332,45.475467],[-75.725277,45.475508],
    [-75.724823,45.475846],[-75.722943,45.477221],[-75.722317,45.477677],
    [-75.722243,45.477731],[-75.721544,45.478257],[-75.721184,45.47853],
    [-75.721059,45.478617],[-75.720949,45.478673],[-75.720864,45.478723],
    [-75.720766,45.478768],[-75.72068,45.478803],[-75.720658,45.478811],
    [-75.720597,45.478832],[-75.720466,45.478859],[-75.720363,45.478874],
    [-75.720242,45.478889],[-75.719655,45.478948],[-75.719602,45.478954],
    [-75.719156,45.478979],[-75.719022,45.478979],[-75.718886,45.478976],
    [-75.718762,45.478971],[-75.718019,45.478886],[-75.717061,45.478769],
    [-75.716589,45.478707],[-75.716499,45.478695],[-75.716464,45.478691],
    [-75.716366,45.478673],[-75.716224,45.478638],[-75.716107,45.478606],
    [-75.716011,45.478572],[-75.715925,45.478541],[-75.715824,45.478499],
    [-75.715719,45.478445],[-75.715619,45.478392],[-75.715533,45.478335],
    [-75.715518,45.478325],[-75.715446,45.478276],[-75.715347,45.478193],
    [-75.715255,45.478106],[-75.715173,45.478013],[-75.7151,45.477918],
    [-75.715033,45.477819],[-75.714989,45.477729],[-75.714943,45.477615],
    [-75.714909,45.477515],[-75.714886,45.477406],[-75.714802,45.476736],
    [-75.714789,45.47666],[-75.714672,45.475941],[-75.714545,45.475075],
    [-75.71452,45.475],[-75.714483,45.474927],[-75.714426,45.474857],
    [-75.714331,45.474776],[-75.714197,45.474676],[-75.714185,45.474646]
  ];
  // Grande Allée, Cook to the northern des Saisons junction. Gatineau
  // 4144 and 4089, Québec 2024 orthophotos and OSM way 89618646.
  const grandeAllee=[
    [-75.888707,45.451913],[-75.888915,45.45376],[-75.889392,45.457911],
    [-75.890208,45.464721],[-75.890186,45.464801],[-75.890153,45.464852],
    [-75.890084,45.464878],[-75.88997,45.464896],[-75.887254,45.46503]
  ];
  // Rue des Saisons, OSM 48725401, Gatineau 4088, 4026, 3686, 3514
  // and Québec 2024 orthophotos. Bylaw 300-2006, schedule XII lists
  // only the stretch between the two Grande Allée junctions for street play.
  const saisons=[
    [-75.888915,45.45376],[-75.886149,45.453908],[-75.886049,45.453938],
    [-75.885992,45.453981],[-75.885971,45.454056],[-75.886151,45.455598],
    [-75.886915,45.462192],[-75.887254,45.46503],[-75.887452,45.466832]
  ];
  const lafrance=[
    [-75.666729,45.491154],[-75.666738,45.491217],[-75.666741,45.491239],
    [-75.666826,45.491863],[-75.666924,45.492417],[-75.667048,45.492737],
    [-75.667087,45.492837],[-75.667114,45.492915],[-75.667219,45.493208],
    [-75.667244,45.493308],[-75.66726,45.493398],[-75.667345,45.494017],
    [-75.667452,45.494772],[-75.667465,45.494857],[-75.667557,45.49548],
    [-75.667566,45.495539],[-75.667677,45.496258],[-75.667761,45.49688],
    [-75.667773,45.496958],[-75.667798,45.49706],[-75.667811,45.497139],
    [-75.66782,45.497164]
  ];
  // Rue des Écureuils, OSM 71404878. The first junction occurs twice.
  // Gatineau 4077, 11681, public place 254 and bylaw 300-2006, schedule XII.
  const ecureuils=[
    [-75.883386,45.454139],[-75.880814,45.454301],[-75.878529,45.454421],
    [-75.878418,45.454459],[-75.878364,45.454514],[-75.878326,45.454576],
    [-75.878748,45.458282],[-75.878802,45.458754],[-75.878833,45.459028],
    [-75.878907,45.459087],[-75.879033,45.459106],[-75.8812,45.458991],
    [-75.881335,45.458884],[-75.880814,45.454301]
  ];
  const streetsReviewed=[
    {id:'ecureuils-from-perry',street:'Rue des Écureuils',points:ecureuils.slice(0,2),
     en:['Two ways around the loop','About 200 m from Chemin Perry, both the left turn and the road straight ahead are Rue des Écureuils. Watch for people playing in the street.'],
     fr:['Deux côtés de la boucle','À environ 200 m du chemin Perry, la rue des Écureuils continue à gauche et tout droit. Surveillez les gens qui jouent dans la rue.']},
    {id:'ecureuils-to-perry',street:'Rue des Écureuils',points:ecureuils.slice(0,2).reverse(),
     en:['Back to Chemin Perry','After the two sides of the loop meet, pass the driveways on your left. Check traffic from both directions before turning at the T on Chemin Perry.'],
     fr:['Retour au chemin Perry','Une fois les deux côtés de la boucle réunis, vous passez des entrées privées à gauche. Regardez des deux côtés avant de tourner au carrefour en T du chemin Perry.']},
    {id:'ecureuils-east-to-park',street:'Rue des Écureuils',points:ecureuils.slice(1,7),
     en:['East side toward the park','From the junction, head east and follow the bend to the left by the trees. Watch for vehicles backing out on both sides as you approach Parc de Lucerne-Nord.'],
     fr:['Côté est vers le parc','Depuis l’intersection, roulez vers l’est, puis suivez la courbe à gauche près des arbres. Surveillez les véhicules qui reculent des deux côtés à l’approche du parc de Lucerne-Nord.']},
    {id:'ecureuils-east-from-park',street:'Rue des Écureuils',points:ecureuils.slice(1,7).reverse(),
     en:['East side leaving the park','Pass the driveways and follow the bend to the right by the trees. The other side of the loop joins from the right before Chemin Perry.'],
     fr:['Côté est au départ du parc','Après les entrées privées, suivez la courbe à droite près des arbres. L’autre côté de la boucle vous rejoint par la droite avant le chemin Perry.']},
    {id:'ecureuils-parking-north',street:'Rue des Écureuils',points:ecureuils.slice(6,8),
     en:['Park entrances on the right','Two driveways about 50 m apart serve the parking area beside the courts. Watch for people walking out and vehicles turning across your line.'],
     fr:['Accès au parc à droite','Deux entrées distantes d’environ 50 m donnent sur le stationnement près des terrains de sport. Surveillez les piétons qui en sortent et les véhicules qui tournent devant vous.']},
    {id:'ecureuils-parking-south',street:'Rue des Écureuils',points:ecureuils.slice(6,8).reverse(),
     en:['Park entrances on the left','Look for vehicles turning across the road at both parking entrances beside the courts. The second entrance is about 50 m past the first.'],
     fr:['Accès au parc à gauche','Surveillez les véhicules qui traversent la chaussée aux deux entrées du stationnement près des terrains de sport. La deuxième se trouve environ 50 m après la première.']},
    {id:'ecureuils-north-westbound',street:'Rue des Écureuils',points:ecureuils.slice(7,13),
     en:['Two left bends past the park','Follow the road left beyond the parking area. Watch for driveways between the hedges before the next left bend.'],
     fr:['Deux courbes à gauche après le parc','Suivez la courbe à gauche après le stationnement. Surveillez les entrées privées entre les haies avant la prochaine courbe à gauche.']},
    {id:'ecureuils-north-eastbound',street:'Rue des Écureuils',points:ecureuils.slice(7,13).reverse(),
     en:['Two right bends toward the park','Watch for driveways between the hedges as you ride east. The second right bend leads to the parking area on your left.'],
     fr:['Deux courbes à droite vers le parc','En allant vers l’est, surveillez les entrées privées entre les haies. Après la deuxième courbe à droite, le stationnement se trouve à gauche.']},
    {id:'ecureuils-west-southbound',street:'Rue des Écureuils',points:ecureuils.slice(12,14),
     en:['West side toward the junction','The road crosses a stream between driveways. Watch for vehicles entering from either side before the T, where the right turn leads back to Chemin Perry.'],
     fr:['Côté ouest vers l’intersection','La rue franchit un ruisseau entre des entrées privées. Surveillez les véhicules qui arrivent des deux côtés avant le carrefour en T. À droite, la rue mène au chemin Perry.']},
    {id:'ecureuils-west-northbound',street:'Rue des Écureuils',points:ecureuils.slice(12,14).reverse(),
     en:['West side of the loop','From the junction the road runs north for about 500 m. Watch for driveway traffic on both sides near the stream crossing.'],
     fr:['Côté ouest de la boucle','À partir de l’intersection, la rue se dirige vers le nord sur environ 500 m. Surveillez les sorties privées des deux côtés près du ruisseau.']},
    {id:'lafrance-david-north',street:'Rue Lafrance',points:lafrance.slice(0,5),
     en:['Two junctions on the right','After the crosswalk at Boulevard Saint-René Ouest, Rue David-Gaulin meets Lafrance twice on your right. Watch for turns at both corners.'],
     fr:['Deux intersections à droite','Après le passage pour piétons au boulevard Saint-René Ouest, la rue David-Gaulin rejoint Lafrance deux fois à droite. Surveillez les virages aux deux coins.']},
    {id:'lafrance-david-south',street:'Rue Lafrance',points:lafrance.slice(0,5).reverse(),
     en:['Two junctions before Saint-René','Pass both ends of Rue David-Gaulin on your left. Watch for pedestrians crossing Lafrance just before the T at Boulevard Saint-René Ouest.'],
     fr:['Deux intersections avant Saint-René','Vous passez les deux extrémités de la rue David-Gaulin à gauche. Surveillez les piétons qui traversent Lafrance juste avant le carrefour en T au boulevard Saint-René Ouest.']},
    {id:'lafrance-magnus-north',street:'Rue Lafrance',points:lafrance.slice(4,10),
     en:['Guimond, then Magnus Ouest','Rue Guimond enters from the left on the bend. Look right for traffic from Rue Magnus Ouest about 55 m farther on.'],
     fr:['Guimond, puis Magnus Ouest','La rue Guimond débouche à gauche dans la courbe. Environ 55 m plus loin, surveillez les véhicules qui arrivent de la rue Magnus Ouest à droite.']},
    {id:'lafrance-magnus-south',street:'Rue Lafrance',points:lafrance.slice(4,10).reverse(),
     en:['Magnus Ouest, then Guimond','From Rue Magnus Ouest on your left, follow the bend. Watch for vehicles turning from Rue Guimond on your right about 55 m ahead.'],
     fr:['Magnus Ouest, puis Guimond','À partir de la rue Magnus Ouest à gauche, suivez la courbe. Surveillez les véhicules qui tournent depuis la rue Guimond à droite, environ 55 m plus loin.']},
    {id:'lafrance-joseph-north',street:'Rue Lafrance',points:lafrance.slice(13,16),
     en:['Crosswalk before Joseph-Demontigny','Watch for people crossing Lafrance from either side just before Rue Joseph-Demontigny joins on the left.'],
     fr:['Passage avant Joseph-Demontigny','Surveillez les piétons qui traversent Lafrance des deux côtés juste avant la rue Joseph-Demontigny à gauche.']},
    {id:'lafrance-joseph-south',street:'Rue Lafrance',points:lafrance.slice(13,16).reverse(),
     en:['Crosswalk after Joseph-Demontigny','The crosswalk spans Lafrance just past Rue Joseph-Demontigny on your right. Check both sides as you pass the corner.'],
     fr:['Passage après Joseph-Demontigny','Le passage pour piétons traverse Lafrance juste après la rue Joseph-Demontigny à droite. Regardez des deux côtés en passant le coin.']},
    {id:'lafrance-verendrye-north',street:'Rue Lafrance',points:lafrance.slice(16,22),
     en:['Signals before the shared path','Past Rue Turner, watch for turning traffic across both halves of Boulevard La Vérendrye Ouest. The shared path crosses Lafrance just beyond the second roadway.'],
     fr:['Feux avant la piste polyvalente','Après la rue Turner, surveillez les virages en traversant les deux chaussées du boulevard La Vérendrye Ouest. La piste polyvalente traverse Lafrance juste après la deuxième chaussée.']},
    {id:'lafrance-verendrye-south',street:'Rue Lafrance',points:lafrance.slice(16,22).reverse(),
     en:['Shared path before the signals','Look both ways along the shared path before entering the intersection. Watch for turning traffic across both halves of Boulevard La Vérendrye Ouest on the way to Rue Turner.'],
     fr:['Piste polyvalente avant les feux','Regardez des deux côtés de la piste polyvalente avant d’entrer dans le carrefour. Surveillez les virages sur les deux chaussées du boulevard La Vérendrye Ouest en allant vers la rue Turner.']},
    {id:'saisons-bend-north',street:'Rue des Saisons',points:saisons.slice(0,6),
     en:['Left bend before Rue des Chevreuils','About 220 m from Grande Allée, follow the street left. Watch for driveways on the outside of the bend and traffic from Rue des Chevreuils on the right.'],
     fr:['Courbe à gauche avant la rue des Chevreuils','À environ 220 m de Grande Allée, la rue tourne à gauche. Surveillez les entrées à l’extérieur de la courbe et les véhicules qui arrivent de la rue des Chevreuils à droite.']},
    {id:'saisons-bend-west',street:'Rue des Saisons',points:saisons.slice(0,6).reverse(),
     en:['Right bend toward Grande Allée','About 170 m past Rue des Chevreuils, the street bends right with driveways on the outside of the curve. Check both ways at the T with Grande Allée.'],
     fr:['Courbe à droite vers Grande Allée','Environ 170 m après la rue des Chevreuils, la rue tourne à droite. Des entrées donnent sur l’extérieur de la courbe. Regardez des deux côtés au carrefour en T avec Grande Allée.']},
    {id:'saisons-ravin-north',street:'Rue des Saisons',points:saisons.slice(5,7),
     en:['From Rue des Chevreuils to Rue du Ravin','Gatineau lists this stretch for street play. Watch for people in the road and vehicles leaving driveways on both sides. Rue du Ravin joins from the right.'],
     fr:['De la rue des Chevreuils à la rue du Ravin','La Ville inclut ce tronçon dans son programme de jeu libre dans la rue. Surveillez les gens sur la chaussée et les véhicules qui sortent des entrées des deux côtés. La rue du Ravin arrive à droite.']},
    {id:'saisons-ravin-south',street:'Rue des Saisons',points:saisons.slice(5,7).reverse(),
     en:['From Rue du Ravin to Rue des Chevreuils','Both side streets are on your left. Gatineau lists this stretch for street play. Watch for people in the road and vehicles turning across your path.'],
     fr:['De la rue du Ravin à la rue des Chevreuils','Les deux rues sont à votre gauche. La Ville inclut ce tronçon dans son programme de jeu libre dans la rue. Surveillez les véhicules qui tournent et les gens qui jouent sur la chaussée.']},
    {id:'saisons-grande-north',street:'Rue des Saisons',points:saisons.slice(6,8),
     en:['Approaching Grande Allée from Rue du Ravin','Grande Allée joins from the left through the trees. Watch for traffic turning across your path. Rue des Saisons continues straight to Chemin Baillie.'],
     fr:['Vers Grande Allée depuis la rue du Ravin','Grande Allée débouche à gauche entre les arbres. Surveillez les véhicules qui coupent votre trajectoire en tournant. La rue des Saisons continue tout droit jusqu’au chemin Baillie.']},
    {id:'saisons-grande-south',street:'Rue des Saisons',points:saisons.slice(6,8).reverse(),
     en:['From Grande Allée to Rue du Ravin','Heading south, Grande Allée is on the right. Rue du Ravin is on the left about 320 m farther on. Watch for vehicles turning in and out of driveways between the trees.'],
     fr:['De Grande Allée à la rue du Ravin','Vers le sud, Grande Allée est à droite. La rue du Ravin est à gauche environ 320 m plus loin. Entre les deux carrefours, surveillez les véhicules qui sortent des entrées bordées d’arbres.']},
    {id:'saisons-baillie-north',street:'Rue des Saisons',points:saisons.slice(7),
     en:['T junction at Chemin Baillie','Rue des Saisons ends about 200 m past Grande Allée. Gatineau lists 40 km/h on Rue des Saisons and 70 km/h on Chemin Baillie. Check for traffic from both directions before turning.'],
     fr:['Carrefour en T au chemin Baillie','La rue des Saisons se termine environ 200 m après Grande Allée. La Ville indique 40 km/h sur la rue des Saisons et 70 km/h sur le chemin Baillie. Regardez des deux côtés avant de tourner.']},
    {id:'saisons-baillie-south',street:'Rue des Saisons',points:saisons.slice(7).reverse(),
     en:['South from Chemin Baillie','Grande Allée meets Rue des Saisons twice. The first junction is on the right about 200 m from Baillie. Watch for traffic emerging from the trees.'],
     fr:['Vers le sud depuis le chemin Baillie','Grande Allée rejoint la rue des Saisons à deux endroits. Le premier carrefour est à droite, à environ 200 m du chemin Baillie. Surveillez les véhicules qui débouchent entre les arbres.']},
    {id:'grande-allee-cook-north',street:'Grande Allée',points:grandeAllee.slice(0,2),
     en:['From Chemin Cook','Gatineau lists 40 km/h on Grande Allée. About 200 m from Cook, Rue des Saisons branches off to the right and meets Grande Allée again farther north.'],
     fr:['Depuis le chemin Cook','La Ville indique 40 km/h sur Grande Allée. À environ 200 m du chemin Cook, la rue des Saisons part à droite et rejoint Grande Allée plus au nord.']},
    {id:'grande-allee-cook-south',street:'Grande Allée',points:grandeAllee.slice(0,2).reverse(),
     en:['Approaching Chemin Cook','From the southern junction with Rue des Saisons, Grande Allée ends about 200 m ahead at Chemin Cook. Watch for traffic from both sides and a driveway opposite.'],
     fr:['Vers le chemin Cook','Depuis le carrefour sud avec la rue des Saisons, Grande Allée se termine environ 200 m plus loin au chemin Cook. Surveillez la circulation des deux côtés et l’entrée en face.']},
    {id:'grande-allee-straight-north',street:'Grande Allée',points:grandeAllee.slice(1,4),
     en:['North of the first junction','Grande Allée runs straight for about 1.2 km before the bend. Watch for vehicles pulling out of driveways between the trees on both sides.'],
     fr:['Au nord du premier carrefour','Grande Allée continue tout droit sur environ 1,2 km avant la courbe. Surveillez les véhicules qui sortent des entrées entre les arbres des deux côtés.']},
    {id:'grande-allee-straight-south',street:'Grande Allée',points:grandeAllee.slice(1,4).reverse(),
     en:['South toward Rue des Saisons','Driveways open onto both sides of this long straight stretch. Watch for vehicles turning across your path from Rue des Saisons on the left.'],
     fr:['Vers le sud et la rue des Saisons','Des entrées débouchent des deux côtés de cette longue ligne droite. Surveillez les véhicules qui croisent votre trajectoire depuis la rue des Saisons à gauche.']},
    {id:'grande-allee-bend-east',street:'Grande Allée',points:grandeAllee.slice(3),
     en:['Right bend before Rue des Saisons','A driveway opens onto the outside of the bend. Grande Allée turns right through the trees and ends at a T with Rue des Saisons.'],
     fr:['Courbe à droite avant la rue des Saisons','Une entrée débouche à l’extérieur de la courbe. Grande Allée tourne à droite entre les arbres et se termine en T à la rue des Saisons.']},
    {id:'grande-allee-bend-west',street:'Grande Allée',points:grandeAllee.slice(3).reverse(),
     en:['From the northern junction','Heading west from Rue des Saisons, follow Grande Allée around the left bend. Watch for vehicles entering from the driveway on the outside of the curve.'],
     fr:['Depuis le carrefour nord','En allant vers l’ouest depuis la rue des Saisons, suivez Grande Allée dans la courbe à gauche. Surveillez les véhicules qui sortent de l’entrée à l’extérieur de la courbe.']},
    {id:'auvergne-rouen-to-gascogne',street:"Rue d'Auvergne",points:auvergne.slice(0,13),
     en:['From Rue Saint-Louis','Gatineau lists 40 km/h on d’Auvergne. Parking lots open onto both sides of the bend before Rue de Rouen.'],
     fr:['Depuis la rue Saint-Louis','La Ville indique 40 km/h sur la rue d’Auvergne. Avant la rue de Rouen, des stationnements débouchent des deux côtés de la courbe.']},
    {id:'auvergne-rouen-to-saint-louis',street:"Rue d'Auvergne",points:auvergne.slice(0,13).reverse(),
     en:['Approaching Rue Saint-Louis','Past Rue de Rouen, watch for cars leaving parking lots on both sides. The road bends left toward the stop at Saint-Louis.'],
     fr:['Vers la rue Saint-Louis','Après la rue de Rouen, surveillez les sorties de stationnement des deux côtés. La rue tourne à gauche vers l’arrêt à Saint-Louis.']},
    {id:'auvergne-provence-to-gascogne',street:"Rue d'Auvergne",points:auvergne.slice(12,24),
     en:['Parking lot before Provence','Two entrances on the right serve the same parking lot. Watch for people crossing just before Rue de Provence.'],
     fr:['Stationnement avant la rue de Provence','Deux entrées à droite donnent accès au même stationnement. Surveillez les piétons qui traversent juste avant la rue de Provence.']},
    {id:'auvergne-provence-to-saint-louis',street:"Rue d'Auvergne",points:auvergne.slice(12,24).reverse(),
     en:['From Provence to Grenoble','A pedestrian crossing comes just after Rue de Provence. Watch for vehicles turning across your lane into the parking lot on the left.'],
     fr:['De la rue de Provence à la rue de Grenoble','Un passage pour piétons suit la rue de Provence. Surveillez les véhicules qui coupent votre voie pour entrer dans le stationnement à gauche.']},
    {id:'auvergne-flandres-to-gascogne',street:"Rue d'Auvergne",points:auvergne.slice(23,28),
     en:['From Provence to des Flandres','Rue de Boulogne joins from the left. Lyon and des Flandres join from the right. Watch for turning traffic at the all-way stop at des Flandres.'],
     fr:['De la rue de Provence à la rue des Flandres','La rue de Boulogne débouche à gauche. Les rues de Lyon et des Flandres débouchent à droite. Surveillez les virages à l’arrêt toutes directions de la rue des Flandres.']},
    {id:'auvergne-flandres-to-saint-louis',street:"Rue d'Auvergne",points:auvergne.slice(23,28).reverse(),
     en:['From des Flandres to Provence','Watch for vehicles turning across your lane from Rue de Lyon on the left. Boulogne then joins on the right and Provence on the left.'],
     fr:['De la rue des Flandres à la rue de Provence','Surveillez les véhicules qui traversent votre voie depuis la rue de Lyon à gauche. La rue de Boulogne débouche ensuite à droite, puis la rue de Provence à gauche.']},
    {id:'auvergne-touraine-to-gascogne',street:"Rue d'Auvergne",points:auvergne.slice(27,37),
     en:['Approaching Touraine','Rue de Reims joins on the right, then Rue de Marseille on the left. Look for the pedestrian crossing on the bend just before the all-way stop at Touraine.'],
     fr:['Vers la rue de Touraine','La rue de Reims débouche à droite, puis la rue de Marseille à gauche. Repérez le passage pour piétons dans la courbe juste avant l’arrêt toutes directions à Touraine.']},
    {id:'auvergne-touraine-to-saint-louis',street:"Rue d'Auvergne",points:auvergne.slice(27,37).reverse(),
     en:['From Touraine to des Flandres','The pedestrian crossing is just beyond the junction with Touraine. Watch for turns from Marseille on the right and Reims on the left.'],
     fr:['De la rue de Touraine à la rue des Flandres','Le passage pour piétons se trouve juste après la rue de Touraine. Surveillez les virages depuis la rue de Marseille à droite et la rue de Reims à gauche.']},
    {id:'auvergne-saint-eloi-to-gascogne',street:"Rue d'Auvergne",points:auvergne.slice(36,47),
     en:['Past Rue de Saint-Éloi','The sidewalk runs on your right past driveways. Watch for traffic from Saint-Éloi on the left and the second junction with Reims on the right.'],
     fr:['À la hauteur de la rue de Saint-Éloi','Le trottoir longe les entrées à droite. Surveillez la circulation qui vient de la rue de Saint-Éloi à gauche et de la seconde intersection avec la rue de Reims à droite.']},
    {id:'auvergne-saint-eloi-to-saint-louis',street:"Rue d'Auvergne",points:auvergne.slice(36,47).reverse(),
     en:['Toward the stop at Touraine','The sidewalk is on the left. Watch for vehicles joining from Rue de Saint-Éloi on the right as you approach the all-way stop at Touraine.'],
     fr:['Vers l’arrêt à Touraine','Le trottoir est à gauche. Surveillez les véhicules qui arrivent de la rue de Saint-Éloi à droite à l’approche de l’arrêt toutes directions à Touraine.']},
    {id:'auvergne-bourgogne-to-gascogne',street:"Rue d'Auvergne",points:auvergne.slice(46,52),
     en:['Crossing before Rue de Bourgogne','Rue de Monaco joins on the right. A striped pedestrian crossing spans d’Auvergne just before Rue de Bourgogne on the left.'],
     fr:['Passage avant la rue de Bourgogne','La rue de Monaco débouche à droite. Un passage pour piétons est marqué au sol juste avant la rue de Bourgogne à gauche.']},
    {id:'auvergne-bourgogne-to-saint-louis',street:"Rue d'Auvergne",points:auvergne.slice(46,52).reverse(),
     en:['Crossing after Rue de Bourgogne','Watch for pedestrians crossing just past Bourgogne. Monaco and Reims both join from the left.'],
     fr:['Passage après la rue de Bourgogne','Surveillez les piétons qui traversent juste après la rue de Bourgogne. Les rues de Monaco et de Reims débouchent toutes deux à gauche.']},
    {id:'auvergne-foix-to-gascogne',street:"Rue d'Auvergne",points:auvergne.slice(51,73),
     en:['Around the bend at Rue de Foix','Rue de Foix joins on the left. Watch for cars along the curb as the street curves right toward the all-way stop at Savoie.'],
     fr:['Courbe à la rue de Foix','La rue de Foix débouche à gauche. Surveillez les voitures le long de la bordure dans la courbe à droite vers l’arrêt toutes directions à Savoie.']},
    {id:'auvergne-foix-to-saint-louis',street:"Rue d'Auvergne",points:auvergne.slice(51,73).reverse(),
     en:['From Savoie toward Bourgogne','The sidewalk stays on the left around the bend. On the right, leave room for car doors and watch for traffic from Rue de Foix.'],
     fr:['De la rue de Savoie vers la rue de Bourgogne','Le trottoir reste à gauche dans la courbe. À droite, laissez de la place pour les portières et surveillez les véhicules qui arrivent de la rue de Foix.']},
    {id:'auvergne-lourdes-to-gascogne',street:"Rue d'Auvergne",points:auvergne.slice(72,81),
     en:['From Savoie to Gascogne','Rue de Lourdes joins from the right across the sidewalk. Beyond it, d’Auvergne bends left before meeting Rue de Gascogne.'],
     fr:['De la rue de Savoie à la rue de Gascogne','La rue de Lourdes coupe le trottoir à droite. Plus loin, la rue d’Auvergne tourne à gauche avant de rejoindre la rue de Gascogne.']},
    {id:'auvergne-lourdes-to-saint-louis',street:"Rue d'Auvergne",points:auvergne.slice(72,81).reverse(),
     en:['From Gascogne to Savoie','Watch for cars pulling out of driveways on the right. Lourdes and Savoie join from the left, with an all-way stop at Savoie.'],
     fr:['De la rue de Gascogne à la rue de Savoie','Surveillez les voitures qui sortent des entrées à droite. Les rues de Lourdes et de Savoie débouchent à gauche. Il y a un arrêt toutes directions à Savoie.']},
    {id:'montreal-ouest-mongeon-east',street:'Chemin de Montréal Ouest',points:montrealOuestMongeon,
     en:['Leaving Boulevard Maloney Est','The paved shoulder continues along Route 148 past the first Chemin Mongeon junction. Watch for vehicles turning across the shoulder at driveways on your right.'],
     fr:['Après le boulevard Maloney Est','L’accotement asphalté longe la route 148 après la première intersection avec le chemin Mongeon. À droite, surveillez les véhicules qui traversent l’accotement pour entrer dans les cours.']},
    {id:'montreal-ouest-mongeon-west',street:'Chemin de Montréal Ouest',points:montrealOuestMongeon.slice().reverse(),
     en:['Toward Boulevard Maloney Est','The paved shoulder passes several entrances on your right before Chemin Mongeon joins Route 148 at an angle.'],
     fr:['Vers le boulevard Maloney Est','Plusieurs entrées donnent sur l’accotement asphalté à droite avant que le chemin Mongeon rejoigne la route 148 en biais.']},
    {id:'montreal-ouest-bridge-east',street:'Chemin de Montréal Ouest',points:montrealOuestBridge,
     en:['Petite rivière Blanche bridge','Gatineau lists 80 km/h here. The paved shoulder follows the road over the river. Check the space beside the bridge railing.'],
     fr:['Pont sur la Petite rivière Blanche','La Ville indique 80 km/h ici. L’accotement asphalté se poursuit sur le pont. Vérifiez l’espace libre près du garde-corps.']},
    {id:'montreal-ouest-bridge-west',street:'Chemin de Montréal Ouest',points:montrealOuestBridge.slice().reverse(),
     en:['West across the Petite rivière Blanche','The paved shoulder crosses the bridge beside traffic. Check the space by the railing and watch for driveways on the right beyond the river.'],
     fr:['Vers l’ouest sur la Petite rivière Blanche','Sur le pont, l’accotement asphalté longe la voie de circulation. Vérifiez l’espace près du garde-corps et surveillez les entrées à droite après le pont.']},
    {id:'montreal-ouest-river-east',street:'Chemin de Montréal Ouest',points:montrealOuestRiver,
     en:['Beyond the bridge','A service road meets the shoulder on the right. Farther on, Chemin Mongeon rejoins Route 148 on your left.'],
     fr:['Après le pont','Un chemin de service traverse l’accotement à droite. Plus loin, le chemin Mongeon rejoint la route 148 à gauche.']},
    {id:'montreal-ouest-river-west',street:'Chemin de Montréal Ouest',points:montrealOuestRiver.slice().reverse(),
     en:['From Chemin Mongeon to the bridge','Look right for vehicles joining at an angle from Mongeon. A parking lot opens onto the same side just before the bridge.'],
     fr:['Du chemin Mongeon au pont','À droite, surveillez les véhicules qui arrivent en biais du chemin Mongeon. Un stationnement débouche du même côté juste avant le pont.']},
    {id:'montreal-ouest-homes-east',street:'Chemin de Montréal Ouest',points:montrealOuestHomes,
     en:['East past Chemin Mongeon','The paved shoulder runs beside the fields. Watch for vehicles pulling out from the driveways across the road.'],
     fr:['À l’est du chemin Mongeon','L’accotement asphalté longe les champs. Surveillez les véhicules qui traversent votre voie en sortant des entrées de l’autre côté de la route.']},
    {id:'montreal-ouest-homes-west',street:'Chemin de Montréal Ouest',points:montrealOuestHomes.slice().reverse(),
     en:['Driveways before Chemin Mongeon','A series of driveways crosses the paved shoulder on your right. Watch for vehicles backing out as you approach Mongeon.'],
     fr:['Entrées avant le chemin Mongeon','Plusieurs entrées traversent l’accotement asphalté à droite. Surveillez les véhicules qui reculent à l’approche du chemin Mongeon.']},
    {id:'montreal-ouest-fields-east',street:'Chemin de Montréal Ouest',points:montrealOuestFields,
     en:['Field entrances','A farm track meets the shoulder on your right. Watch for vehicles turning toward the field before the median.'],
     fr:['Accès aux champs','Un chemin de terre rejoint l’accotement à droite. Surveillez les véhicules qui tournent vers le champ avant le terre-plein.']},
    {id:'montreal-ouest-fields-west',street:'Chemin de Montréal Ouest',points:montrealOuestFields.slice().reverse(),
     en:['West past the fields','Entrances to homes and yards cross the shoulder on the right. A farm track joins from across the road.'],
     fr:['Vers l’ouest le long des champs','Des entrées de maisons et de cours traversent l’accotement à droite. Un chemin de terre rejoint la route de l’autre côté.']},
    {id:'montreal-ouest-median-east',street:'Chemin de Montréal Ouest',points:montrealOuestMedianEast,
     en:['Median before Rue de Kamouraska','The shoulder follows the south side of the road around the median. Gatineau lists 70 km/h at the median.'],
     fr:['Terre-plein avant la rue de Kamouraska','L’accotement longe le côté sud de la route à la hauteur du terre-plein. La Ville y indique 70 km/h.']},
    {id:'montreal-ouest-median-west',street:'Chemin de Montréal Ouest',points:montrealOuestMedianWest,
     en:['Median west of Rue de Kamouraska','The shoulder runs along the north side. Watch for vehicles crossing it at the entrances beside the median. Gatineau lists 70 km/h here.'],
     fr:['Terre-plein à l’ouest de la rue de Kamouraska','L’accotement longe le côté nord. Surveillez les véhicules qui le traversent aux entrées près du terre-plein. La Ville y indique 70 km/h.']},
    {id:'montreal-ouest-kamouraska-east',street:'Chemin de Montréal Ouest',points:montrealOuestKamouraska,
     en:['Approaching Rue de Kamouraska','After the median, driveways cross the shoulder on your right. Rue de Kamouraska joins on the left.'],
     fr:['Vers la rue de Kamouraska','Après le terre-plein, des entrées traversent l’accotement à droite. La rue de Kamouraska débouche à gauche.']},
    {id:'montreal-ouest-kamouraska-west',street:'Chemin de Montréal Ouest',points:montrealOuestKamouraska.slice().reverse(),
     en:['From Rue de Kamouraska','Watch for vehicles turning out of Kamouraska on your right. Several driveways cross the shoulder before the median.'],
     fr:['Depuis la rue de Kamouraska','Surveillez à droite les véhicules qui sortent de la rue de Kamouraska. Plusieurs entrées traversent l’accotement avant le terre-plein.']},
    {id:'bourdon-east-to-north',street:'Rue de Bourdon',points:bourdonEast,
     en:['From Rue de Beauchastel','Bourdon bends right past several driveways. On the straight stretch, watch for vehicles backing out on either side.'],
     fr:['Depuis la rue de Beauchastel','La rue de Bourdon tourne à droite devant plusieurs entrées privées. Dans la ligne droite, surveillez les véhicules qui reculent de chaque côté.']},
    {id:'bourdon-east-from-north',street:'Rue de Bourdon',points:bourdonEast.slice().reverse(),
     en:['Back to Rue de Beauchastel','Past the driveways, follow the left bend to the T-junction. Check both directions for traffic on Beauchastel.'],
     fr:['Retour à la rue de Beauchastel','Après les entrées privées, suivez la courbe à gauche jusqu’à l’intersection en T. Regardez des deux côtés avant de vous engager sur la rue de Beauchastel.']},
    {id:'bourdon-southeast-to-north',street:'Rue de Bourdon',points:bourdonSoutheast,
     en:['Around the southeast bend','The paved road curves right. At the next junction, watch for vehicles turning out of Rue de Beauchastel on your right.'],
     fr:['Virage au sud-est','La chaussée asphaltée tourne à droite. À la prochaine intersection, surveillez les véhicules qui débouchent de la rue de Beauchastel à droite.']},
    {id:'bourdon-southeast-from-north',street:'Rue de Bourdon',points:bourdonSoutheast.slice().reverse(),
     en:['Leaving the south junction','Bourdon bends left beyond the driveways. The paved road continues north along the houses.'],
     fr:['Après l’intersection sud','La rue de Bourdon tourne à gauche après les entrées privées. La chaussée asphaltée se poursuit vers le nord le long des maisons.']},
    {id:'bourdon-south-to-north',street:'Rue de Bourdon',points:bourdonSouth,
     en:['Approaching Rue de Tourelle','Follow the right bend past the driveways. Look left for traffic coming off the divided street ahead.'],
     fr:['Vers la rue de Tourelle','Suivez la courbe à droite après les entrées privées. Surveillez à gauche les véhicules qui arrivent de la rue à terre-plein.']},
    {id:'bourdon-south-from-north',street:'Rue de Bourdon',points:bourdonSouth.slice().reverse(),
     en:['From Tourelle toward Beauchastel','After the left bend, several driveways open onto Bourdon. Rue de Beauchastel joins from the left.'],
     fr:['De Tourelle vers Beauchastel','Après la courbe à gauche, plusieurs entrées privées donnent sur la rue de Bourdon. La rue de Beauchastel arrive à gauche.']},
    {id:'bourdon-median-to-north',street:'Rue de Bourdon',points:bourdonMedian,
     en:['Two openings at Rue de Tourelle','On your left, a median separates the two openings of Rue de Tourelle. Watch for turning vehicles at both.'],
     fr:['Deux ouvertures à la rue de Tourelle','À gauche, un terre-plein sépare les deux chaussées de la rue de Tourelle. Surveillez les véhicules qui tournent de part et d’autre du terre-plein.']},
    {id:'bourdon-median-from-north',street:'Rue de Bourdon',points:bourdonMedian.slice().reverse(),
     en:['Passing the median at Rue de Tourelle','On your right, watch for turning vehicles at Rue de Tourelle. Check again just past the median.'],
     fr:['Le terre-plein de la rue de Tourelle','À droite, surveillez les véhicules qui tournent à la rue de Tourelle. Regardez de nouveau juste après le terre-plein.']},
    {id:'bourdon-west-to-north',street:'Rue de Bourdon',points:bourdonWest,
     en:['North from Rue de Tourelle','Driveways line both sides of the long bend. Watch for people playing in the street and for pedestrians on the left near the woods.'],
     fr:['Au nord de la rue de Tourelle','Des entrées privées bordent les deux côtés de la longue courbe. Surveillez les gens qui jouent dans la rue et les piétons à gauche près du boisé.']},
    {id:'bourdon-west-from-north',street:'Rue de Bourdon',points:bourdonWest.slice().reverse(),
     en:['South toward Rue de Tourelle','Watch for vehicles backing out on both sides and for people playing in the street. The divided junction is ahead on your right.'],
     fr:['Vers le sud et la rue de Tourelle','Surveillez les véhicules qui reculent des deux côtés et les gens qui jouent dans la rue. L’intersection avec le terre-plein se trouve à droite.']},
    {id:'bourdon-path-to-north',street:'Rue de Bourdon',points:bourdonPath,
     en:['Footpath at the wooded bend','A footpath meets Bourdon on the left as the road curves right. Watch for people coming out of the woods.'],
     fr:['Sentier au bord du boisé','Un sentier piétonnier rejoint la rue de Bourdon à gauche dans la courbe à droite. Surveillez les piétons qui sortent du boisé.']},
    {id:'bourdon-path-from-north',street:'Rue de Bourdon',points:bourdonPath.slice().reverse(),
     en:['Footpath beyond Beauchastel','As the road bends left, watch for people coming from the footpath on the right.'],
     fr:['Sentier après la rue de Beauchastel','Dans la courbe à gauche, surveillez les piétons qui arrivent du sentier à droite.']},
    {id:'bourdon-north-to-north',street:'Rue de Bourdon',points:bourdonNorth,
     en:['East of Rue de Beauchastel','The paved street ends near the woods just beyond the junction. Watch for vehicles turning around.'],
     fr:['À l’est de la rue de Beauchastel','La chaussée asphaltée se termine près du boisé peu après l’intersection. Surveillez les véhicules qui font demi-tour.']},
    {id:'bourdon-north-from-north',street:'Rue de Bourdon',points:bourdonNorth.slice().reverse(),
     en:['From the wooded end','Rue de Beauchastel joins from the left just beyond the last driveways. Check for turning traffic.'],
     fr:['Depuis le bout de la rue','La rue de Beauchastel arrive à gauche juste après les dernières entrées privées. Surveillez les véhicules qui tournent.']},
    {id:'chauret-maloney-to-mineault',street:'Montée Chauret',points:chauretMaloney,
     en:['Leaving Boulevard Maloney Est','The paved shoulders follow Route 148. On Chauret, expect a change to an unpaved surface near the junction.'],
     fr:['Au départ du boulevard Maloney Est','Les accotements asphaltés longent la route 148. Sur la montée Chauret, prévoyez une chaussée non asphaltée peu après le virage.']},
    {id:'chauret-maloney-to-maloney',street:'Montée Chauret',points:chauretMaloney.slice().reverse(),
     en:['Approaching Boulevard Maloney Est','Chauret ends at a T-junction with Route 148. Check both directions for traffic and watch for cyclists on the paved shoulders.'],
     fr:['À l’approche du boulevard Maloney Est','La montée Chauret se termine en T à la route 148. Regardez des deux côtés et surveillez les cyclistes sur les accotements asphaltés.']},
    {id:'chauret-entrances-to-mineault',street:'Montée Chauret',points:chauretEntrances,
     en:['Driveways on the straight stretch','Several driveways open onto the unpaved road on your left. Look for a wide entrance on the right opposite one of them.'],
     fr:['Entrées en ligne droite','Plusieurs entrées privées débouchent sur la chaussée non asphaltée à gauche. Une large entrée à droite fait face à l’une d’elles.']},
    {id:'chauret-entrances-to-maloney',street:'Montée Chauret',points:chauretEntrances.slice().reverse(),
     en:['Driveways toward Maloney','Watch for vehicles entering from both sides. Most driveways along this unpaved stretch are on your right.'],
     fr:['Entrées en direction de Maloney','Surveillez les véhicules qui débouchent des deux côtés. La plupart des entrées sur ce tronçon non asphalté sont à droite.']},
    {id:'chauret-rail-to-mineault',street:'Montée Chauret',points:chauretRail,
     en:['Rail crossing before the bend','The rails cross Chauret at an angle before the road curves right. Watch for the gaps beside the rails.'],
     fr:['Passage à niveau avant la courbe','La voie ferrée traverse la montée Chauret en biais avant la courbe à droite. Attention aux rainures le long des rails.']},
    {id:'chauret-rail-to-maloney',street:'Montée Chauret',points:chauretRail.slice().reverse(),
     en:['Rail crossing after the bend','After the left bend, the rails cross Chauret at an angle. Watch for the gaps beside the rails.'],
     fr:['Passage à niveau après la courbe','Après la courbe à gauche, la voie ferrée traverse la montée Chauret en biais. Attention aux rainures le long des rails.']},
    {id:'chauret-river-to-mineault',street:'Montée Chauret',points:chauretRiver,
     en:['Petite rivière Blanche','After the right bend, look for a driveway on the right just before the river. Guardrails line both sides of the crossing.'],
     fr:['Petite rivière Blanche','Après la courbe à droite, une entrée privée se trouve à droite juste avant la rivière. Des glissières bordent la chaussée des deux côtés à la traversée.']},
    {id:'chauret-river-to-maloney',street:'Montée Chauret',points:chauretRiver.slice().reverse(),
     en:['Petite rivière Blanche','Guardrails line both sides at the river. Watch for a driveway on the left just beyond the crossing, before the left bend.'],
     fr:['Petite rivière Blanche','Des glissières bordent la chaussée des deux côtés à la rivière. Surveillez l’entrée à gauche juste après la traversée, avant la courbe à gauche.']},
    {id:'chauret-mineault-to-mineault',street:'Montée Chauret',points:chauretMineault,
     en:['Approaching Montée Mineault','The pavement begins just before the T-junction at Mineault. If you turn right, you reach another rail crossing almost immediately.'],
     fr:['À l’approche de la montée Mineault','L’asphalte commence peu avant l’intersection en T avec la montée Mineault. Si vous tournez à droite, vous arrivez presque aussitôt à un autre passage à niveau.']},
    {id:'chauret-mineault-to-maloney',street:'Montée Chauret',points:chauretMineault.slice().reverse(),
     en:['Leaving Montée Mineault','Only the first short stretch of Chauret is paved. The railway runs alongside the road on your left.'],
     fr:['Au départ de la montée Mineault','Seule la première courte section de la montée Chauret est asphaltée ici. La voie ferrée longe la route à gauche.']},
    {id:'boisvert-perry-to-cook',street:'Rue Boisvert',points:boisvertPerry,
     en:['From Chemin Perry','Boisvert bends right just beyond the driveways. Watch for people playing in the street as you round the bend.'],
     fr:['Depuis le chemin Perry','La rue Boisvert tourne à droite après les entrées privées. Dans la courbe, surveillez les gens qui jouent dans la rue.']},
    {id:'boisvert-perry-to-perry',street:'Rue Boisvert',points:boisvertPerry.slice().reverse(),
     en:['Approaching Chemin Perry','Follow the bend to the left. Driveways open onto both sides before the T at Perry. Check both directions before turning.'],
     fr:['À l’approche du chemin Perry','Suivez la courbe à gauche. Des entrées privées bordent les deux côtés de la rue avant le carrefour en T. Regardez des deux côtés avant de tourner.']},
    {id:'boisvert-south-to-cook',street:'Rue Boisvert',points:boisvertSouth,
     en:['Around the south end','Boisvert curves left twice. Between the bends, driveways face each other across the road. Watch for vehicles backing out.'],
     fr:['Au sud de la boucle','La rue Boisvert tourne deux fois à gauche. Entre les courbes, des entrées privées se font face. Surveillez les véhicules qui reculent.']},
    {id:'boisvert-south-to-perry',street:'Rue Boisvert',points:boisvertSouth.slice().reverse(),
     en:['Around the south end','After the right turn, watch for cars backing out on both sides. The road bends right again among the trees.'],
     fr:['Au sud de la boucle','Après le virage à droite, surveillez les véhicules qui reculent de chaque côté. La rue tourne encore à droite entre les arbres.']},
    {id:'boisvert-cook-to-cook',street:'Rue Boisvert',points:boisvertCook,
     en:['Approaching Chemin Cook','Boisvert ends at a T. There are bus stops on both sides of Cook just to your right. Check for turning vehicles and people crossing.'],
     fr:['À l’approche du chemin Cook','La rue Boisvert se termine en T. Juste à droite, il y a un arrêt d’autobus de chaque côté du chemin Cook. Surveillez les véhicules qui tournent et les gens qui traversent.']},
    {id:'boisvert-cook-to-perry',street:'Rue Boisvert',points:boisvertCook.slice().reverse(),
     en:['From Chemin Cook','Driveways line both sides of the long straight stretch. Watch for people playing in the street before the right bend.'],
     fr:['Depuis le chemin Cook','Des entrées privées bordent la longue ligne droite des deux côtés. Surveillez les gens qui jouent dans la rue avant la courbe à droite.']},
    {id:'jolicoeur-isabelle-west',street:'Rue Jolicoeur',points:jolicoeurIsabelle,
     en:['From Rue Isabelle','The painted lanes follow Isabelle south of the junction. Watch for buses pulling away from the curb beyond the crosswalk on Jolicoeur.'],
     fr:['Depuis la rue Isabelle','Les bandes cyclables longent la rue Isabelle au sud du carrefour. Sur la rue Jolicoeur, après le passage pour piétons, surveillez les autobus qui quittent leur arrêt.']},
    {id:'jolicoeur-isabelle-east',street:'Rue Jolicoeur',points:jolicoeurIsabelle.slice().reverse(),
     en:['Approaching Rue Isabelle','The stop on Jolicoeur comes just before the zebra crossing. The bike lanes follow Isabelle south of the junction.'],
     fr:['À l’approche de la rue Isabelle','L’arrêt sur Jolicoeur précède le passage pour piétons. Les bandes cyclables longent la rue Isabelle au sud du carrefour.']},
    {id:'jolicoeur-chouinard-west',street:'Rue Jolicoeur',points:jolicoeurChouinard,
     en:['Crossing Rue Chouinard','There are zebra crossings on both sides of the all-way stop. Beyond the second crossing, leave space for car doors on the right.'],
     fr:['Traversée de la rue Chouinard','Deux passages pour piétons encadrent cet arrêt toutes directions. Après le deuxième, laissez assez d’espace à droite pour l’ouverture des portières.']},
    {id:'jolicoeur-chouinard-east',street:'Rue Jolicoeur',points:jolicoeurChouinard.slice().reverse(),
     en:['Crossing Rue Chouinard','Watch for pedestrians at the two zebra crossings, one before the all-way stop and one on the far side.'],
     fr:['Traversée de la rue Chouinard','Surveillez les piétons aux deux passages, de part et d’autre de l’arrêt toutes directions.']},
    {id:'jolicoeur-philias-west',street:'Rue Jolicoeur',points:jolicoeurPhilias,
     en:['At Rue Philias-Fortin','Watch for buses turning right onto Philias-Fortin. A crosswalk spans Jolicoeur just beyond the turn.'],
     fr:['À la rue Philias-Fortin','Surveillez les autobus qui tournent à droite sur Philias-Fortin. Un passage pour piétons traverse Jolicoeur juste après le virage.']},
    {id:'jolicoeur-philias-east',street:'Rue Jolicoeur',points:jolicoeurPhilias.slice().reverse(),
     en:['At Rue Philias-Fortin','As you come out of the bend, the crosswalk is on the near side of the junction. Watch for vehicles entering from Philias-Fortin on the left.'],
     fr:['À la rue Philias-Fortin','À la sortie de la courbe, le passage pour piétons précède le carrefour. Surveillez les véhicules qui arrivent de Philias-Fortin à gauche.']},
    {id:'jolicoeur-meilleur-west',street:'Rue Jolicoeur',points:jolicoeurMeilleur,
     en:['Two side streets in quick succession','Rue du Père-Béland joins on the right, then Rue Meilleur on the left. Watch for cars emerging between parked vehicles.'],
     fr:['Deux rues rapprochées','La rue du Père-Béland débouche à droite, puis la rue Meilleur à gauche. Surveillez les voitures qui s’engagent entre les véhicules stationnés.']},
    {id:'jolicoeur-meilleur-east',street:'Rue Jolicoeur',points:jolicoeurMeilleur.slice().reverse(),
     en:['From Meilleur to du Père-Béland','Rue Meilleur joins on the right. Watch for cars pulling out on either side before Rue du Père-Béland on the left.'],
     fr:['De Meilleur à du Père-Béland','La rue Meilleur débouche à droite. Surveillez les voitures qui sortent des deux côtés avant la rue du Père-Béland à gauche.']},
    {id:'jolicoeur-riel-west',street:'Rue Jolicoeur',points:jolicoeurRiel,
     en:['Approaching Boulevard Riel','The stop and crosswalk come before you reach the first lanes of traffic on Riel. Check for cyclists in the painted lane on each side of the median.'],
     fr:['À l’approche du boulevard Riel','L’arrêt et le passage pour piétons précèdent la première chaussée du boulevard. Surveillez les cyclistes dans les bandes de chaque côté du terre-plein.']},
    {id:'jolicoeur-riel-east',street:'Rue Jolicoeur',points:jolicoeurRiel.slice().reverse(),
     en:['Leaving Boulevard Riel','The bike lanes follow Riel. As you enter Jolicoeur, watch for pedestrians at the crosswalk and cars turning into the street.'],
     fr:['Depuis le boulevard Riel','Les bandes cyclables longent le boulevard Riel. En entrant sur Jolicoeur, surveillez les piétons au passage et les voitures qui tournent dans la rue.']},
    {id:'daly-baillie-north',street:'Chemin Daly',points:dalyBaillie,
     en:['Leaving Chemin Baillie','The pavement ends shortly after the turn onto Daly. Watch for driveways on the right along the unpaved stretch.'],
     fr:['Depuis le chemin Baillie','Le pavage se termine peu après le virage sur le chemin Daly. Surveillez les entrées à droite sur la portion non pavée.']},
    {id:'daly-baillie-south',street:'Chemin Daly',points:dalyBaillie.slice().reverse(),
     en:['Approaching Chemin Baillie','Watch for driveways on the left. The pavement resumes just before the T-intersection at Baillie.'],
     fr:['À l’approche du chemin Baillie','Surveillez les entrées à gauche. Le pavage reprend juste avant l’intersection en T avec le chemin Baillie.']},
    {id:'daly-kelly-north',street:'Chemin Daly',points:dalyKelly,
     en:['Approaching Chemin Kelly','The unpaved road runs between fields to the crossroads at Kelly. Check for traffic from both sides.'],
     fr:['À l’approche du chemin Kelly','Le chemin non pavé traverse les champs jusqu’au carrefour avec le chemin Kelly. Surveillez la circulation des deux côtés.']},
    {id:'daly-kelly-south',street:'Chemin Daly',points:dalyKelly.slice().reverse(),
     en:['Leaving Chemin Kelly','Daly is unpaved south of Kelly. Watch for a driveway on the right as you leave the open fields.'],
     fr:['Depuis le chemin Kelly','Le chemin Daly est non pavé au sud du chemin Kelly. Surveillez l’entrée à droite à la sortie des champs.']},
    {id:'ernest-gaboury-nelligan-north',street:'Rue Ernest-Gaboury',points:ernestGabouryNelligan,
     en:['Leaving Rue Nelligan','A marked crosswalk spans Ernest-Gaboury just beyond the corner. The sidewalk continues on the right.'],
     fr:['Depuis la rue Nelligan','Un passage pour piétons traverse la rue Ernest-Gaboury juste après le coin. Le trottoir continue à droite.']},
    {id:'ernest-gaboury-nelligan-south',street:'Rue Ernest-Gaboury',points:ernestGabouryNelligan.slice().reverse(),
     en:['Approaching Rue Nelligan','The stop on Ernest-Gaboury comes just before the marked crosswalk at the T-intersection.'],
     fr:['À l’approche de la rue Nelligan','L’arrêt sur la rue Ernest-Gaboury précède le passage pour piétons à l’intersection en T.']},
    {id:'ernest-gaboury-rene-north',street:'Rue Ernest-Gaboury',points:ernestGabouryRene,
     en:['Crossing Saint-René Ouest','The all-way stop has a crosswalk on each side of the boulevard. Beyond the second crossing, watch for cars leaving the parking lots on both sides.'],
     fr:['Traversée du boulevard Saint-René Ouest','À cet arrêt toutes directions, il y a un passage pour piétons de chaque côté du boulevard. Après le second passage, surveillez les voitures qui sortent des stationnements des deux côtés.']},
    {id:'ernest-gaboury-rene-south',street:'Rue Ernest-Gaboury',points:ernestGabouryRene.slice().reverse(),
     en:['Approaching Saint-René Ouest','Watch for cars pulling out on either side before the all-way stop. The route crosses two marked crosswalks, one on each side of the boulevard.'],
     fr:['À l’approche du boulevard Saint-René Ouest','Surveillez les voitures qui sortent des stationnements des deux côtés avant l’arrêt toutes directions. Le trajet coupe deux passages pour piétons, un de chaque côté du boulevard.']},
    {id:'ernest-gaboury-verendrye-north',street:'Rue Ernest-Gaboury',points:ernestGabouryVerendrye,
     en:['Far side of La Vérendrye Ouest','As you clear the lights, the shared path crosses Ernest-Gaboury. Check both ways for people cycling or walking.'],
     fr:['De l’autre côté du boulevard La Vérendrye Ouest','Juste après les feux, la piste polyvalente traverse la rue Ernest-Gaboury. Regardez des deux côtés pour repérer les cyclistes et les piétons.']},
    {id:'ernest-gaboury-verendrye-south',street:'Rue Ernest-Gaboury',points:ernestGabouryVerendrye.slice().reverse(),
     en:['Before La Vérendrye Ouest','The two-way path crosses Ernest-Gaboury on the near side of the boulevard. Watch for turning vehicles at the lights.'],
     fr:['Avant le boulevard La Vérendrye Ouest','La piste bidirectionnelle traverse la rue Ernest-Gaboury juste avant le boulevard. Surveillez les véhicules qui tournent aux feux.']},
    {id:'ernest-gaboury-park-north',street:'Rue Ernest-Gaboury',points:ernestGabouryPark,
     en:['Park path on the left','The route stays on Ernest-Gaboury. The path beside the playing field bends left toward the parking lot while the sidewalk follows the street.'],
     fr:['Sentier du parc à gauche','Le trajet reste sur la rue Ernest-Gaboury. Le sentier qui longe le terrain de sport tourne à gauche vers le stationnement tandis que le trottoir suit la rue.']},
    {id:'ernest-gaboury-park-south',street:'Rue Ernest-Gaboury',points:ernestGabouryPark.slice().reverse(),
     en:['Park path on the right','The path runs beside the playing field, beyond the sidewalk on your right. The route stays on Ernest-Gaboury toward La Vérendrye Ouest.'],
     fr:['Sentier du parc à droite','Le sentier longe le terrain de sport, au-delà du trottoir à droite. Le trajet reste sur la rue Ernest-Gaboury en direction du boulevard La Vérendrye Ouest.']},
    {id:'ernest-gaboury-morency-north',street:'Rue Ernest-Gaboury',points:ernestGabouryMorency,
     en:['From de Morency to de Grondines','After the all-way stop at Rue de Morency, follow Ernest-Gaboury around the bend. Rue de Grondines joins from the left.'],
     fr:['De la rue de Morency à la rue de Grondines','Après l’arrêt toutes directions à la rue de Morency, suivez la courbe de la rue Ernest-Gaboury. La rue de Grondines débouche à gauche.']},
    {id:'ernest-gaboury-morency-south',street:'Rue Ernest-Gaboury',points:ernestGabouryMorency.slice().reverse(),
     en:['From de Grondines to de Morency','With Rue de Grondines on your right, follow the bend to the all-way stop at Rue de Morency. Watch for traffic from both sides.'],
     fr:['De la rue de Grondines à la rue de Morency','En laissant la rue de Grondines à droite, suivez la courbe jusqu’à l’arrêt toutes directions de la rue de Morency. Surveillez la circulation des deux côtés.']},
    {id:'mcconnell-wilfrid-east',street:'Chemin McConnell',points:mcConnellWilfrid,
     en:['Leaving Wilfrid-Lavigne','A marked crosswalk spans McConnell just after the turn. The Sentier des Pionniers runs separately on the left.'],
     fr:['Depuis le boulevard Wilfrid-Lavigne','Un passage pour piétons traverse le chemin McConnell juste après le virage. Le sentier des Pionniers passe à gauche, à l’écart de la chaussée.']},
    {id:'mcconnell-wilfrid-west',street:'Chemin McConnell',points:mcConnellWilfrid.slice().reverse(),
     en:['Approaching Wilfrid-Lavigne','The stop line comes before the marked crosswalk. The signals to the right serve the separate path crossing on Wilfrid-Lavigne.'],
     fr:['À l’approche du boulevard Wilfrid-Lavigne','La ligne d’arrêt précède le passage pour piétons. Les feux à droite desservent la traversée du sentier sur le boulevard.']},
    {id:'mcconnell-trappeurs-east',street:'Chemin McConnell',points:mcConnellTrappeurs,
     en:['Driveways after Trappeurs','Parking entrances on the left cross the path beside McConnell. Watch for vehicles turning across the road.'],
     fr:['Entrées après l’avenue des Trappeurs','À gauche, des entrées de stationnement coupent la piste qui longe le chemin McConnell. Surveillez les véhicules qui tournent.']},
    {id:'mcconnell-trappeurs-west',street:'Chemin McConnell',points:mcConnellTrappeurs.slice().reverse(),
     en:['Driveways before Trappeurs','On the right, parking entrances cross the path before Avenue des Trappeurs. Watch for vehicles pulling out.'],
     fr:['Entrées avant l’avenue des Trappeurs','À droite, des entrées de stationnement coupent la piste avant l’avenue des Trappeurs. Surveillez les véhicules qui en sortent.']},
    {id:'mcconnell-gap-east',street:'Chemin McConnell',points:mcConnellGap,
     en:['Gap before Samuel-Edey','The path on the left ends before the all-way stop at Samuel-Edey. This stretch of the route stays on McConnell.'],
     fr:['Interruption avant la rue Samuel-Edey','La piste à gauche s’arrête avant l’arrêt toutes directions de la rue Samuel-Edey. Ce tronçon du trajet suit la chaussée du chemin McConnell.']},
    {id:'mcconnell-gap-west',street:'Chemin McConnell',points:mcConnellGap.slice().reverse(),
     en:['West from Samuel-Edey','After the all-way stop, the route follows McConnell. The separate path on the right starts farther along, by the parking entrances.'],
     fr:['Vers l’ouest depuis la rue Samuel-Edey','Après l’arrêt toutes directions, le trajet suit la chaussée du chemin McConnell. La piste à droite commence plus loin, près des entrées de stationnement.']},
    {id:'mcconnell-turn-east',street:'Chemin McConnell',points:mcConnellTurn,
     en:['From the road to the path','Just past Samuel-Edey, the route turns left across the oncoming lane to reach the path. Check for turning traffic at the corner.'],
     fr:['De la chaussée à la piste','Juste après la rue Samuel-Edey, le trajet tourne à gauche et traverse la voie en sens inverse pour rejoindre la piste. Surveillez les véhicules qui tournent au coin.']},
    {id:'mcconnell-turn-west',street:'Chemin McConnell',points:mcConnellTurn.slice().reverse(),
     en:['From the path to the road','The route leaves the path just before Samuel-Edey and joins McConnell beside the all-way stop. Watch for vehicles turning into McConnell.'],
     fr:['De la piste à la chaussée','Le trajet quitte la piste juste avant la rue Samuel-Edey et rejoint le chemin McConnell près de l’arrêt toutes directions. Surveillez les véhicules qui s’engagent sur le chemin.']},
    {id:'mcconnell-emerald-east',street:'Chemin McConnell',points:mcConnellEmerald,
     en:['Path crossing at Rue de l’Emerald','The path bends toward McConnell to cross Rue de l’Emerald. Watch for vehicles turning left from McConnell and those leaving the side street.'],
     fr:['Traversée de la rue de l’Emerald','La piste se rapproche du chemin McConnell pour traverser la rue de l’Emerald. Surveillez les véhicules qui tournent à gauche depuis McConnell et ceux qui sortent de la rue.']},
    {id:'mcconnell-emerald-west',street:'Chemin McConnell',points:mcConnellEmerald.slice().reverse(),
     en:['Path crossing toward Samuel-Edey','At Rue de l’Emerald, watch for vehicles turning right from McConnell across the path. The path continues toward Samuel-Edey.'],
     fr:['Traversée en direction de la rue Samuel-Edey','À la rue de l’Emerald, surveillez les véhicules qui tournent à droite depuis le chemin McConnell et coupent la piste. La piste continue vers la rue Samuel-Edey.']},
    {id:'duquette-main-west',street:'Rue Duquette Ouest',points:duquetteMain,
     en:['Leaving Rue Main','The marked crossing is just past Main. A driveway on the left connects back to Main before Rue Édouard-Charette.'],
     fr:['En quittant la rue Main','Le passage marqué se trouve juste après la rue Main. Avant la rue Édouard-Charette, une entrée à gauche rejoint la rue Main.']},
    {id:'duquette-main-east',street:'Rue Duquette Ouest',points:duquetteMain.slice().reverse(),
     en:['Approaching Rue Main','After Rue Édouard-Charette, watch for vehicles entering on the right. The stop line comes before the crosswalk at Main.'],
     fr:['À l’approche de la rue Main','Après la rue Édouard-Charette, surveillez les véhicules qui débouchent à droite. La ligne d’arrêt précède le passage pour piétons à la rue Main.']},
    {id:'duquette-hetu-west',street:'Rue Duquette Ouest',points:duquetteHetu,
     en:['West toward Rue Hétu','The striped crosswalk comes just before Rue Hétu. Watch for turning vehicles on both sides of the intersection.'],
     fr:['Vers l’ouest à la rue Hétu','Le passage à bandes précède la rue Hétu. Surveillez les véhicules qui tournent des deux côtés du carrefour.']},
    {id:'duquette-hetu-east',street:'Rue Duquette Ouest',points:duquetteHetu.slice().reverse(),
     en:['East toward Rue Gauthier','The striped crosswalk comes just after Rue Hétu, on the way to Rue Gauthier.'],
     fr:['Vers l’est en direction de la rue Gauthier','Le passage à bandes se trouve juste après la rue Hétu, en direction de la rue Gauthier.']},
    {id:'duquette-vigneau-west',street:'Rue Duquette Ouest',points:duquetteVigneau,
     en:['Approaching Rue Du Vigneau','After Rue Royal-Brassard, driveways on both sides connect to Rue Du Vigneau. Watch for vehicles turning across your route.'],
     fr:['À l’approche de la rue Du Vigneau','Après la rue Royal-Brassard, des entrées des deux côtés rejoignent la rue Du Vigneau. Surveillez les véhicules qui coupent votre trajectoire.']},
    {id:'duquette-vigneau-east',street:'Rue Duquette Ouest',points:duquetteVigneau.slice().reverse(),
     en:['Leaving Rue Du Vigneau','Two driveways join Duquette Ouest in quick succession, first on the right and then on the left.'],
     fr:['En quittant la rue Du Vigneau','Deux entrées débouchent sur la rue Duquette Ouest à peu de distance l’une de l’autre, d’abord à droite puis à gauche.']},
    {id:'duquette-school-west',street:'Rue Duquette Ouest',points:duquetteSchool,
     en:['School on the right','From the all-way stop at Brébeuf, the school is on the right. The striped crosswalk is just before Rue Mondoux.'],
     fr:['École à droite','Après l’arrêt toutes directions à la rue Brébeuf, l’école est à droite. Le passage à bandes se trouve juste avant la rue Mondoux.']},
    {id:'duquette-school-east',street:'Rue Duquette Ouest',points:duquetteSchool.slice().reverse(),
     en:['School on the left','The striped crosswalk is just past Rue Mondoux. The school is on the left before the all-way stop at Brébeuf.'],
     fr:['École à gauche','Le passage à bandes se trouve juste après la rue Mondoux. L’école est à gauche avant l’arrêt toutes directions à la rue Brébeuf.']},
    {id:'duquette-laviolette-west',street:'Rue Duquette Ouest',points:duquetteLaviolette,
     en:['West to Rue Laviolette','The marked crossing is just before the all-way stop. Rue Laviolette leads right to Boulevard Saint-René Ouest.'],
     fr:['Vers l’ouest à la rue Laviolette','Le passage marqué précède l’arrêt toutes directions. À droite, la rue Laviolette rejoint le boulevard Saint-René Ouest.']},
    {id:'duquette-laviolette-east',street:'Rue Duquette Ouest',points:duquetteLaviolette.slice().reverse(),
     en:['East from Rue Laviolette','The marked crossing is just beyond the all-way stop. Rue Mondoux is the next intersection.'],
     fr:['Vers l’est depuis la rue Laviolette','Le passage marqué se trouve juste après l’arrêt toutes directions. La prochaine intersection est celle de la rue Mondoux.']},
    {id:'cheval-maloney-north',street:'Avenue du Cheval-Blanc',points:chevalMaloney,
     en:['Leaving Maloney Est','At the lights, the crossing leads left to the shared path. Farther north, Rue de Mirabel joins from the right.'],
     fr:['En quittant Maloney Est','Aux feux, le passage à gauche mène à la piste polyvalente. Plus au nord, la rue de Mirabel débouche à droite.']},
    {id:'cheval-maloney-south',street:'Avenue du Cheval-Blanc',points:chevalMaloney.slice().reverse(),
     en:['Toward Maloney Est','After Rue de Mirabel, the shared path runs along the right. The crossing at the lights comes just before Maloney Est.'],
     fr:['Vers Maloney Est','Après la rue de Mirabel, la piste polyvalente longe l’avenue à droite. Le passage à feux précède le boulevard Maloney Est.']},
    {id:'cheval-rita-north',street:'Avenue du Cheval-Blanc',points:chevalRita,
     en:['North at Rue Rita','The striped crossing comes before the intersection. Rue Rita is on the right and Rue de la Châteauguay is on the left.'],
     fr:['Vers le nord à la rue Rita','Le passage à bandes précède le carrefour. La rue Rita est à droite et la rue de la Châteauguay est à gauche.']},
    {id:'cheval-rita-south',street:'Avenue du Cheval-Blanc',points:chevalRita.slice().reverse(),
     en:['South at Rue Rita','Rue de la Châteauguay is on the right and Rue Rita is on the left. The striped crossing is just beyond the intersection.'],
     fr:['Vers le sud à la rue Rita','La rue de la Châteauguay est à droite et la rue Rita est à gauche. Le passage à bandes se trouve juste après le carrefour.']},
    {id:'cheval-road-north',street:'Avenue du Cheval-Blanc',points:chevalRoad,
     en:['Over the Rivière Blanche toward Fauvettes','This route stays on the road across the bridge. The shared path is to the left. Rue des Fauvettes joins from the right beyond the river.'],
     fr:['Traversée de la rivière Blanche vers les Fauvettes','Le trajet reste sur la chaussée du pont. La piste polyvalente est à gauche. Après la rivière, la rue des Fauvettes débouche à droite.']},
    {id:'cheval-road-south',street:'Avenue du Cheval-Blanc',points:chevalRoad.slice().reverse(),
     en:['Over the Rivière Blanche toward Maloney','This route uses the roadway across the bridge. The shared path runs separately on the right, past several driveways on the far bank.'],
     fr:['Traversée de la rivière Blanche vers Maloney','Le trajet emprunte la chaussée du pont. La piste polyvalente longe la route à droite et traverse plusieurs entrées sur l’autre rive.']},
    {id:'cheval-chateau-north',street:'Avenue du Cheval-Blanc',points:chevalChateau,
     en:['North on the path at Châteauguay','The path crosses Rue de la Châteauguay. The striped crossing to the right goes across Cheval-Blanc toward Rue Rita.'],
     fr:['Vers le nord sur la piste à Châteauguay','La piste traverse la rue de la Châteauguay. Le passage à bandes à droite traverse l’avenue du Cheval-Blanc vers la rue Rita.']},
    {id:'cheval-chateau-south',street:'Avenue du Cheval-Blanc',points:chevalChateau.slice().reverse(),
     en:['South on the path at Châteauguay','The path crosses Rue de la Châteauguay and continues toward the park. Just after the crossing, a striped crosswalk leads left toward Rue Rita.'],
     fr:['Vers le sud sur la piste à Châteauguay','La piste traverse la rue de la Châteauguay et continue vers le parc. Juste après, un passage à bandes mène à gauche vers la rue Rita.']},
    {id:'cheval-path-north',street:'Avenue du Cheval-Blanc',points:chevalPath,
     en:['North on the path over the Rivière Blanche','Several driveways cross the path before the bridge. The road is on your right. Rue de la Galéasse is just beyond the river.'],
     fr:['Vers le nord sur la piste du pont de la rivière Blanche','Plusieurs entrées coupent la piste avant le pont. La chaussée est à droite. La rue de la Galéasse se trouve juste après la rivière.']},
    {id:'cheval-path-south',street:'Avenue du Cheval-Blanc',points:chevalPath.slice().reverse(),
     en:['South on the path over the Rivière Blanche','From Rue de la Galéasse the path crosses the river with the road on your left. Watch for turning vehicles at the driveways beyond the bridge.'],
     fr:['Vers le sud sur la piste du pont de la rivière Blanche','Depuis la rue de la Galéasse, la piste traverse la rivière avec la chaussée à gauche. Après le pont, surveillez les véhicules qui tournent aux entrées.']},
    {id:'galene-mineurs-to-cite',street:'Rue de la Galène',points:galeneMineurs,
     en:['Toward Cité-des-Jeunes','The stop on Galène comes before the marked crosswalk. The shared path is across the boulevard.'],
     fr:['Vers le boulevard de la Cité-des-Jeunes','Sur la rue de la Galène, l’arrêt précède le passage pour piétons. La piste polyvalente se trouve de l’autre côté du boulevard.']},
    {id:'galene-mineurs-from-cite',street:'Rue de la Galène',points:galeneMineurs.slice().reverse(),
     en:['Toward Rue des Mineurs','A marked crosswalk spans the entrance to Galène. Rue des Mineurs is the first turn on the right.'],
     fr:['Vers la rue des Mineurs','Un passage pour piétons traverse l’entrée de la rue de la Galène. La rue des Mineurs est la première à droite.']},
    {id:'galene-silex-to-cite',street:'Rue de la Galène',points:galeneSilex,
     en:['Toward Rue du Silex','After the right bend, Rue du Silex joins from the left. The sidewalk crosses that side street.'],
     fr:['Vers la rue du Silex','Après le virage à droite, la rue du Silex débouche à gauche. Le trottoir traverse cette rue.']},
    {id:'galene-silex-from-cite',street:'Rue de la Galène',points:galeneSilex.slice().reverse(),
     en:['Toward Rue du Mica','Rue du Silex is on the right before the left bend. Driveways cross the sidewalk on the outside of the bend.'],
     fr:['Vers la rue du Mica','La rue du Silex est à droite avant le virage à gauche. Des entrées de cour coupent le trottoir à l’extérieur du virage.']},
    {id:'galene-granite-to-cite',street:'Rue de la Galène',points:galeneGranite,
     en:['Toward Rue du Graphite','From the corner of Granite and Calcite, follow the bend to Rue du Graphite on the right.'],
     fr:['Vers la rue du Graphite','À partir du carrefour de la rue du Granite et de l’impasse de la Calcite, la rue du Graphite se trouve à droite dans le virage.']},
    {id:'galene-granite-from-cite',street:'Rue de la Galène',points:galeneGranite.slice().reverse(),
     en:['Toward Rue du Granite','At the next junction, Rue du Granite is on the left and Impasse de la Calcite is on the right.'],
     fr:['Vers la rue du Granite','Au prochain carrefour, la rue du Granite est à gauche et l’impasse de la Calcite est à droite.']},
    {id:'galene-crossing-east',street:'Boulevard de la Cité-des-Jeunes',points:galeneCrossing,
     en:['Across the boulevard toward Galène','An island separates the two crossings. A short sidewalk connects the second crossing to Rue de la Galène.'],
     fr:['Traversée vers la rue de la Galène','Un îlot sépare les deux passages. Un court tronçon de trottoir relie le deuxième passage à la rue de la Galène.']},
    {id:'galene-crossing-west',street:'Boulevard de la Cité-des-Jeunes',points:galeneCrossing.slice().reverse(),
     en:['Across the boulevard toward the shared path','An island separates the two crossings. Beyond the second crossing, the path curves back toward the main trail.'],
     fr:['Traversée vers la piste polyvalente','Un îlot sépare les deux passages. Après le deuxième passage, le sentier fait une courbe pour rejoindre la piste polyvalente.']},
    {id:'amerique-driveways-north',street:"Boulevard de l'Amérique-Française",points:ameriqueDriveways,
     en:['North toward Marguerite-Maillé','Two driveways on the left form a loop. A pedestrian crossing spans the boulevard just past the second driveway.'],
     fr:['Vers le nord, en direction de Marguerite-Maillé','Deux entrées à gauche forment une boucle. Un passage pour piétons traverse le boulevard juste après la deuxième entrée.']},
    {id:'amerique-driveways-south',street:"Boulevard de l'Amérique-Française",points:ameriqueDriveways.slice().reverse(),
     en:['South toward Marjorie-D.-Shackleton','The pedestrian crossing comes just before two driveways on the right. A separate path runs across both driveways.'],
     fr:['Vers le sud, en direction de Marjorie-D.-Shackleton','Le passage pour piétons précède deux entrées à droite. La piste longe le boulevard et traverse les deux entrées.']},
    {id:'amerique-path-north',street:"Boulevard de l'Amérique-Française",points:ameriquePath,
     en:['North on the west path','The path crosses both ends of a driveway loop. Just beyond the second crossing, a footpath joins from the left and a crosswalk leads right across the boulevard.'],
     fr:['Vers le nord sur la piste ouest','La piste coupe les deux branches d’une entrée en boucle. Juste après la deuxième, un sentier arrive de la gauche et un passage pour piétons traverse le boulevard à droite.']},
    {id:'amerique-path-south',street:"Boulevard de l'Amérique-Française",points:ameriquePath.slice().reverse(),
     en:['South on the west path','After the crosswalk on your left, the path crosses two driveways that connect to the same loop. Watch for turning vehicles at both.'],
     fr:['Vers le sud sur la piste ouest','Après le passage pour piétons à gauche, la piste traverse deux entrées qui forment une boucle. Surveillez les véhicules qui tournent aux deux entrées.']},
    {id:'amerique-maille-north',street:"Boulevard de l'Amérique-Française",points:ameriqueMaille,
     en:['Toward the east side at Marguerite-Maillé','This route crosses Rue Marguerite-Maillé first, then turns right across the boulevard. The crossing ends at a sidewalk.'],
     fr:['Vers le côté est à Marguerite-Maillé','Le trajet franchit d’abord la rue Marguerite-Maillé, puis tourne à droite pour traverser le boulevard. La traversée débouche sur un trottoir.']},
    {id:'amerique-maille-south',street:"Boulevard de l'Amérique-Française",points:ameriqueMaille.slice().reverse(),
     en:['Toward the west path at Marguerite-Maillé','The first crossing spans the boulevard. The second turns left across Rue Marguerite-Maillé to the shared path.'],
     fr:['Vers la piste ouest à Marguerite-Maillé','La première traversée franchit le boulevard. La seconde, à gauche, franchit la rue Marguerite-Maillé et rejoint la piste polyvalente.']},
    {id:'mineault-mongeon-south',street:'Montée Mineault',points:mineaultMongeon,
     en:['South to Chemin Mongeon','The stop at Chemin Mongeon is just beyond the bridge over the Petite rivière Blanche.'],
     fr:['Vers le sud jusqu’au chemin Mongeon','L’arrêt au chemin Mongeon se trouve juste après le pont de la Petite rivière Blanche.']},
    {id:'mineault-mongeon-north',street:'Montée Mineault',points:mineaultMongeon.slice().reverse(),
     en:['North from Chemin Mongeon','Mineault crosses the Petite rivière Blanche just after the turn from Mongeon, then bends right.'],
     fr:['Vers le nord depuis le chemin Mongeon','La montée Mineault franchit la Petite rivière Blanche dès la sortie du chemin Mongeon, puis tourne vers la droite.']},
    {id:'mineault-chauret-south',street:'Montée Mineault',points:mineaultChauret,
     en:['South past Montée Chauret','The railway crosses Mineault at an angle just past the junction with Chauret on the right.'],
     fr:['Vers le sud après la montée Chauret','La voie ferrée traverse la montée Mineault en diagonale juste après la montée Chauret, à droite.']},
    {id:'mineault-chauret-north',street:'Montée Mineault',points:mineaultChauret.slice().reverse(),
     en:['North toward Montée Chauret','The tracks cross the road at an angle just before the left turn onto Montée Chauret.'],
     fr:['Vers le nord à l’approche de la montée Chauret','Les rails traversent la chaussée en diagonale juste avant le virage à gauche vers la montée Chauret.']},
    {id:'mineault-overpass-south',street:'Montée Mineault',points:mineaultOverpass,
     en:['Over the A-50 toward Chauret','Mineault crosses both carriageways on one bridge. There are no ramps at this crossing.'],
     fr:['Au-dessus de l’A-50 vers la montée Chauret','La montée Mineault franchit les deux chaussées sur un seul pont. Il n’y a pas de bretelles à cet endroit.']},
    {id:'mineault-overpass-north',street:'Montée Mineault',points:mineaultOverpass.slice().reverse(),
     en:['Over the A-50 toward Chemin Industriel','The bridge goes over both carriageways. The turn for Chemin Industriel is farther on, to the left.'],
     fr:['Au-dessus de l’A-50 vers le chemin Industriel','Le pont enjambe les deux chaussées. Le virage vers le chemin Industriel se trouve plus loin, à gauche.']},
    {id:'fournier-south',street:'Boulevard Fournier',points:fournierSouth,
     en:['Southbound from Lac-Leamy · 70 km/h limit','The diamonds mark a reserved lane on the right. Weekday hours are 6 to 10 a.m. Check the signs for permitted users.'],
     fr:['Vers le sud depuis le lac Leamy · Limite de 70 km/h','Les losanges indiquent une voie réservée à droite du lundi au vendredi de 6 h à 10 h. Vérifiez sur les panneaux qui peut l’emprunter.']},
    {id:'fournier-north',street:'Boulevard Fournier',points:fournierNorth,
     en:['Northbound toward Lac-Leamy · 70 km/h limit','The right lane is reserved on weekdays from 3 to 7 p.m. A left-turn lane opens near the lights. Check the signs for permitted users.'],
     fr:['Vers le nord · Lac Leamy · Limite de 70 km/h','La voie de droite est réservée du lundi au vendredi de 15 h à 19 h. Une voie de virage à gauche s’ajoute près des feux. Vérifiez les panneaux.']},
    {id:'fournier-park-out',street:'Boulevard Fournier',points:fournierParkOut,
     en:['Leaving the park at the lights','Cross the entrance to Promenade du Lac-Leamy first. The next crossing takes you across both sides of Fournier. Watch for turning vehicles.'],
     fr:['Sortie du parc aux feux','Traversez d’abord l’entrée de la promenade du Lac-Leamy, puis les deux chaussées de Fournier. Surveillez les véhicules qui tournent.']},
    {id:'fournier-park-in',street:'Boulevard Fournier',points:fournierParkOut.slice().reverse(),
     en:['Toward the park at the lights','After crossing both sides of Fournier, turn right to cross the entrance to Promenade du Lac-Leamy. Watch for turning vehicles.'],
     fr:['Vers le parc aux feux','Après avoir traversé les deux chaussées de Fournier, tournez à droite pour franchir l’entrée de la promenade du Lac-Leamy. Surveillez les véhicules qui tournent.']},
    {id:'fournier-under-west',street:'Boulevard Fournier',points:fournierUnderWest,
     en:['Under Lady Aberdeen Bridge','The riverside branch passes under both spans. The ramp up to the bridge splits off before the underpass.'],
     fr:['Sous le pont Lady-Aberdeen','Le sentier riverain passe sous les deux tabliers. La bretelle qui monte au pont se détache avant le passage inférieur.']},
    {id:'fournier-under-east',street:'Boulevard Fournier',points:fournierUnderWest.slice().reverse(),
     en:['Under Lady Aberdeen Bridge','The path stays by the river under both spans. The ramp from the bridge joins it after the underpass.'],
     fr:['Sous le pont Lady-Aberdeen','Le sentier longe la rivière sous les deux tabliers. La bretelle qui descend du pont rejoint le sentier après le passage inférieur.']},
    {id:'fournier-ramp-up',street:'Boulevard Fournier',points:fournierRampUp,
     en:['Up to Lady Aberdeen Bridge','The curved ramp leads to the east side of the bridge. The other branch follows the river under the bridge.'],
     fr:['Montée vers le pont Lady-Aberdeen','La bretelle en courbe mène au côté est du pont. L’autre branche longe la rivière sous le pont.']},
    {id:'fournier-ramp-down',street:'Boulevard Fournier',points:fournierRampUp.slice().reverse(),
     en:['Leaving Lady Aberdeen Bridge','The curved ramp meets the riverside path. Watch for people coming from under the bridge.'],
     fr:['À la sortie du pont Lady-Aberdeen','La bretelle en courbe rejoint le sentier riverain. Surveillez les personnes qui arrivent de sous le pont.']},
    {id:'affaires-access-east',street:'Boulevard des Affaires',points:affairesAccessEast,
     en:['Driveways after des Entreprises','Watch for vehicles entering and leaving the lots on your right. Drivers can also turn across your lane through the gap in the median.'],
     fr:['Entrées après l’avenue des Entreprises','Surveillez les véhicules qui entrent et sortent des stationnements à droite. Des véhicules peuvent aussi traverser votre voie par l’ouverture du terre-plein.']},
    {id:'affaires-labrosse-east',street:'Boulevard des Affaires',points:affairesLabrosseEast,
     en:['Approaching Labrosse','The right lane turns away before the lights. Drivers going straight and turning left share the other lane.'],
     fr:['À l’approche de Labrosse','La voie de droite bifurque avant les feux. Les véhicules qui vont tout droit et ceux qui tournent à gauche partagent l’autre voie.']},
    {id:'affaires-labrosse-west',street:'Boulevard des Affaires',points:affairesLabrosseWest,
     en:['Approaching Labrosse','The left lane turns at Labrosse. Watch for turning traffic at the crosswalk by the lights.'],
     fr:['À l’approche de Labrosse','La voie de gauche sert à tourner sur Labrosse. Aux feux, surveillez les véhicules qui tournent près du passage pour piétons.']},
    {id:'affaires-access-west',street:'Boulevard des Affaires',points:affairesAccessWest,
     en:['Driveways after Labrosse','Watch for drivers leaving the parking lots on your right and vehicles turning through the opening in the median.'],
     fr:['Entrées après Labrosse','Surveillez les véhicules qui sortent des stationnements à droite et ceux qui tournent par l’ouverture du terre-plein.']},
    {id:'affaires-turn-south',street:'Boulevard des Affaires',points:affairesTurnSouth,
     en:['Turning onto Labrosse','A striped pedestrian crossing cuts across the right-turn lane before it joins Labrosse.'],
     fr:['Virage sur Labrosse','Un passage pour piétons à bandes blanches traverse la voie de virage à droite avant la jonction avec Labrosse.']},
    {id:'affaires-island-east',street:'Boulevard des Affaires',points:affairesIslandEast,
     en:['Crossing Labrosse on foot','The striped crossing over the right-turn lane comes first. The island separates it from the signalized crossing of Labrosse.'],
     fr:['Traversée de Labrosse à pied','Le passage à bandes blanches traverse d’abord la voie de virage à droite. Un îlot le sépare de la traversée de Labrosse aux feux.']},
    {id:'affaires-island-west',street:'Boulevard des Affaires',points:affairesIslandEast.slice().reverse(),
     en:['Crossing Labrosse on foot','After the lights, the island leads to a second crossing. Watch for drivers turning right onto Labrosse.'],
     fr:['Traversée de Labrosse à pied','Après les feux, l’îlot mène à un deuxième passage. Surveillez les véhicules qui tournent à droite sur Labrosse.']},
    {id:'davidson-ouest-signal-north',street:'Rue Davidson Ouest',points:davidsonOuestSignal,
     en:['Crossing Davidson Ouest','At the lights, the path crosses both sides of Davidson Ouest. Beyond the crossing, the path toward de Sauternes turns right.'],
     fr:['Traversée de Davidson Ouest','Aux feux, la piste traverse les deux chaussées de la rue Davidson Ouest. De l’autre côté, la piste vers la rue de Sauternes tourne à droite.']},
    {id:'davidson-ouest-signal-south',street:'Rue Davidson Ouest',points:davidsonOuestSignal.slice().reverse(),
     en:['Toward Montée Paiement','The path crosses both sides of Davidson Ouest at the lights. Watch for vehicles turning onto Davidson from Paiement.'],
     fr:['Vers la montée Paiement','La piste traverse les deux chaussées de la rue Davidson Ouest aux feux. Surveillez les véhicules qui tournent sur Davidson depuis la montée Paiement.']},
    {id:'davidson-ouest-shops-east',street:'Rue Davidson Ouest',points:davidsonOuestShops,
     en:['Three driveway crossings','East of Paiement, three driveways cross the shared path. Watch for drivers coming out of the parking lots on your left.'],
     fr:['Trois entrées à traverser','À l’est de la montée Paiement, trois entrées coupent la piste polyvalente. Surveillez les véhicules qui sortent des stationnements à gauche.']},
    {id:'davidson-ouest-shops-west',street:'Rue Davidson Ouest',points:davidsonOuestShops.slice().reverse(),
     en:['Three driveways before Paiement','Watch for drivers leaving the parking lots on your right and turning in across the path from your left.'],
     fr:['Trois entrées avant la montée Paiement','À droite, surveillez les véhicules qui sortent des stationnements. À gauche, surveillez ceux qui tournent pour y entrer.']},
    {id:'davidson-ouest-crossing-east',street:'Rue Davidson Ouest',points:davidsonOuestCrossing,
     en:['Crossing de Sauternes','The path crosses the north arm of the roundabout. Look left for drivers approaching the circle and right for drivers leaving it.'],
     fr:['Traversée de la rue de Sauternes','La piste traverse la branche nord du carrefour giratoire. À gauche, surveillez les véhicules qui arrivent au carrefour et à droite, ceux qui en sortent.']},
    {id:'davidson-ouest-crossing-west',street:'Rue Davidson Ouest',points:davidsonOuestCrossing.slice().reverse(),
     en:['Crossing de Sauternes','The path crosses the north arm of the roundabout. Look left for drivers leaving the circle and right for drivers approaching it.'],
     fr:['Traversée de la rue de Sauternes','La piste traverse la branche nord du carrefour giratoire. À gauche, surveillez les véhicules qui sortent du carrefour et à droite, ceux qui y arrivent.']},
    {id:'davidson-ouest-road-east',street:'Rue Davidson Ouest',points:[[-75.674771,45.505248],[-75.674729,45.505266],[-75.674607,45.505318]],
     en:['Approaching the roundabout','Watch for people crossing just before the roundabout. The two-way path runs separately on your left.'],
     fr:['À l’approche du carrefour giratoire','Surveillez le passage pour piétons juste avant le carrefour. La piste bidirectionnelle longe la rue à votre gauche.']},
    {id:'davidson-ouest-road-west',street:'Rue Davidson Ouest',points:[[-75.67429,45.505467],[-75.674339,45.505445],[-75.674448,45.505396]],
     en:['Approaching the roundabout','Watch for people crossing just before the roundabout. The two-way path runs separately on your right.'],
     fr:['À l’approche du carrefour giratoire','Surveillez le passage pour piétons juste avant le carrefour. La piste bidirectionnelle longe la rue à votre droite.']},
    {id:'kelly-daly-east',street:'Chemin Kelly',points:kellyDaly,
     en:['Crossing Daly','Look both ways at Daly. Beyond the crossing, Chemin de la Paix joins Kelly from the left.'],
     fr:['Traversée du chemin Daly','Regardez des deux côtés avant de traverser le chemin Daly. Plus loin, le chemin de la Paix débouche à gauche.']},
    {id:'kelly-daly-west',street:'Chemin Kelly',points:kellyDaly.slice().reverse(),
     en:['From de la Paix to Daly','Pass Chemin de la Paix on your right. At Daly, watch for traffic from both sides.'],
     fr:['Du chemin de la Paix au chemin Daly','Laissez le chemin de la Paix à droite. Au chemin Daly, surveillez la circulation des deux côtés.']},
    {id:'kelly-stream-east',street:'Chemin Kelly',points:kellyStream,
     en:['Bend at the stream','There’s water on both sides of the bend. Watch for a driveway on your left just past the stream.'],
     fr:['Courbe au ruisseau','Le chemin Kelly passe entre deux plans d’eau. Surveillez l’entrée à gauche juste après le ruisseau.']},
    {id:'kelly-stream-west',street:'Chemin Kelly',points:kellyStream.slice().reverse(),
     en:['Approaching the stream','Watch for a driveway on your right just before the stream. There’s water on both sides of the bend.'],
     fr:['À l’approche du ruisseau','Surveillez l’entrée à droite avant la courbe entre les deux plans d’eau.']},
    {id:'kelly-montagne-east',street:'Chemin Kelly',points:kellyMontagne,
     en:['End of Kelly','Kelly bends left and ends at Chemin de la Montagne. Look both ways before turning.'],
     fr:['Fin du chemin Kelly','Le chemin Kelly tourne à gauche et se termine au chemin de la Montagne. Regardez des deux côtés avant de tourner.']},
    {id:'kelly-montagne-west',street:'Chemin Kelly',points:kellyMontagne.slice().reverse(),
     en:['Entering Kelly','After you turn off Chemin de la Montagne, Kelly bends right toward the stream. Watch for driveways along the curve.'],
     fr:['Arrivée sur le chemin Kelly','En quittant le chemin de la Montagne, vous abordez une courbe à droite vers le ruisseau. Surveillez les entrées dans la courbe.']},
    {id:'laurier-slip-east',street:'Rue Laurier',points:laurierSlip,
     en:['Second crossing at Eddy','After the lights, the path bends across a separate right-turn lane. Look right for drivers turning from Eddy onto Laurier.'],
     fr:['Deuxième traversée à la rue Eddy','Après les feux, la piste traverse une bretelle de virage à droite. Regardez à droite pour voir les véhicules qui arrivent de la rue Eddy et tournent sur la rue Laurier.']},
    {id:'laurier-slip-west',street:'Rue Laurier',points:laurierSlip.slice().reverse(),
     en:['Before the lights at Eddy','The path crosses a right-turn lane before the island. Look left for traffic from Eddy. The signalized crossing is on the other side of the island.'],
     fr:['Avant les feux de la rue Eddy','La piste traverse une bretelle de virage à droite avant l’îlot. Regardez à gauche du côté de la rue Eddy. La traversée avec feux se trouve de l’autre côté de l’îlot.']},
    {id:'laurier-jos-east',street:'Rue Laurier',points:laurierJos,
     en:['Path across Jos-Montferrand','At the lights, check for turning traffic and watch for vehicles approaching from your right on Jos-Montferrand.'],
     fr:['Traversée de la rue Jos-Montferrand','Aux feux, surveillez les véhicules qui tournent et ceux qui arrivent de votre droite sur la rue Jos-Montferrand.']},
    {id:'laurier-jos-west',street:'Rue Laurier',points:laurierJos.slice().reverse(),
     en:['Path toward Eddy','At the lights, look left for traffic coming up Jos-Montferrand and right for vehicles turning across the path from Laurier.'],
     fr:['Piste vers la rue Eddy','Aux feux, regardez à gauche du côté de la rue Jos-Montferrand et à droite pour voir les véhicules qui tournent depuis la rue Laurier et traversent la piste.']},
    {id:'laurier-merge-east',street:'Rue Laurier',points:[
       [-75.719302,45.424537],[-75.719127,45.424495],[-75.718907,45.424453]],
     en:['Traffic joins from Eddy','A lane joins Laurier on your right as you round the bend. The shared path runs separately along the south side.'],
     fr:['Arrivée de la circulation depuis la rue Eddy','Une voie s’ajoute à droite dans la courbe. La piste polyvalente longe la rue Laurier du côté sud, à l’écart de la chaussée.']},
    {id:'laurier-eddy-west',street:'Rue Laurier',points:[
       [-75.719584,45.424714],[-75.719665,45.424732],[-75.719792,45.424762]],
     en:['Approaching Eddy on Laurier','Watch for people crossing both carriageways at the lights. The shared path is across the median, beyond the eastbound lanes.'],
     fr:['À l’approche de la rue Eddy','Aux feux, surveillez les piétons qui traversent les deux chaussées. La piste polyvalente se trouve de l’autre côté du terre-plein, au-delà des voies vers l’est.']},
    {id:'davidson-mingan-east',street:'Rue Davidson Est',points:davidsonMingan,
     en:['Shared path at Rue de Mingan','After the driveways opposite Rue Cloutier, the path crosses Rue de Mingan. Watch for drivers turning left from Davidson.'],
     fr:['Piste polyvalente à la rue de Mingan','Après les entrées privées en face de la rue Cloutier, la piste traverse la rue de Mingan. Surveillez les véhicules qui tournent à gauche depuis la rue Davidson.']},
    {id:'davidson-mingan-west',street:'Rue Davidson Est',points:davidsonMingan.slice().reverse(),
     en:['Shared path toward Rue de Sabrevois','Look left for drivers turning right across the path at Rue de Mingan. Several driveways cross the path before Rue de Sabrevois.'],
     fr:['Piste polyvalente vers la rue de Sabrevois','À la rue de Mingan, regardez à gauche pour repérer les véhicules qui tournent à droite et coupent la piste. Plusieurs entrées privées traversent ensuite la piste avant la rue de Sabrevois.']},
    {id:'davidson-richmond-east',street:'Rue Davidson Est',points:davidsonRichmond,
     en:['Shared path toward Boulevard Labrosse','The path crosses Rue de Richmond before the lights at Labrosse. Watch for vehicles coming from the left.'],
     fr:['Piste polyvalente vers le boulevard Labrosse','La piste traverse la rue de Richmond avant les feux du boulevard Labrosse. Surveillez les véhicules qui arrivent de la gauche.']},
    {id:'davidson-richmond-west',street:'Rue Davidson Est',points:davidsonRichmond.slice().reverse(),
     en:['Shared path from Boulevard Labrosse','At Rue de Richmond, watch for vehicles coming from the right and drivers turning across the path from Davidson.'],
     fr:['Piste polyvalente depuis le boulevard Labrosse','À la rue de Richmond, surveillez les véhicules qui arrivent de la droite et ceux qui tournent depuis la rue Davidson et coupent la piste.']},
    {id:'davidson-larcher-east',street:'Rue Davidson Est',points:davidsonLarcher,
     en:['Eastbound near Rue Larcher','A zebra crossing spans Davidson just before Rue Larcher on your right. The shared path is across the road on your left.'],
     fr:['Vers l’est près de la rue Larcher','Un passage pour piétons à larges bandes traverse la rue Davidson juste avant la rue Larcher, à droite. La piste polyvalente est de l’autre côté de la rue, à gauche.']},
    {id:'davidson-larcher-west',street:'Rue Davidson Est',points:davidsonLarcher.slice().reverse(),
     en:['Westbound near Rue Larcher','The shared path is on your right. Watch for people crossing Davidson at the zebra crossing just past Rue Larcher.'],
     fr:['Vers l’ouest près de la rue Larcher','La piste polyvalente est à droite. Surveillez les personnes qui traversent la rue Davidson au passage pour piétons juste après la rue Larcher.']},
    {id:'crescent-vanier-east',street:'Promenade Crescent',points:crescentVanier,
     en:['Eastbound at Chemin Vanier','Look both ways at the stop. A marked pedestrian crossing spans Crescent on the far side of Vanier.'],
     fr:['Vers l’est au chemin Vanier','À l’arrêt, regardez des deux côtés. Un passage pour piétons traverse la promenade Crescent de l’autre côté du chemin Vanier.']},
    {id:'crescent-vanier-west',street:'Promenade Crescent',points:crescentVanier.slice().reverse(),
     en:['Westbound at Chemin Vanier','The crosswalk is just past the stop line. On weekday mornings, check the signs before going straight.'],
     fr:['Vers l’ouest au chemin Vanier','Le passage pour piétons se trouve juste après la ligne d’arrêt. En semaine, le matin, vérifiez la signalisation avant de continuer tout droit.']},
    {id:'crescent-bend-east',street:'Promenade Crescent',points:crescentBend,
     en:['Toward Rue North Arm','On the bend, look left for vehicles pulling out of the parking lot across the sidewalk.'],
     fr:['Vers la rue North Arm','Dans la courbe, surveillez à gauche les véhicules qui traversent le trottoir en sortant du stationnement.']},
    {id:'crescent-bend-west',street:'Promenade Crescent',points:crescentBend.slice().reverse(),
     en:['Toward Allée des Frênes-Rouges','The parking lot entrance is on your right in the bend. Watch for drivers turning right across your path.'],
     fr:['Vers l’allée des Frênes-Rouges','Dans la courbe, surveillez les véhicules qui tournent à droite devant vous pour entrer dans le stationnement.']},
    {id:'crescent-aspen-south',street:'Promenade Crescent',points:crescentAspen,
     en:['From Rue Howard to Allée Aspen','Rue Howard comes in from the left. A short distance ahead, watch for traffic from both sides on Allée Aspen.'],
     fr:['De la rue Howard à l’allée Aspen','La rue Howard débouche à gauche. Un peu plus loin, surveillez la circulation des deux côtés à l’allée Aspen.']},
    {id:'crescent-aspen-north',street:'Promenade Crescent',points:crescentAspen.slice().reverse(),
     en:['From Allée Aspen to Rue Howard','Watch both sides at Allée Aspen, then look to your right for traffic coming from Rue Howard.'],
     fr:['De l’allée Aspen à la rue Howard','Regardez des deux côtés à l’allée Aspen, puis à droite pour voir les véhicules qui arrivent de la rue Howard.']},
    {id:'plateau-katimavik-east',street:'Boulevard du Plateau',points:plateauEast,
     en:['Approaching Rue Katimavik','Watch for drivers turning right at the lights. The shared path runs separately along the south side of Boulevard du Plateau.'],
     fr:['À l’approche de la rue Katimavik','Surveillez les véhicules qui tournent à droite au feu. Une piste polyvalente distincte longe le côté sud du boulevard du Plateau.']},
    {id:'plateau-boussole-north',street:'Boulevard du Plateau',points:plateauNorth,
     en:['Toward Rue de la Boussole','Two driveways on the right serve the same loop. Drivers entering and leaving the loop cross the painted bike lane.'],
     fr:['Vers la rue de la Boussole','Deux entrées à droite desservent la même boucle. Les véhicules qui y entrent ou en sortent traversent la bande cyclable.']},
    {id:'plateau-katimavik-south',street:'Boulevard du Plateau',points:plateauSouth,
     en:['From Rue du Marigot','A driveway crosses the bike lane on the bend. Watch for vehicles pulling out from the right.'],
     fr:['Depuis la rue du Marigot','Dans la courbe, les véhicules qui sortent de l’entrée à votre droite traversent la bande cyclable.']},
    {id:'plateau-vanier-west',street:'Boulevard du Plateau',points:plateauWest,
     en:['Toward Chemin Vanier','The painted bike lane runs beside the sidewalk. Drivers turning into the driveway on your right cross the lane.'],
     fr:['Vers le chemin Vanier','La bande cyclable longe le trottoir. Les véhicules qui tournent dans l’entrée à droite traversent la bande.']},
    {id:'plateau-path-east',street:'Boulevard du Plateau',points:plateauPath,
     en:['Shared path toward Rue Katimavik','A driveway crosses the path. Watch for vehicles turning in from the left and pulling out from the right.'],
     fr:['Piste polyvalente vers la rue Katimavik','Une entrée traverse la piste. Des véhicules peuvent y entrer par votre gauche ou en sortir par votre droite.']},
    {id:'plateau-path-west',street:'Boulevard du Plateau',points:plateauPath.slice().reverse(),
     en:['Shared path toward Chemin Vanier','A driveway crosses the path. Watch for vehicles turning in from the right and pulling out from the left.'],
     fr:['Piste polyvalente vers le chemin Vanier','Une entrée traverse la piste. Des véhicules peuvent y entrer par votre droite ou en sortir par votre gauche.']},
    {id:'dufresne-bridge-myre',street:'Chemin Dufresne',points:dufresneBridge,
     en:['Toward Chemin Myre','The road narrows to one lane on the bridge over the Rivière Blanche. Watch for oncoming traffic from the direction of Chemin Myre.'],
     fr:['Vers le chemin Myre','La chaussée se rétrécit à une seule voie sur le pont de la rivière Blanche. Surveillez les véhicules qui arrivent en sens inverse du côté du chemin Myre.']},
    {id:'dufresne-bridge-lorrain',street:'Chemin Dufresne',points:dufresneBridge.slice().reverse(),
     en:['Toward Boulevard Lorrain','The road narrows to one lane on the bridge over the Rivière Blanche. Watch for oncoming traffic from the bend on the far side.'],
     fr:['Vers le boulevard Lorrain','La chaussée se rétrécit à une seule voie sur le pont de la rivière Blanche. Surveillez les véhicules qui arrivent en sens inverse dans la courbe de l’autre côté du pont.']},
    {id:'dufresne-bend-dalton',street:'Chemin Dufresne',points:dufresneBend,
     en:['Toward Montée Dalton','Chemin Dufresne curves right here. Traffic from Chemin Myre can join your lane from the left.'],
     fr:['Vers la montée Dalton','Le chemin Dufresne tourne à droite. Des véhicules venant du chemin Myre peuvent rejoindre votre voie par la gauche.']},
    {id:'dufresne-bend-bridge',street:'Chemin Dufresne',points:dufresneBend.slice().reverse(),
     en:['Toward the bridge','Chemin Dufresne curves left toward the river. Watch for vehicles turning right onto Chemin Myre.'],
     fr:['Vers le pont','Le chemin Dufresne tourne à gauche vers la rivière. Surveillez les véhicules qui tournent à droite sur le chemin Myre.']},
    {id:'notre-dame-vimy-east',street:'Rue Notre-Dame',points:labrosseVimy,
     en:['East from Boulevard Labrosse','The painted bike lane runs along the right side. Driveways cross it, including one just before Rue de Vimy.'],
     fr:['Vers l’est depuis le boulevard Labrosse','La bande cyclable longe le côté droit de la rue. Des entrées privées la traversent, dont une juste avant la rue de Vimy.']},
    {id:'notre-dame-labrosse-west',street:'Rue Notre-Dame',points:labrosseVimy.slice().reverse(),
     en:['West toward Boulevard Labrosse','You share the traffic lane after Rue de Vimy. A short painted bike lane begins on the approach to Boulevard Labrosse.'],
     fr:['Vers l’ouest à l’approche du boulevard Labrosse','Après la rue de Vimy, vous partagez la voie avec les voitures. Une courte bande cyclable commence à l’approche du boulevard Labrosse.']},
    {id:'notre-dame-groulx-east',street:'Rue Notre-Dame',points:vimyGroulx,
     en:['East to Rue Groulx','The bike lane continues past Rue de Vimy. Drivers turning right onto Rue Groulx cross the dashed bike lane markings.'],
     fr:['Vers l’est jusqu’à la rue Groulx','La bande cyclable se poursuit après la rue de Vimy. À la rue Groulx, les véhicules qui tournent à droite traversent la ligne pointillée de la bande cyclable.']},
    {id:'notre-dame-vimy-west',street:'Rue Notre-Dame',points:vimyGroulx.slice().reverse(),
     en:['West from Rue Groulx','Bicycle symbols mark a shared traffic lane. On your right, a marked crosswalk spans the entrance to Rue de Vimy.'],
     fr:['Vers l’ouest depuis la rue Groulx','Les pictogrammes de vélo indiquent une chaussée partagée. La rue de Vimy débouche à droite, avec un passage pour piétons marqué au sol.']},
    {id:'queens-shore-west',street:"Chemin Queen's Park",points:queensShore,
     en:['West from the Beaulac traffic island','Beyond the island, there’s one lane each way. The shoreline is on your left and driveways open onto the curve on your right.'],
     fr:['Vers l’ouest depuis l’îlot de la rue Beaulac','Après l’îlot, il y a une voie par sens. La rive est à gauche et des entrées privées débouchent dans la courbe à droite.']},
    {id:'queens-shore-east',street:"Chemin Queen's Park",points:queensShore.slice().reverse(),
     en:['East along the shoreline','The water is on your right. Vehicles turning into driveways on your left cross the oncoming lane. The road splits at the island ahead.'],
     fr:['Vers l’est le long de la rive','L’eau est à droite. Les véhicules qui tournent à gauche pour entrer dans les propriétés traversent la voie en sens inverse. La chaussée se divise à l’îlot.']},
    {id:'queens-bends-west',street:"Chemin Queen's Park",points:queensBends,
     en:['Toward Rue du Corail','The road bends sharply right away from the water, then left through the trees. Rue du Corail joins from the right.'],
     fr:['Vers la rue du Corail','La route s’éloigne de la rive dans un virage serré à droite, puis tourne à gauche dans le boisé. La rue du Corail débouche à droite.']},
    {id:'queens-bends-east',street:"Chemin Queen's Park",points:queensBends.slice().reverse(),
     en:['From Rue du Corail to the water','The road curves right through the trees. A sharp left brings you alongside the water.'],
     fr:['De la rue du Corail à la rive','La route tourne à droite dans le boisé. Un virage serré à gauche vous ramène au bord de l’eau.']},
    {id:'queens-island-east',street:"Chemin Queen's Park",points:queensIsland,
     en:['East to Rue Beaulac','This one-way stretch passes south of the island. Rue du Triathlon joins from the left where the two sides meet.'],
     fr:['Vers l’est jusqu’à la rue Beaulac','Ce tronçon à sens unique passe au sud de l’îlot. La rue du Triathlon débouche à gauche là où les deux chaussées se rejoignent.']},
    {id:'fraser-south',street:'Chemin Fraser',points:fraserSouth,
     en:['South from Rue Diane-Aldred','Two driveways open on your right. The second, at the school, lines up with a gap in the median. Fraser becomes a two-way road at the parking lot entrances.'],
     fr:['Vers le sud depuis la rue Diane-Aldred','Deux entrées se succèdent à droite. La deuxième, à l’école, fait face à une ouverture dans le terre-plein. La chaussée redevient à double sens aux entrées des stationnements.']},
    {id:'fraser-north',street:'Chemin Fraser',points:fraserNorth,
     en:['North to Rue Diane-Aldred','The median starts between the parking lots. An opening on your left lines up with the school driveway across Fraser. At Diane-Aldred, drivers turning right cross the sidewalk.'],
     fr:['Vers le nord jusqu’à la rue Diane-Aldred','Le terre-plein commence entre les stationnements. Une ouverture à gauche fait face à l’entrée de l’école de l’autre côté du chemin Fraser. À la rue Diane-Aldred, les véhicules qui tournent à droite traversent le trottoir.']},
    {id:'fogarty-north',street:'Chemin Fogarty',points:fogartySouth.slice().reverse(),
     en:['North from Chemin Saint-Thomas · Municipal limit 70 km/h','There’s one lane each way. Driveways open onto your right before the wooded stretch. Impasse Laurent-Turpin is on the right just beyond the trees.'],
     fr:['Vers le nord depuis le chemin Saint-Thomas · Limite municipale de 70 km/h','Il y a une voie par sens. Des entrées privées se succèdent à droite avant le boisé. L’impasse Laurent-Turpin se trouve à droite juste après le boisé.']},
    {id:'fogarty-south',street:'Chemin Fogarty',points:fogartySouth,
     en:['South to Chemin Saint-Thomas · Municipal limit 70 km/h','Fields line your right. Past the trees, driveways are on the left. Fogarty ends at a T where traffic on Saint-Thomas approaches from both sides.'],
     fr:['Vers le sud jusqu’au chemin Saint-Thomas · Limite municipale de 70 km/h','Les champs longent la route à droite. Après le boisé, les entrées privées sont à gauche. Au carrefour en T où se termine le chemin Fogarty, la circulation sur le chemin Saint-Thomas vient des deux côtés.']},
    {id:'atmosphere-ne',street:'Rue de l’Atmosphère',points:atmosphereMain,
     en:['From Rue du Firmament toward Rue de l’Équateur','The street narrows at the striped crossing by the playground on your right. The median starts farther along, at a driveway.'],
     fr:['De la rue du Firmament vers la rue de l’Équateur','La rue se rétrécit au passage à bandes près de l’aire de jeux à droite. Le terre-plein commence plus loin, à la hauteur d’une entrée.']},
    {id:'atmosphere-sw',street:'Rue de l’Atmosphère',points:atmosphereMain.slice().reverse(),
     en:['Toward Rue du Firmament','Driveways cross the sidewalk on your right. The curbs extend into the street at the striped crossing before Rue du Firmament.'],
     fr:['Vers la rue du Firmament','Des entrées privées traversent le trottoir à droite. Des avancées de trottoir rétrécissent la rue au passage à bandes avant la rue du Firmament.']},
    {id:'atmosphere-east',street:'Rue de l’Atmosphère',points:atmosphereEast,
     en:['Along the median toward Rue de l’Équateur','Two driveways on your right lead to the same parking lot. The second lines up with a break in the median just before Rue de l’Équateur.'],
     fr:['Le long du terre-plein vers la rue de l’Équateur','À droite, deux entrées desservent le même stationnement. La deuxième fait face à une ouverture du terre-plein juste avant la rue de l’Équateur.']},
    {id:'atmosphere-west',street:'Rue de l’Atmosphère',points:atmosphereWest,
     en:['From Rue de l’Équateur toward Rue du Firmament','A break in the median on your left faces a parking lot entrance. Beyond the island, both directions share one roadway.'],
     fr:['De la rue de l’Équateur vers la rue du Firmament','À gauche, une ouverture du terre-plein fait face à une entrée de stationnement. Après l’îlot, les deux sens de circulation se rejoignent sur la même chaussée.']},
    {id:'atmosphere-cross-nw',street:'Rue de l’Atmosphère',points:atmosphereCross,
     en:['Crossing from the playground side','The marked crossing spans both lanes without a centre island. The first lane carries traffic from Rue du Firmament, the second from Rue de l’Équateur.'],
     fr:['Traversée depuis le côté de l’aire de jeux','Le passage marqué traverse deux voies sans îlot central. La circulation vient d’abord de la rue du Firmament, puis de la rue de l’Équateur.']},
    {id:'atmosphere-cross-se',street:'Rue de l’Atmosphère',points:atmosphereCross.slice().reverse(),
     en:['Crossing toward the playground side','The marked crossing spans both lanes without a centre island. The first lane carries traffic from Rue de l’Équateur, the second from Rue du Firmament.'],
     fr:['Traversée vers le côté de l’aire de jeux','Le passage marqué traverse deux voies sans îlot central. La circulation vient d’abord de la rue de l’Équateur, puis de la rue du Firmament.']},
    {id:'riel-east',street:'Boulevard Riel',points:rielEast,
     en:['East to Rue de la Normandie · 50 km/h limit','The Riel/Alie bus stop is on your right just past Rue Alie. Driveways cross the sidewalk on that side as the road bends right.'],
     fr:['Vers la rue de la Normandie · Limite de 50 km/h','L’arrêt d’autobus Riel/Alie est à droite, juste après la rue Alie. Dans la courbe à droite, des entrées privées traversent le trottoir de ce côté.']},
    {id:'riel-west',street:'Boulevard Riel',points:rielWest,
     en:['West to Rue Alie · 50 km/h limit','Driveways line the right side. At Rue Alie, the stop line comes before the opening in the median. The marked crossing is just beyond the opening.'],
     fr:['Vers la rue Alie · Limite de 50 km/h','Des entrées privées se succèdent à droite. À la rue Alie, la ligne d’arrêt précède l’ouverture du terre-plein. Le passage marqué se trouve juste après cette ouverture.']},
    {id:'riel-cross-south',street:'Boulevard Riel',points:rielCrossing,
     en:['Crossing toward Rue Alie','The marked crossing is just west of Rue Alie. It crosses westbound traffic first, then eastbound traffic on the far side of the median.'],
     fr:['Traversée vers la rue Alie','Le passage marqué est juste à l’ouest de la rue Alie. Il traverse d’abord la chaussée vers l’ouest, puis celle vers l’est de l’autre côté du terre-plein.']},
    {id:'riel-cross-north',street:'Boulevard Riel',points:rielCrossing.slice().reverse(),
     en:['Crossing from Rue Alie','The marked crossing is just west of Rue Alie. It crosses eastbound traffic first, then westbound traffic on the far side of the median.'],
     fr:['Traversée depuis la rue Alie','Le passage marqué est juste à l’ouest de la rue Alie. Il traverse d’abord la chaussée vers l’est, puis celle vers l’ouest de l’autre côté du terre-plein.']},
    {id:'hautes-east',street:hautesStreet,points:hautesEast,
     en:['East to Rue de l’Arche · 50 km/h limit','The shared path is across the median and the westbound roadway, on your left. Beyond Rue de l’Arche the road loops back, while the path continues east.'],
     fr:['Vers la rue de l’Arche · Limite de 50 km/h','La piste polyvalente est à gauche, au-delà du terre-plein et de la chaussée en direction ouest. Après la rue de l’Arche, la rue fait une boucle et la piste continue vers l’est.']},
    {id:'hautes-west',street:hautesStreet,points:hautesWest,
     en:['West to Avenue de la Citadelle · 50 km/h limit','The shared path runs beside the road on your right. Vehicles turning right onto Avenue de la Citadelle cross the path.'],
     fr:['Vers l’avenue de la Citadelle · Limite de 50 km/h','La piste polyvalente longe la chaussée à droite. Les véhicules qui tournent à droite sur l’avenue de la Citadelle coupent la piste.']},
    {id:'hautes-path-east',street:hautesStreet,points:hautesPath,
     en:['Shared path toward Rue de l’Arche','The boulevard is on your right. A zebra crossing marks the route across Rue de l’Arche, where vehicles turn across the path.'],
     fr:['Piste vers la rue de l’Arche','Le boulevard est à droite. Un passage à bandes blanches traverse la rue de l’Arche. Les véhicules qui tournent croisent la piste.']},
    {id:'hautes-path-west',street:hautesStreet,points:hautesPath.slice().reverse(),
     en:['Shared path toward Avenue de la Citadelle','The boulevard is on your left. A footpath from the parking lot joins on your right before the two crossings at Avenue de la Citadelle.'],
     fr:['Piste vers l’avenue de la Citadelle','Le boulevard est à gauche. Un passage piétonnier venant du stationnement rejoint la piste à droite avant les deux traversées de l’avenue de la Citadelle.']},
    {id:'citadelle-cross-east',street:hautesStreet,points:citadelleCrossing,
     en:['Crossing Avenue de la Citadelle eastbound','The path crosses traffic heading toward the boulevard first. Across the island, it crosses traffic turning off the boulevard.'],
     fr:['Traversée de l’avenue de la Citadelle vers l’est','La piste croise d’abord les véhicules qui se dirigent vers le boulevard. Après l’îlot, elle croise ceux qui quittent le boulevard.']},
    {id:'citadelle-cross-west',street:hautesStreet,points:citadelleCrossing.slice().reverse(),
     en:['Crossing Avenue de la Citadelle westbound','The path crosses traffic turning off the boulevard first. Across the island, it crosses traffic heading toward the boulevard.'],
     fr:['Traversée de l’avenue de la Citadelle vers l’ouest','La piste croise d’abord les véhicules qui quittent le boulevard. Après l’îlot, elle croise ceux qui se dirigent vers le boulevard.']},
    ...vernonBlock(0,6,
      ['from-pink',['Leaving Chemin Pink','The first driveway is on the left, about 35 m past Chemin Pink. Entrances to businesses follow on both sides of the road.'],
       ['Depuis le chemin Pink','La première entrée est à gauche, environ 35 m après le chemin Pink. D’autres entrées commerciales se trouvent ensuite des deux côtés de la rue.']],
      ['to-pink',['Approaching Chemin Pink','Rue de Vernon ends at a T-junction. The shared path runs along the far side of Chemin Pink. Its access is slightly to your left.'],
       ['Vers le chemin Pink','La rue de Vernon se termine à une intersection en T. Le sentier polyvalent longe le côté opposé du chemin Pink. Son accès est légèrement à gauche.']]),
    ...vernonBlock(6,10,
      ['north',['Before the bend','Two driveways on the right are about 60 m apart. Just past them, the road crosses a stream.'],
       ['Avant la courbe','Deux entrées à droite sont espacées d’environ 60 m. Juste après, la rue franchit un ruisseau.']],
      ['south',['After the bend','Just past the stream, two driveways on the left are about 60 m apart.'],
       ['Après la courbe','Juste après le ruisseau, deux entrées à gauche sont espacées d’environ 60 m.']]),
    ...vernonBlock(10,28,
      ['west',['Left bend toward Chemin Vanier','Several entrances to businesses open onto the outside of the bend, on your right.'],
       ['Courbe à gauche vers le chemin Vanier','Plusieurs entrées commerciales donnent sur l’extérieur de la courbe, à droite.']],
      ['east',['Right bend toward Chemin Pink','Several entrances to businesses line the left side of the bend. A parking lot entrance is on your right as the road straightens.'],
       ['Courbe à droite vers le chemin Pink','Plusieurs entrées commerciales longent la courbe à gauche. Une entrée de stationnement se trouve à droite à la sortie de la courbe.']]),
    ...nobertBlock(0,7,
      ['from-end',['From the dead end · 40 km/h limit','The sidewalk is on the left. The footpath on the right leads to Rue des Dunes. OpenStreetMap shows steps about 64 m along it.'],
       ['Depuis l’impasse · Limite de 40 km/h','Le trottoir est à gauche. Le passage piétonnier à droite mène à la rue des Dunes. OpenStreetMap y indique un escalier après environ 64 m.']],
      ['to-end',['To the dead end · 40 km/h limit','Past the footpath to Rue des Dunes, Rue Nobert ends at the edge of a field. The sidewalk is on the right.'],
       ['Vers l’impasse · Limite de 40 km/h','Après le passage piétonnier vers la rue des Dunes, la rue Nobert se termine au bord d’un champ. Le trottoir est à droite.']]),
    ...nobertBlock(7,17,
      ['to-brosseau',['To Rue Brosseau · 40 km/h limit','The road bends left past residential driveways. On the left, the sidewalk crosses Rue Brosseau without painted lines.'],
       ['Vers la rue Brosseau · Limite de 40 km/h','La rue tourne à gauche devant plusieurs entrées résidentielles. À gauche, le trottoir traverse la rue Brosseau sans marquage au sol.']],
      ['to-footpath',['From Rue Brosseau · 40 km/h limit','The footpath on the left leads to Rue des Dunes. OpenStreetMap shows steps about 64 m along it. Rue Nobert curves right toward a dead end.'],
       ['Depuis la rue Brosseau · Limite de 40 km/h','Le passage piétonnier à gauche mène à la rue des Dunes. OpenStreetMap y indique un escalier après environ 64 m. La rue Nobert tourne à droite vers une impasse.']]),
    ...nobertBlock(17,20,
      ['to-sanctuaire',['To Rue Sanctuaire · 40 km/h limit','Rue Sanctuaire joins from the left about 80 m after Rue Brosseau. The sidewalk crosses that side street without painted lines.'],
       ['Vers la rue Sanctuaire · Limite de 40 km/h','La rue Sanctuaire débouche à gauche environ 80 m après la rue Brosseau. Le trottoir traverse la rue Sanctuaire sans marquage au sol.']],
      ['from-sanctuaire',['From Rue Sanctuaire · 40 km/h limit','About 80 m ahead, Rue Brosseau crosses Rue Nobert. The sidewalk runs along your right and crosses the side street.'],
       ['Depuis la rue Sanctuaire · Limite de 40 km/h','Environ 80 m plus loin, la rue Brosseau coupe la rue Nobert. Le trottoir à droite traverse la rue Brosseau.']]),
    ...nobertBlock(20,22,
      ['to-lacombe',['To Rue Lacombe · 40 km/h limit','The sidewalk on the left crosses Rue Lacombe at a marked crosswalk alongside Rue Nobert.'],
       ['Vers la rue Lacombe · Limite de 40 km/h','Le trottoir à gauche mène à un passage marqué au sol qui traverse la rue Lacombe le long de la rue Nobert.']],
      ['from-lacombe',['From Rue Lacombe · 40 km/h limit','The sidewalk continues on the right past driveways to Rue Sanctuaire. Its crossing there has no painted lines.'],
       ['Depuis la rue Lacombe · Limite de 40 km/h','Le trottoir continue à droite devant les entrées résidentielles jusqu’à la rue Sanctuaire. Aucune ligne ne marque cette traversée.']]),
    {id:'tache-from-raymond',street:tacheStreet,
     en:['East from Saint-Raymond · 50 km/h limit','Past the lights, the road narrows from three eastbound lanes to two near the bus stop on the right.'],
     fr:['Vers l’est depuis Saint-Raymond · Limite de 50 km/h','Après les feux, la chaussée passe de trois voies à deux vers l’est près de l’arrêt d’autobus à droite.'],
     points:[
       [-75.760415,45.417385],[-75.760204,45.417502],[-75.760054,45.417598],
       [-75.759942,45.417667],[-75.759769,45.417773],[-75.759302,45.418103]
     ]},
    {id:'tache-east',street:tacheStreet,
     en:['East to Rue des Orchidées · 50 km/h limit','The city reserves the right lane from 6 to 10 a.m. Monday to Friday. Check the signs. The short path near Moore Farm is across the boulevard on the left.'],
     fr:['Vers l’est jusqu’à la rue des Orchidées · Limite de 50 km/h','La Ville réserve la voie de droite de 6 h à 10 h du lundi au vendredi. Vérifiez les panneaux. La courte piste près de la ferme Moore est de l’autre côté du boulevard, à gauche.'],
     points:tacheWest.slice().reverse()},
    {id:'tache-west',street:tacheStreet,
     en:['West from Rue des Orchidées · 50 km/h limit','The city reserves the right lane from 3 to 7 p.m. Monday to Friday. Check the signs. On the right, the shared path turns away from the road at Moore Farm.'],
     fr:['Vers l’ouest depuis la rue des Orchidées · Limite de 50 km/h','La Ville réserve la voie de droite de 15 h à 19 h du lundi au vendredi. Vérifiez les panneaux. À droite, la piste polyvalente s’éloigne du boulevard à la ferme Moore.'],
     points:tacheWest},
    {id:'tache-to-raymond',street:tacheStreet,
     en:['West to Saint-Raymond · 50 km/h limit','Traffic turning right onto Boulevard Saint-Raymond branches off before the lights. The through lanes continue to the lights.'],
     fr:['Vers l’ouest jusqu’à Saint-Raymond · Limite de 50 km/h','La voie de virage à droite vers le boulevard Saint-Raymond se détache avant les feux. Les voies tout droit continuent jusqu’aux feux.'],
     points:[[-75.759302,45.418103],[-75.759757,45.417897],[-75.760451,45.417494]]},
    {id:'tache-turn',street:tacheStreet,
     en:['Right onto Boulevard Saint-Raymond','The turn crosses a marked crosswalk without signals, then merges with northbound traffic.'],
     fr:['À droite sur le boulevard Saint-Raymond','La bretelle traverse un passage pour piétons marqué au sol, sans feux, puis rejoint la circulation vers le nord.'],
     points:[
       [-75.759757,45.417897],[-75.760125,45.417732],[-75.760194,45.417710],
       [-75.760247,45.417706],[-75.760327,45.417712],[-75.760347,45.417724],
       [-75.760386,45.417742],[-75.760437,45.417780],[-75.760510,45.417863]
     ]},
    {id:'tache-path-east',street:tacheStreet,
     en:['Shared path to Rue des Orchidées','From Moore Farm, the paved path follows the north side of the boulevard to Rue des Orchidées. Watch for turning traffic at the crossing.'],
     fr:['Piste polyvalente vers la rue des Orchidées','Depuis la ferme Moore, la piste asphaltée longe le côté nord du boulevard jusqu’à la rue des Orchidées. À la traversée, surveillez les véhicules qui tournent.'],
     points:tachePath},
    {id:'tache-path-west',street:tacheStreet,
     en:['Shared path to Moore Farm','At Moore Farm the path turns right onto gravel. A sidewalk continues straight along the boulevard.'],
     fr:['Piste polyvalente vers la ferme Moore','À la ferme Moore, la piste tourne à droite et devient un sentier de gravier. Un trottoir continue tout droit le long du boulevard.'],
     points:tachePath.slice().reverse()},
    ...mainSection('7692',mainRoad.slice(0,5),
      [['To Rue de la Canipco · 40 km/h limit','The two-way path runs on the left. Just before Rue de la Canipco, a parking entrance crosses the path.'],
       ['Vers la rue de la Canipco · Limite de 40 km/h','La piste bidirectionnelle longe la rue à gauche. Juste avant la rue de la Canipco, une entrée de stationnement traverse la piste.']],
      [['To Rue Saint-André · 40 km/h limit','A parking entrance crosses the path on the right just past Rue de la Canipco. Rue Main meets Rue Saint-André at the south end.'],
       ['Vers la rue Saint-André · Limite de 40 km/h','Juste après la rue de la Canipco, une entrée de stationnement traverse la piste à droite. La rue Main rejoint la rue Saint-André au sud.']]),
    ...mainSection('7213',mainRoad.slice(4),
      [['To Rue James-Murray · 40 km/h limit','Just past Rue de la Canipco, a pedestrian crossing links the sidewalk on the right to the path on the left. Rue Main then curves left.'],
       ['Vers la rue James-Murray · Limite de 40 km/h','Juste après la rue de la Canipco, une traversée piétonne relie le trottoir à droite à la piste à gauche. La rue Main tourne ensuite vers la gauche.']],
      [['To Rue de la Canipco · 40 km/h limit','About 54 m after Rue James-Murray, a service road on the right crosses the path. A pedestrian crossing spans Rue Main just before Rue de la Canipco.'],
       ['Vers la rue de la Canipco · Limite de 40 km/h','Environ 54 m après la rue James-Murray, un accès de service à droite traverse la piste. Une traversée piétonne coupe la rue Main juste avant la rue de la Canipco.']]),
    ...mainSection('path-andre',mainPath.slice(0,6),
      [['West path toward Canipco','A parking entrance crosses this two-way path just before the pedestrian crossing at Rue Main. The city lists this section for clearing with the street.'],
       ['Piste ouest vers la Canipco','Une entrée de stationnement traverse cette piste bidirectionnelle juste avant la traversée piétonne de la rue Main. La Ville prévoit de déneiger ce tronçon avec la rue.']],
      [['West path toward Saint-André','A parking entrance crosses the path about 24 m past the pedestrian crossing. The path meets Rue Main at Rue Saint-André.'],
       ['Piste ouest vers Saint-André','Une entrée de stationnement traverse la piste environ 24 m après la traversée piétonne. La piste rejoint la rue Main à la hauteur de la rue Saint-André.']]),
    ...mainSection('path-james',mainPath.slice(5),
      [['West path toward James-Murray','The path curves left with Rue Main, then moves away from the traffic lanes. A service road crosses the path south of Rue James-Murray.'],
       ['Piste ouest vers James-Murray','La piste suit la courbe de la rue Main vers la gauche, puis s’écarte des voies de circulation. Un accès de service traverse la piste au sud de la rue James-Murray.']],
      [['West path toward Canipco','A service road crosses the path south of Rue James-Murray. The path then runs closer to the traffic lanes before the bend toward Rue de la Canipco.'],
       ['Piste ouest vers la Canipco','Un accès de service traverse la piste au sud de la rue James-Murray. La piste se rapproche ensuite des voies de circulation avant la courbe vers la rue de la Canipco.']]),
    {id:'saint-raymond-merge',street:'Boulevard Saint-Raymond',
     en:['North from Alexandre-Taché · 50 km/h limit','Just past the crosswalk, traffic from Boulevard Alexandre-Taché joins from the right.'],
     fr:['Vers le nord depuis Alexandre-Taché · Limite de 50 km/h','Juste après le passage pour piétons, les véhicules du boulevard Alexandre-Taché arrivent par la droite.'],
     points:[[-75.760451,45.417494],[-75.760465,45.417578],[-75.760510,45.417863]]},
    {id:'saint-raymond-narcisses',street:'Boulevard Saint-Raymond',
     en:['To Rue des Narcisses · 50 km/h limit','Rue des Narcisses meets the two northbound lanes on the right. The median continues past this junction.'],
     fr:['Vers la rue des Narcisses · Limite de 50 km/h','La rue des Narcisses débouche à droite des deux voies vers le nord. Le terre-plein se prolonge au-delà de cette intersection.'],
     points:[[-75.760510,45.417863],[-75.760682,45.419028]]},
    {id:'saint-raymond-chaput',street:'Boulevard Saint-Raymond',
     en:['To the Marcel-Chaput lights · 50 km/h limit','A left-turn lane opens beside the median before the lights. Rue du Château is on the right.'],
     fr:['Vers les feux de Marcel-Chaput · Limite de 50 km/h','Une voie de virage à gauche longe le terre-plein à l’approche des feux. La rue du Château est à droite.'],
     points:[[-75.760682,45.419028],[-75.760803,45.419919],[-75.760814,45.420005]]},
    {id:'saint-raymond-fork',street:'Boulevard Saint-Raymond',
     en:['South to the fork · 50 km/h limit','Ahead, two lanes turn left toward Alexandre-Taché and one curves right toward Chemin d’Aylmer. The multi-use path runs separately on the right.'],
     fr:['Vers la bifurcation au sud · Limite de 50 km/h','Plus loin, deux voies tournent à gauche vers Alexandre-Taché et une à droite vers le chemin d’Aylmer. La piste polyvalente est séparée de la chaussée, à droite.'],
     points:[
       [-75.760979,45.419994],[-75.760969,45.419909],[-75.760844,45.418981],
       [-75.760701,45.418006]
     ]},
    {id:'saint-raymond-left',street:'Boulevard Saint-Raymond',
     en:['Left toward Alexandre-Taché · 50 km/h limit','Both lanes on this branch turn left. A signalized crosswalk spans them just before the turn.'],
     fr:['À gauche vers Alexandre-Taché · Limite de 50 km/h','Les deux voies de cette branche tournent à gauche. Un passage pour piétons avec feux les traverse juste avant le virage.'],
     points:[
       [-75.760701,45.418006],[-75.760614,45.417597],[-75.760596,45.417529],
       [-75.760589,45.417513],[-75.760578,45.417488],[-75.760541,45.417446]
     ]},
    {id:'saint-raymond-right',street:'Boulevard Saint-Raymond',
     en:['Right toward Chemin d’Aylmer · 50 km/h limit','A crossing links the path to the traffic island across this single turn lane. The signals serve the crossing on the far side of the island.'],
     fr:['À droite vers le chemin d’Aylmer · Limite de 50 km/h','Un passage relie la piste à l’îlot en traversant cette voie de virage unique. Les feux desservent le passage de l’autre côté de l’îlot.'],
     points:[
       [-75.760701,45.418006],[-75.760703,45.417698],[-75.760702,45.417574],
       [-75.760716,45.417522],[-75.760743,45.417468],[-75.760787,45.417414],
       [-75.760841,45.417354],[-75.760913,45.417291],[-75.761166,45.417098]
     ]},
    {id:'saint-raymond-path-south',street:'Boulevard Saint-Raymond',
     en:['West path toward Alexandre-Taché','The two-way path reaches a right-turn lane. Across it is an island before the lights. The city lists the path for winter clearing.'],
     fr:['Piste ouest vers Alexandre-Taché','La piste bidirectionnelle mène à une voie de virage à droite. Un îlot se trouve de l’autre côté de cette voie, avant les feux. La Ville prévoit le déneigement de la piste.'],
     points:saintRaymondPath},
    {id:'saint-raymond-path-north',street:'Boulevard Saint-Raymond',
     en:['West path toward Marcel-Chaput','The two-way multi-use path reaches the lights at Rue Marcel-Chaput. It resumes across the street. The city lists this section for winter clearing.'],
     fr:['Piste ouest vers Marcel-Chaput','La piste polyvalente bidirectionnelle rejoint les feux de la rue Marcel-Chaput. Elle reprend de l’autre côté de la rue. La Ville prévoit le déneigement de ce tronçon.'],
     points:saintRaymondPath.slice().reverse()},
    ...frontBlock(6047,0,5,
      ['Symmes','The crosswalk spans Rue Front just past Rue Principale. A driveway opens on the right before Rue Symmes.',
       'Le passage pour piétons traverse la rue Front juste après la rue Principale. Une entrée de cour se trouve à droite avant la rue Symmes.'],
      ['Principale','There’s a stop before the crosswalk at Rue Principale. Across the intersection, Rue du Prince-de-Galles is about 20 m to the west.',
       'L’arrêt précède le passage pour piétons à la rue Principale. De l’autre côté, la rue du Prince-de-Galles débouche environ 20 m plus à l’ouest.']),
    ...frontBlock(1245,5,8,
      ['Cathcart','A driveway crosses the sidewalk on the left about halfway between Rue Symmes and Rue Cathcart.',
       'Une entrée de cour traverse le trottoir à gauche, environ à mi-chemin entre les rues Symmes et Cathcart.'],
      ['Symmes','A driveway crosses the sidewalk on the right about halfway between Rue Cathcart and Rue Symmes.',
       'Une entrée de cour traverse le trottoir à droite, environ à mi-chemin entre les rues Cathcart et Symmes.']),
    ...frontBlock(6011,8,9,
      ['du Couvent','Rue Cathcart is on the left, then Rue du Couvent is on the right about 49 m farther on.',
       'La rue Cathcart débouche à gauche, puis la rue du Couvent à droite environ 49 m plus loin.'],
      ['Cathcart','Rue du Couvent is on the left, then Rue Cathcart is on the right about 49 m farther on.',
       'La rue du Couvent débouche à gauche, puis la rue Cathcart à droite environ 49 m plus loin.']),
    ...frontBlock(5992,9,11,
      ['Harvey','Rue Harvey is on the left about 61 m past Rue du Couvent. The west sidewalk crosses Rue Harvey.',
       'La rue Harvey débouche à gauche environ 61 m après la rue du Couvent. Le trottoir du côté ouest traverse la rue Harvey.'],
      ['du Couvent','The sidewalk on the right crosses Rue Harvey. Rue du Couvent is on the left about 61 m farther on.',
       'Le trottoir à droite traverse la rue Harvey. La rue du Couvent débouche à gauche environ 61 m plus loin.']),
    ...frontBlock(5965,11,13,
      ['Derwin','On the left, the sidewalk crosses Rue Harvey, then Rue Derwin about 60 m farther on.',
       'À gauche, le trottoir traverse la rue Harvey, puis la rue Derwin environ 60 m plus loin.'],
      ['Harvey','On the right, the sidewalk crosses Rue Derwin, then Rue Harvey about 60 m farther on.',
       'À droite, le trottoir traverse la rue Derwin, puis la rue Harvey environ 60 m plus loin.']),
    {id:'maloney-ouest',street:'Boulevard Maloney Ouest',
      en:['Westbound · 70 km/h limit','The right-turn lane splits off before the lights at Boulevard de l’Hôpital.'],
      fr:['Vers l’ouest · Limite de 70 km/h','La voie de virage à droite se détache avant les feux du boulevard de l’Hôpital.'],
      // City roads 8211, 4226 and 5341. OSM 259942503 branches at 2654028289.
      points:[
        [-75.680798,45.481461],[-75.680931,45.481433],[-75.682197,45.48116],[-75.684754,45.480606],
        [-75.684877,45.480577],[-75.685403,45.480457],[-75.687159,45.480069],[-75.687434,45.480006],
        [-75.687571,45.479976],[-75.687681,45.47995],[-75.6886,45.479733],[-75.689419,45.479542],
        [-75.689801,45.479459],[-75.689939,45.479428],[-75.690867,45.479218],[-75.691063,45.479165],
        [-75.691803,45.478955],[-75.692203,45.478851],[-75.692576,45.478762],[-75.692675,45.478738]
      ]},
    {id:'bellehumeur',street:'Rue Bellehumeur',
      en:['Southbound · 50 km/h limit','Past the crosswalk, traffic from Maloney joins from the right.'],
      fr:['Vers le sud · Limite de 50 km/h','Après le passage pour piétons, les véhicules de Maloney arrivent par la droite.'],
      // City roads 5342, 11576 and 2611. Ramp 8202 joins at OSM node 1305918429.
      points:[
        [-75.692675,45.478738],[-75.692651,45.478625],[-75.692635,45.478563],[-75.692559,45.478269],
        [-75.69247,45.477953],[-75.692437,45.477821],[-75.692398,45.477632]
      ]},
    {id:'savane',street:'Chemin de la Savane',
      en:['Westbound · 50 km/h limit','The city maps a paved shoulder on the right. Saint-Antoine is on the left.'],
      fr:['Vers l’ouest · Limite de 50 km/h','La Ville indique un accotement asphalté à droite. Saint-Antoine est à gauche.'],
      // City road 11592 and shoulder 797. Stop before the Saint-Antoine turn.
      points:[[-75.698547,45.47413],[-75.698672,45.474121],[-75.700247,45.474018]]},
    {id:'saint-antoine',street:'Rue Saint-Antoine',
      en:['Southbound · 40 km/h limit','The city lists a 1.8 m bike lane. The stop line is just before Georges-Vanier.'],
      fr:['Vers le sud · Limite de 40 km/h','La Ville indique une bande cyclable de 1,8 m. La ligne d’arrêt précède la rue Georges-Vanier.'],
      // City roads 8286, 3419, 3463 and 3478, lanes 796 and 798. OSM stop 11603568971.
      // Start south of the Savane median and end at the Pointe-Gatineau crosswalk.
      points:[
        [-75.70022,45.473759],[-75.700201,45.473554],[-75.70018,45.47333],[-75.70017,45.473229],
        [-75.700148,45.472989],[-75.700127,45.472766],[-75.700112,45.472608],[-75.700082,45.472292],
        [-75.700052,45.471962],[-75.700013,45.471534],[-75.699976,45.471147],[-75.699938,45.470748],
        [-75.699922,45.470607],[-75.699907,45.470512],[-75.69989,45.470401],[-75.699874,45.470298],
        [-75.699862,45.470218],[-75.699853,45.470164],[-75.69984,45.470085],[-75.699783,45.46975],
        [-75.699739,45.469488],[-75.699707,45.469279],[-75.699682,45.469117],[-75.699606,45.468624],
        [-75.699511,45.468012],[-75.699484,45.467836],[-75.699447,45.467595],[-75.699442,45.46756],
        [-75.699388,45.467213],[-75.699348,45.466953]
      ]},
    {id:'saint-louis',street:'Rue Saint-Louis',
      en:['Westbound · 50 km/h limit','At Gréber, a marked crosswalk connects the north sidewalk to the traffic island.'],
      fr:['Vers l’ouest · Limite de 50 km/h','Au boulevard Gréber, un passage pour piétons relie le trottoir nord à l’îlot.'],
      // City roads 7454 and 4578. Stop before the Gréber median connector.
      points:[
        [-75.698844,45.461566],[-75.699071,45.461439],[-75.699221,45.461355],[-75.699258,45.461334],
        [-75.699334,45.461298],[-75.699403,45.461271],[-75.699481,45.46125],[-75.699562,45.461239],
        [-75.699647,45.461232],[-75.699695,45.461231],[-75.699778,45.461229]
      ]},
    {id:'gappe',street:'Boulevard de la Gappe',
      en:['2 westbound lanes · 50 km/h limit','The two-way path runs along the south side.'],
      fr:['2 voies vers l’ouest · Limite de 50 km/h','La piste bidirectionnelle longe le côté sud.'],
      // City roads 10062, 6782, 13575, 6881 and path 115.
      points:[
        [-75.684311,45.483731],[-75.684344,45.48373],[-75.68444,45.483724],[-75.684537,45.483708],
        [-75.684662,45.483677],[-75.684768,45.483632],[-75.684902,45.483564],[-75.685012,45.48349],
        [-75.685082,45.483436],[-75.685154,45.483382],[-75.685236,45.483313],[-75.686018,45.482662],
        [-75.686132,45.482567],[-75.686187,45.482532],[-75.68623,45.482503],[-75.686338,45.482449],
        [-75.68648,45.482388],[-75.686651,45.482338],[-75.686838,45.482305],[-75.687058,45.482285],
        [-75.687633,45.482253],[-75.687724,45.482249],[-75.687884,45.482196]
      ]},
    {id:'dussault',street:'Rue Dussault',
      en:['Eastbound · 50 km/h limit','At Laurier, the stop line comes before the crossing to the Voyageurs Pathway.'],
      fr:['Vers l’est · Limite de 50 km/h','À Laurier, la ligne d’arrêt précède la traversée vers le sentier des Voyageurs.'],
      // Champlain to Laurier only. City roads 4540 and 4555, OSM stop 12291984020.
      points:[
        [-75.710002,45.440626],[-75.709041,45.440542],[-75.708803,45.440519],
        [-75.708187,45.440463],[-75.708139,45.440457],[-75.708044,45.440449]
      ]},
    {id:'greber',street:'Boulevard Gréber',
      en:['3 southbound lanes · 50 km/h limit','The two-way path runs along the east side, across the northbound lanes.'],
      fr:['3 voies vers le sud · Limite de 50 km/h','La piste bidirectionnelle se trouve du côté est, au-delà des voies vers le nord.'],
      // City roads 5394, 5395 and path 286.
      points:[
        [-75.701133,45.478453],[-75.701145,45.478364],[-75.701144,45.478217],[-75.701145,45.47802],
        [-75.701143,45.47789]
      ]}
  ];
  function streetNotes(coords=[]){
    const notes=[];
    // Require the entire directed chain, including every interior point.
    for(let from=0;from<coords.length;from++){
      for(const note of streetsReviewed){
        const {points}=note;
        if(coords[from][0]!==points[0][0]||coords[from][1]!==points[0][1])continue;
        const to=from+points.length-1;
        if(to<coords.length&&points.every(([x,y],j)=>coords[from+j][0]===x&&coords[from+j][1]===y))
          notes.push({...note,from,to});
      }
    }
    return notes;
  }
  function build(route){
    const rows=route.streets || (route.steps||[]).map(s=>[s.meters,s.name]);
    const total=rows.reduce((sum,[m])=>sum+Math.max(0,m),0);
    const streets=[];
    let end=0;
    if(total>0 && Math.abs(total-route.meters)<Math.max(5,route.meters*.02)){
      for(const [m,label] of rows){
        if(!(m>0))continue;
        end+=m*route.meters/total;
        streets.push({end,label});
      }
    }
    const longest=route.infra.totals.map(()=>null);
    for(const s of route.infra.spans){
      if(s.meters>(longest[s.kind]?.meters??0))longest[s.kind]=s;
    }
    return {streets,longest,notes:streetNotes(route.coordinates)};
  }
  function locate(route,metres){
    const {spans,offsets}=route.infra;
    if(!spans.length)return null;
    const distance=Math.max(0,Math.min(route.meters,metres));
    // The boundary belongs to the next stretch, except at the destination.
    const span=spans.find(s=>offsets[s.to]>distance) || spans.at(-1);
    const street=route.profile.streets.find(s=>s.end>distance)||route.profile.streets.at(-1);
    let lo=span.from,hi=span.to;
    while(hi>lo+1){
      const mid=(lo+hi)>>1;
      if(offsets[mid]<=distance)lo=mid;else hi=mid;
    }
    const t=Math.min(1,Math.max(0,(distance-offsets[lo])/(offsets[hi]-offsets[lo]||1)));
    const a=route.coordinates[lo],b=route.coordinates[hi];
    const section=route.infra.sections?.find(s=>s.to>lo);
    const note=route.profile.notes.find(n=>lo>=n.from&&lo<n.to);
    return {distance,span,section,note,street:note?.street||street?.label||'',point:[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]};
  }
  function middle(route,span){return (route.infra.offsets[span.from]+route.infra.offsets[span.to])/2}
  // A prompt for inspection, not a ranking of safety or street conditions.
  // Never merge a crossing or unclassified edge into a known lane gap.
  function reviewPoint(route){
    const longest=route.profile.longest;
    const span=longest[2]||longest[3]||longest[4];
    return span?locate(route,middle(route,span)):null;
  }
  // Project only onto the span that received the click, including on parallel streets.
  function nearest(route,span,point){
    const offsets=route.infra.offsets, scale=Math.cos(point[1]*Math.PI/180);
    let nearest=Infinity,at=offsets[span.from];
    for(let i=span.from;i<span.to;i++){
      const a=route.coordinates[i],b=route.coordinates[i+1];
      const x=(point[0]-a[0])*scale,y=point[1]-a[1],dx=(b[0]-a[0])*scale,dy=b[1]-a[1];
      const t=Math.min(1,Math.max(0,(x*dx+y*dy)/(dx*dx+dy*dy||1)));
      const d=(x-t*dx)**2+(y-t*dy)**2;
      if(d<nearest){nearest=d;at=offsets[i]+(offsets[i+1]-offsets[i])*t}
    }
    // In route-colour mode the hit is one whole polyline without a stored length.
    const length=offsets[span.to]-offsets[span.from];
    return Math.min(at,offsets[span.to]-Math.min(.001,length/2));
  }
  // A continuous, directionally classified section can cover several street
  // names. Never rank the placeholder for an unknown section as evidence.
  // The stretch with the largest stress-plus-injury cost, and the one with
  // the highest cost per km. Unknown streets are a data gap, not a finding.
  function stressPoints(route){
    let total,worst;
    for(const section of route.infra.sections){
      if(!section.code)continue;
      const part=route.utility.parts[section.code];
      const here=part.levels?.find(l=>l.level===(section.level||0)&&(l.sub||0)===(section.sub||0))||part;
      const {quality}=here,rate=here.rate+(here.riskRate||0);
      if(quality==null||!rate)continue;
      const penalty=rate*section.meters/1000;
      const item={section,quality,rate,penalty};
      if(!total||penalty>total.penalty)total=item;
      if(!worst||rate>worst.rate||(rate===worst.rate&&penalty>worst.penalty))worst=item;
    }
    if(!total)return [];
    return (total===worst?[total]:[total,worst]).map(item=>{
      const at=middle(route,item.section);
      return {...item,at,street:locate(route,at).street};
    });
  }
  // Routes made only of unknown streets show an assumed score but never win.
  function scored(routes){
    return routes.filter(r=>r.utility.score!=null&&!r.utility.unmapped).sort((a,b)=>a.utility.cost-b.utility.cost);
  }
  // Compare with the least extra riding time for a shorter continuous mapped gap.
  // Never present missing evidence as a zero-length gap.
  function shorterGap(routes,fastest){
    if(!fastest||fastest.utility.score==null||fastest.utility.unmapped)return null;
    const gap=r=>r.profile.longest[2]?.meters??(r.infra.totals[4]===0?0:null);
    const alternatives=routes.filter(r=>r.utility.score!=null&&!r.utility.unmapped&&gap(r)!=null&&gap(r)<gap(fastest));
    return alternatives.sort((a,b)=>a.utility.minutes-b.utility.minutes||gap(a)-gap(b))[0]||null;
  }
  function comparison(routes){
    const eligible=routes.filter(r=>!r.utility.excluded);
    const quickest=eligible.reduce((best,r)=>!best||r.utility.minutes<best.utility.minutes?r:best,null);
    const ranked=scored(eligible);
    return {quickest,top:ranked.length>1&&ranked[1].utility.cost-ranked[0].utility.cost>=1?ranked[0]:null};
  }
  const hasStreetNote=id=>streetsReviewed.some(note=>note.id===id);
  return {build,locate,middle,nearest,reviewPoint,stressPoints,scored,shorterGap,comparison,hasStreetNote};
})();
if(typeof module!=='undefined')module.exports=VTProfile;
