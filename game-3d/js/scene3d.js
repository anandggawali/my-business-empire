// Realistic Open-World 3D City for MY BUSINESS EMPIRE
// Features procedural PBR textures, sculpted talking characters (lip-sync + gestures!),
// 4 competing shops, Car Showroom, driveable sports car, Stage 1-5 shop expansions,
// Golden Trophy Pedestal, GTA-style cinematic negotiation camera, Day/Night & Monsoon Rain!
import * as THREE from "./vendor/three.module.js";
import {
  createAsphaltTexture, createAwningTexture, createBrickTexture, createClockTexture,
  createGlassTowerTexture, createGrassTexture, createNameplateTexture,
  createPlazaMedallionTexture, createPremiumExpressTexture, createRoyalGrilleTexture,
  createSandstoneTexture, createSidewalkTexture, createSignTexture,
  createSkyDomeTexture, createSolarRoofTexture, createSolarVanSideTexture,
  createWheelDiscTexture,
} from "./textures.js";
import { animateRealisticCharacter, createRealisticCharacter, pulseCharacterMouth, setCharacterFacing, triggerCharacterGreeting } from "./characters.js";

// Bulletproof dual-direction canvas texture loader for all 6 exact vehicle cutouts!
// Never clones an unloaded texture (fixes invisible cars while driving!).
const VEHICLE_SPECS = {
  luxury_suv: {
    img: "./assets/vehicles/veh_luxury_suv.png?v=5.1", h: 2.30, asp: 313 / 199, halfLen: 1.95, rim: "#e8be66", spokes: 6,
    wheels: [ { u: 0.02, v: -0.25, rx: 0.088, ry: 0.145 }, { u: 0.42, v: -0.05, rx: 0.072, ry: 0.125 } ],
  },
  gold_sports: {
    img: "./assets/vehicles/veh_gold_sports.png?v=5.1", h: 1.85, asp: 304 / 162, halfLen: 1.80, rim: "#f5cf6e", spokes: 7,
    wheels: [ { u: 0.03, v: -0.24, rx: 0.092, ry: 0.165 }, { u: 0.40, v: -0.02, rx: 0.076, ry: 0.140 } ],
  },
  royal_sedan: {
    img: "./assets/vehicles/veh_royal_sedan.png?v=5.2", h: 2.15, asp: 312 / 178, halfLen: 1.98, rim: "#e8be66", spokes: 8,
    wheels: [ { u: -0.03, v: -0.30, rx: 0.068, ry: 0.125 }, { u: 0.35, v: -0.08, rx: 0.056, ry: 0.105 } ],
  },
  premium_express: {
    img: "./assets/vehicles/veh_premium_express.png?v=5.1", h: 2.65, asp: 293 / 232, halfLen: 2.00, rim: "#e8be66", spokes: 5,
    wheels: [ { u: 0.06, v: -0.28, rx: 0.078, ry: 0.110 }, { u: 0.38, v: -0.14, rx: 0.066, ry: 0.098 } ],
  },
  solar_ev_van: {
    img: "./assets/vehicles/veh_solar_ev_van.png?v=5.1", h: 2.50, asp: 307 / 222, halfLen: 2.00, rim: "#fde68a", spokes: 6,
    wheels: [ { u: -0.02, v: -0.29, rx: 0.085, ry: 0.125 } ],
  },
  royal_auto: {
    img: "./assets/vehicles/veh_royal_auto.png?v=5.1", h: 2.38, asp: 239 / 232, halfLen: 1.32, rim: "#e2e8f0", spokes: 6,
    wheels: [ { u: -0.34, v: -0.34, rx: 0.080, ry: 0.098 }, { u: 0.39, v: -0.22, rx: 0.084, ry: 0.102 } ],
  },
};

const VEHICLE_TEX_PAIRS = {};
const VEHICLE_SUBSCRIBERS = {};
const WHEEL_DISC_TEX_CACHE = {};

function getWheelDiscTex(rimHex, spokes) {
  const k = `${rimHex}_${spokes}`;
  if (!WHEEL_DISC_TEX_CACHE[k]) WHEEL_DISC_TEX_CACHE[k] = createWheelDiscTexture(rimHex, spokes);
  return WHEEL_DISC_TEX_CACHE[k];
}

function subscribeVehicleTex(type, sprite, getFacingRight) {
  const key = VEHICLE_SPECS[type] ? type : "gold_sports";
  if (VEHICLE_TEX_PAIRS[key]) {
    sprite.material.map = getFacingRight() ? VEHICLE_TEX_PAIRS[key].right : VEHICLE_TEX_PAIRS[key].left;
    sprite.material.needsUpdate = true;
    return;
  }
  if (!VEHICLE_SUBSCRIBERS[key]) {
    VEHICLE_SUBSCRIBERS[key] = [];
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const mk = (flip) => {
        const cv = document.createElement("canvas");
        cv.width = img.width; cv.height = img.height;
        const cx = cv.getContext("2d");
        if (flip) { cx.translate(img.width, 0); cx.scale(-1, 1); }
        cx.drawImage(img, 0, 0);
        const t = new THREE.CanvasTexture(cv);
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 4;
        return t;
      };
      const pair = { left: mk(false), right: mk(true) };
      VEHICLE_TEX_PAIRS[key] = pair;
      (VEHICLE_SUBSCRIBERS[key] || []).forEach(({ sp, fn }) => {
        sp.material.map = fn() ? pair.right : pair.left;
        sp.material.needsUpdate = true;
      });
      VEHICLE_SUBSCRIBERS[key] = [];
    };
    img.src = VEHICLE_SPECS[key].img;
  }
  VEHICLE_SUBSCRIBERS[key].push({ sp: sprite, fn: getFacingRight });
}

export const WORLD_PLOTS = [
  { id: "plot_west_plaza",  name: "West Market Corner",  x: -18, z: -12, askPrice: 2200, minPrice: 1750, traffic: "High Footfall", bonus: "+₹180/day" },
  { id: "plot_east_plaza",  name: "East Arcade Corner",  x:  18, z: -12, askPrice: 2500, minPrice: 2000, traffic: "Prime Arcade",  bonus: "+₹220/day" },
  { id: "plot_north_ave",   name: "North Boulevard Lot", x:   0, z: -26, askPrice: 3400, minPrice: 2700, traffic: "Skyline View",  bonus: "+₹280/day" },
  { id: "plot_south_west",  name: "Parkside West Plot",  x: -22, z:  24, askPrice: 2800, minPrice: 2250, traffic: "Family Zone",   bonus: "+₹240/day" },
  { id: "plot_south_east",  name: "Parkside East Plot",  x:  22, z:  24, askPrice: 3200, minPrice: 2600, traffic: "Showroom Row",  bonus: "+₹270/day" },
  { id: "plot_airport_hub", name: "Airport VIP Plaza",   x:  44, z:  -5, askPrice: 4800, minPrice: 3900, traffic: "Global Flyers", bonus: "+₹380/day" },
];

class BusinessCity3D {
  constructor(container) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.4, 300);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    container.appendChild(this.renderer.domElement);

    this.clock = new THREE.Clock();
    this.keys = {};
    this.joystickVec = { x: 0, z: 0 };
    this.walkTarget = null;
    this.orbitMode = true;
    this.talkMode = false;
    this.drivingMode = false;
    this.timeMode = 0; // 0 day, 1 sunset, 2 night
    this.rainEnabled = false;
    this.interactables = [];
    this.onBuildingClick = null;
    this.onMoveSync = null;
    this.lastSyncAt = 0;

    this.upgradeMeshes = {};
    this.stageMeshes = {};
    this.rivalMeshes = {};
    this.rivalLabels = {};
    this.peerMeshes = {};
    this.shopSigns = [];
    this.cars = [];
    this.clouds = [];
    this.nightLights = [];
    this.windowMats = [];

    this.customerMesh = null;
    this.customerState = "hidden";
    this.showroomCar = null;
    this.playerCar = null;
    this.trophyGroup = null;
    this.spinnerStar = null;
    this.mascotTail = null;
    this.skyDome = null;
    this.starsMesh = null;
    this.rainPoints = null;
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.groundMesh = null;

    this._buildLightsAndSky();
    this._buildOpenWorld();
    this._buildPlayerAvatar({ shirt: "#ff6b35", jacket: "#1e293b", skin: "#e0ac69", hair: "#1f1612", accessory: "cap" });
    this._buildPlayerCar();
    this._buildRainStarsClouds();
    this._bindEvents();
    this.applyTimeMode(0);
    this._animate();
  }

  _mat(color, rough = 0.72, metal = 0.05, map = null, emissive = 0x000000, emissiveIntensity = 0) {
    return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, map, emissive, emissiveIntensity });
  }

  _box(w, h, d, color, x, y, z, parent = this.scene, opts = {}) {
    const mat = this._mat(color, opts.rough ?? 0.74, opts.metal ?? 0.05, opts.map ?? null, opts.emissive ?? 0, opts.ei ?? 0);
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = opts.cast !== false;
    m.receiveShadow = opts.recv !== false;
    parent.add(m);
    return m;
  }

  _buildLightsAndSky() {
    this.hemi = new THREE.HemisphereLight(0xdff4ff, 0x5c8c42, 0.85);
    this.scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight(0xfff4d6, 2.0);
    this.sun.position.set(24, 38, 22);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.camera.near = 2;
    this.sun.shadow.camera.far = 130;
    const s = 42;
    this.sun.shadow.camera.left = -s; this.sun.shadow.camera.right = s;
    this.sun.shadow.camera.top = s; this.sun.shadow.camera.bottom = -s;
    this.scene.add(this.sun);

    const skyGeo = new THREE.SphereGeometry(180, 24, 16);
    this.skyMat = new THREE.MeshBasicMaterial({ map: createSkyDomeTexture(0), side: THREE.BackSide });
    this.skyDome = new THREE.Mesh(skyGeo, this.skyMat);
    this.scene.add(this.skyDome);

    this.scene.fog = new THREE.FogExp2(0x9dd8ff, 0.0082);
  }

  _buildOpenWorld() {
    this.droneMode = false;
    this.plotMeshes = {};
    this.builtPlotShops = {};
    this.helperMeshes = {};
    this.lastProximityKey = "";
    const grassTex = createGrassTexture(36, 36);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(360, 360), this._mat(0xffffff, 0.96, 0, grassTex));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);
    this.groundMesh = ground;

    // Distant realistic rolling hills / mountain ring around the huge expanded city
    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * Math.PI * 2;
      const dist = 122 + (i % 3) * 18;
      const r = 22 + (i % 4) * 8;
      const hill = new THREE.Mesh(
        new THREE.ConeGeometry(r, 16 + (i % 3) * 12, 7),
        this._mat(i % 2 === 0 ? 0x3b7a57 : 0x4b8f64, 0.98)
      );
      hill.position.set(Math.cos(ang) * dist, 6, Math.sin(ang) * dist);
      hill.scale.set(1.5, 1, 1.5);
      this.scene.add(hill);
    }

    // Sidewalk grand plaza (warm sunlit sandstone tiles + decorative stone curb!)
    const plazaTex = createSidewalkTexture(14, 10);
    this._box(36.4, 0.12, 18.2, 0xffffff, 0, 0.05, -2.2, this.scene, { map: plazaTex, cast: false });
    this._box(36.4, 0.14, 0.36, 0xc49a6c, 0, 0.07, 6.8, this.scene, { cast: false });
    this._box(36.4, 0.12, 12.2, 0xffffff, 0, 0.05, 18.8, this.scene, { map: plazaTex, cast: false });
    this._box(36.4, 0.14, 0.36, 0xc49a6c, 0, 0.07, 12.8, this.scene, { cast: false });

    // Signature inlaid Indian Mandala / Compass Stone Medallion in front of the hero plaza!
    const med = new THREE.Mesh(
      new THREE.CircleGeometry(3.5, 48),
      new THREE.MeshStandardMaterial({ map: createPlazaMedallionTexture(), transparent: true, roughness: 0.78 })
    );
    med.rotation.x = -Math.PI / 2;
    med.position.set(0, 0.118, 2.85);
    med.receiveShadow = true;
    this.scene.add(med);
    this.plazaMedallion = med;

    // Matching double concentric stone ring framing the south plaza fountain (Crawford / BKC feel)
    const fRing = new THREE.Mesh(
      new THREE.RingGeometry(3.4, 3.85, 40),
      this._mat(0xc49a6c, 0.85, 0.05)
    );
    fRing.rotation.x = -Math.PI / 2; fRing.position.set(0, 0.115, 18.8); this.scene.add(fRing);

    // Main boulevard + North Market Avenue + extended cross avenues (BIG explorable world!)
    const roadTexH = createAsphaltTexture(24, 1);
    const roadTexV = createAsphaltTexture(1, 18);
    this._box(230, 0.08, 7.6, 0xffffff, 0, 0.03, 9.2, this.scene, { map: roadTexH, cast: false });
    this._box(210, 0.08, 6.2, 0xffffff, 0, 0.03, -18.5, this.scene, { map: roadTexH, cast: false });
    this._box(7.0, 0.08, 175, 0xffffff, -26, 0.03, 0, this.scene, { map: roadTexV, cast: false });
    this._box(7.0, 0.08, 175, 0xffffff, 26, 0.03, 0, this.scene, { map: roadTexV, cast: false });
    for (let x = -90; x <= 90; x += 6) {
      this._box(2.4, 0.02, 0.2, 0xfde047, x, 0.085, -18.5, this.scene, { cast: false });
    }

    // Lane dashes + crosswalks (horizontal boulevard + vertical cross avenues)
    for (let x = -60; x <= 60; x += 5) {
      if (Math.abs(x + 21) > 4.2 && Math.abs(x - 22) > 4.2) {
        this._box(2.2, 0.02, 0.24, 0xfde047, x, 0.085, 9.2, this.scene, { cast: false });
      }
    }
    for (let z = -45; z <= 45; z += 5) {
      if (Math.abs(z - 9.2) > 4.6) {
        this._box(0.22, 0.02, 2.2, 0xfde047, -21, 0.085, z, this.scene, { cast: false });
        this._box(0.22, 0.02, 2.2, 0xfde047, 22, 0.085, z, this.scene, { cast: false });
      }
    }
    for (let i = -3; i <= 3; i++) {
      this._box(0.55, 0.02, 5.8, 0xf8fafc, i * 1.1, 0.085, 9.2, this.scene, { cast: false });
    }

    // === 1. YOUR HERO SHOP (CENTER) ===
    const myShop = this._buildHeroShop();
    myShop.position.set(0, 0, -5.2);
    myShop.userData = { panel: "shop" };
    this.scene.add(myShop);
    this.interactables.push(myShop);

    // === 2. RIVAL SHOP 1: VIKRAM'S TOY ZONE (WEST) ===
    const rival1 = this._buildCompetitorShop("TOY ZONE", "Vikram • Rival #1", "#1e3a8a", "#fef9ee", "#e8d2b0");
    rival1.position.set(-10.8, 0, -5.0);
    rival1.userData = { panel: "compete" };
    this.scene.add(rival1);
    this.interactables.push(rival1);
    this._spawnRivalNPC("rival_vikram", "Vikram", "#2563eb", "#1e3a8a", -10.8, -0.4, 0, "./assets/art/char_realestate_tycoon.jpg");

    // === 3. RIVAL SHOP 2: MEERA'S FUN MART (EAST) ===
    const rival2 = this._buildCompetitorShop("FUN MART", "Meera • Rival #2", "#0f766e", "#fef9ee", "#f2dcc0");
    rival2.position.set(10.8, 0, -5.0);
    rival2.userData = { panel: "compete" };
    this.scene.add(rival2);
    this.interactables.push(rival2);
    this._spawnRivalNPC("rival_meera", "Meera", "#10b981", "#065f46", 10.8, -0.4, 0, "./assets/art/char_marketing_director.jpg");

    // === 4. RIVAL SHOP 3: KABIR'S MEGA TOYS (SOUTH-WEST) ===
    const rival3 = this._buildCompetitorShop("MEGA TOYS", "Kabir • Rival #3", "#b45309", "#fef3c7", "#ecd4b4");
    rival3.position.set(-11.5, 0, 20.8);
    rival3.rotation.y = Math.PI;
    rival3.userData = { panel: "compete" };
    this.scene.add(rival3);
    this.interactables.push(rival3);
    this._spawnRivalNPC("rival_kabir", "Kabir", "#9333ea", "#581c87", -11.5, 16.0, Math.PI, "./assets/art/char_stock_analyst.jpg");

    // === 5. CITY MOTORS CAR SHOWROOM (SOUTH-EAST) ===
    const showroom = this._buildCarShowroom();
    showroom.position.set(11.5, 0, 20.8);
    showroom.rotation.y = Math.PI;
    showroom.userData = { panel: "rewards" };
    this.scene.add(showroom);
    this.interactables.push(showroom);

    // === 6. GRAND WHOLESALE SUPPLIER SUPERSTORE (FAR WEST — Walk or Drive Here!) ===
    const depot = this._buildWarehouse();
    depot.position.set(-38, 0, -5.5);
    depot.userData = { panel: "suppliers" };
    this.scene.add(depot);
    this.interactables.push(depot);
    this.wholesalePos = new THREE.Vector3(-38, 0, -1.2);
    this._spawnRivalNPC("npc_supplier", "Supplier Raj", "#0369a1", "#0f172a", -38, -0.5, 0, "./assets/art/char_finance_wizard.jpg");

    // === 7. EMPIRE AIRWAYS PRIVATE AIRPORT & BUSINESS JET (FAR EAST — Fly Between Old & New Shops!) ===
    this._buildAirport(52, -20);
    this.airportPos = new THREE.Vector3(52, 0, -16);

    // Distance pill & live 3D GPS route line / beacon (for real driving navigation!)
    this.navTarget = null;
    this.navGroup = new THREE.Group();
    const nMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.92 });
    const nGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    this.navLine = new THREE.Line(nGeo, nMat);
    this.navGroup.add(this.navLine);
    const nRing = new THREE.Mesh(
      new THREE.RingGeometry(1.4, 2.0, 28),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.92 })
    );
    nRing.rotation.x = -Math.PI / 2; nRing.position.y = 0.20;
    this.navRing = nRing;
    this.navGroup.add(nRing);
    const nArrow = new THREE.Mesh(
      new THREE.ConeGeometry(0.95, 2.2, 6),
      this._mat(0xfacc15, 0.2, 0.6, null, 0xf59e0b, 0.75)
    );
    nArrow.rotation.x = Math.PI; nArrow.position.y = 5.4;
    this.navArrow = nArrow;
    this.navGroup.add(nArrow);
    this.navGroup.visible = false;
    this.scene.add(this.navGroup);

    // 6 BUILDABLE EMPTY COMMERCIAL PLOTS (Tap in Drone View to Negotiate & Build Shops!)
    WORLD_PLOTS.forEach((p) => this._buildPlotMarker(p));

    // === 9. EMPIRE BANK & ACADEMY (EAST) ===
    const bank = this._buildBank();
    bank.position.set(35.5, 0, -5.5);
    bank.userData = { panel: "finances" };
    this.scene.add(bank);
    this.interactables.push(bank);

    const academy = this._buildCompetitorShop("ACADEMY", "Learn & Earn", "#4338ca", "#6366f1", "#e0e7ff");
    academy.position.set(35.5, 0, 17.5);
    academy.rotation.y = -Math.PI / 2;
    academy.userData = { panel: "academy" };
    this.scene.add(academy);
    this.interactables.push(academy);

    // === BACKGROUND CITY SKYLINE (REALISTIC GLASS TOWERS) ===
    const towers = [
      [-18, -22, 7, 16, 6, "#38bdf8"], [-5, -24, 9, 24, 7, "#60a5fa"], [8, -23, 8, 19, 7, "#818cf8"],
      [21, -21, 7, 14, 6, "#34d399"], [-32, -20, 8, 12, 7, "#fbbf24"], [35, -20, 8, 18, 7, "#f472b6"],
    ];
    towers.forEach(([x, z, w, h, d, tint]) => {
      const tex = createGlassTowerTexture(tint, 2, Math.max(2, Math.round(h / 5)));
      const mat = this._mat(0xffffff, 0.25, 0.55, tex, tint, 0.14);
      this.windowMats.push(mat);
      const t = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      t.position.set(x, h / 2, z);
      t.castShadow = true; t.receiveShadow = true;
      this.scene.add(t);
      this._box(w + 0.4, 0.7, d + 0.4, 0x0f172a, x, h + 0.35, z);
    });

    // Park Fountain (South Center)
    this._buildFountain(0, 18.8);

    // Heritage Street Lamps with Hanging Flower Baskets
    [[-16.5, 5.2], [-5.8, 5.2], [5.8, 5.2], [16.5, 5.2], [-16.5, 13.4], [16.5, 13.4]].forEach(([x, z]) => this._buildStreetLamp(x, z));

    // Warm overhead festival string lights & optional pennant bunting between plaza lamps
    this.stringLightsGroup = new THREE.Group();
    this._addFestoonLine(-16.5, 4.15, 5.2, -5.8, 4.15, 5.2, this.stringLightsGroup);
    this._addFestoonLine(5.8, 4.15, 5.2, 16.5, 4.15, 5.2, this.stringLightsGroup);
    this._addFestoonLine(-5.8, 4.35, 5.2, 5.8, 4.35, 5.2, this.stringLightsGroup);
    this.scene.add(this.stringLightsGroup);

    // Coastal Mumbai Palm Trees framing the open market plaza (Crawford / Linking Road / BKC!)
    [[-15.8, -4.5, 1.05], [15.8, -4.5, 1.08], [-5.6, -2.5, 0.85], [5.6, -2.5, 0.88], [-15.8, 17.5, 1.0], [15.8, 17.5, 1.02]].forEach(([x, z, sc]) => this._buildPalmTree(x, z, sc));

    // Lush Terracotta Planters neatly flanking shops & plaza corners
    [[-4.4, -2.0], [4.4, -2.0], [-7.2, -2.2], [7.2, -2.2], [-14.2, -2.2], [14.2, -2.2], [-5.8, 14.5], [5.8, 14.5]].forEach(([x, z]) => this._buildPlanter(x, z));

    // Charming Linking-Road / Market Cafe Umbrellas (kept clear of center walkway!)
    this._buildMarketUmbrella(-6.8, 2.8, 0x1d4ed8, 0xfacc15);
    this._buildMarketUmbrella(6.8, 2.8, 0x1d4ed8, 0xfacc15);

    // Background park trees
    [[-26, 4], [-26, 15], [26, 4], [26, 14], [-5, 22], [5, 22], [-34, 15], [34, -14], [-14, -14], [14, -14]].forEach(([x, z], i) => this._buildTree(x, z, 0.9 + (i % 3) * 0.22));

    // Real-time fleet showcasing ALL 6 exact Royal Navy, Gold & Cream vehicles!
    // Starting positions placed RIGHT across the visible plaza boulevard so posh cars appear immediately!
    this.vehicleHeadBeams = [];
    this.vehicleHeadMats = [];
    const spawnTraffic = (type, col, x, z, axis, dir, spd) => {
      const v = this._buildVehicle(type, col, x, z, axis, dir, spd);
      v.mesh.scale.setScalar(1.12);
      this.cars.push(v);
    };
    // Horizontal boulevard — eastbound (z=7.6)
    spawnTraffic("gold_sports", 0xd9be7a, -10.5, 7.6, "x", 1, 6.2);
    spawnTraffic("royal_sedan", 0x18294c, -1.5, 7.6, "x", 1, 5.2);
    spawnTraffic("premium_express", 0x1d416b, 9.5, 7.6, "x", 1, 4.7);
    // Horizontal boulevard — westbound (z=10.8)
    spawnTraffic("royal_auto", 0x181a1f, 11.5, 10.8, "x", -1, 4.5);
    spawnTraffic("luxury_suv", 0x25508a, 1.5, 10.8, "x", -1, 5.6);
    spawnTraffic("solar_ev_van", 0x3f918d, -10.0, 10.8, "x", -1, 5.1);
    // West vertical avenue (x=-26)
    spawnTraffic("luxury_suv", 0x25508a, -24.2, 22, "z", -1, 5.4);
    // East vertical avenue (x=26)
    spawnTraffic("royal_auto", 0x181a1f, 24.2, -18, "z", 1, 4.8);
    spawnTraffic("solar_ev_van", 0x3f918d, 27.8, 22, "z", -1, 5.0);
    // North Market Avenue (z=-18.5)
    spawnTraffic("premium_express", 0x1d416b, -12, -19.8, "x", 1, 5.2);
    spawnTraffic("royal_sedan", 0x18294c, 14, -17.2, "x", -1, 5.6);

    // Gleaming parked posh showcase vehicles flanking the open market plaza (clickable -> Royal Fleet Garage!)
    this.parkedShowcase = [];
    const park = (type, col, x, z, faceRight) => {
      const v = this._buildVehicle(type, col, x, z, "x", faceRight ? 1 : -1, 0);
      v.mesh.scale.setScalar(1.10);
      v.mesh.userData = { panel: "rewards" };
      this.interactables.push(v.mesh);
      this.parkedShowcase.push(v.mesh);
    };
    park("gold_sports", 0xd9be7a, -11.4, 4.4, true);
    park("royal_sedan", 0x18294c, 11.4, 4.4, false);
    park("premium_express", 0x1d416b, -15.6, 1.4, true);
  }

  _buildHeroShop() {
    const g = new THREE.Group();
    const stoneTex = createSandstoneTexture("#edd8b5", "#c9ab81", 3.5, 2.0);
    const brickTex = createBrickTexture("#c97c54", "#efe2cc", 2.5, 1.5);
    this.heroWallMat = this._mat(0xffffff, 0.86, 0.04, stoneTex);
    this.heroBrickTex = brickTex;
    this.heroStoneTex = stoneTex;

    // Main sunlit sandstone facade + raised plinth step
    this._box(7.8, 0.18, 5.8, 0xb59164, 0, 0.09, 0, g, { cast: false });
    const bodyMesh = new THREE.Mesh(new THREE.BoxGeometry(7.4, 4.5, 5.2), this.heroWallMat);
    bodyMesh.position.set(0, 2.34, 0); bodyMesh.castShadow = true; bodyMesh.receiveShadow = true; g.add(bodyMesh);

    // Heritage cornice roof + dark navy & gold trim band + rooftop balustrade parapet
    this._box(8.05, 0.34, 5.9, 0x0f172a, 0, 4.72, 0, g);
    this._box(7.9, 0.16, 5.75, 0xd99b26, 0, 4.5, 0, g, { metal: 0.45, rough: 0.32 });
    // Carved balustrade posts along roof edge (open center bay behind signboard!)
    for (let px = -3.4; px <= 3.4; px += 0.68) {
      if (Math.abs(px) > 3.05) this._box(0.14, 0.42, 0.14, 0xf2dfc0, px, 5.08, 2.75, g);
    }
    this._box(0.9, 0.12, 0.2, 0xd9b88c, -3.35, 5.32, 2.75, g);
    this._box(0.9, 0.12, 0.2, 0xd9b88c, 3.35, 5.32, 2.75, g);

    // Carved corner sandstone pilasters & entrance columns (Zaveri / Crawford arches!)
    [-3.55, -1.05, 1.05, 3.55].forEach((cx) => {
      this._box(0.36, 4.45, 0.32, 0xe5cca4, cx, 2.32, 2.66, g);
      this._box(0.46, 0.24, 0.42, 0xc49a6c, cx, 4.35, 2.66, g);
      this._box(0.48, 0.26, 0.44, 0xb59164, cx, 0.26, 2.66, g);
    });

    // Big crisp ornate Signboard (navy blue + gold frame + crest finials, clear of parapet & softly lit at night!)
    const signTex = createSignTexture("WONDER TOY SHOP", "YOUR EMPIRE HQ", "#0f172a", "#ffffff", "#fbbf24");
    const signFrame = this._box(6.15, 1.48, 0.30, 0xd99b26, 0, 5.65, 2.86, g, { metal: 0.5, rough: 0.28 });
    void signFrame;
    const signMat = this._mat(0xffffff, 0.5, 0.06, signTex, 0xfde68a, 0.28);
    signMat.emissiveMap = signTex;
    this.windowMats.push(signMat);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(5.8, 1.24, 0.34), signMat);
    sign.position.set(0, 5.65, 2.86);
    g.add(sign);
    this.shopSigns.push(sign);
    // Gold ornamental finial spheres on top of sign
    [-2.9, 0, 2.9].forEach((fx) => {
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), this._mat(0xfbbf24, 0.18, 0.85));
      f.position.set(fx, 6.48, 2.86); g.add(f);
    });

    // Sloped Royal-Blue & Cream Striped Awning with Gold Trim (Crawford / Linking Road signature!)
    this.heroAwningMat = this._mat(0xffffff, 0.72, 0.05, createAwningTexture("#1e3a8a", "#fef9ee", "#f59e0b"));
    const awning = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.12, 2.15), this.heroAwningMat);
    awning.position.set(0, 2.98, 3.45);
    awning.rotation.x = 0.30;
    awning.castShadow = true;
    g.add(awning);
    // Support dark-iron awning corner posts
    [-3.45, 3.45].forEach((ax) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 2.65, 8), this._mat(0x1e293b, 0.4, 0.7));
      post.position.set(ax, 1.38, 4.35); post.castShadow = true; g.add(post);
    });
    // Hanging brass awning front valance
    this._box(7.6, 0.22, 0.08, 0xf59e0b, 0, 2.58, 4.46, g, { cast: false });

    // Festive Marigold Garland draped under awning (Zaveri Bazaar & Chandni Chowk!)
    this.marigoldGroup = new THREE.Group();
    for (let s = 0; s < 3; s++) {
      const xStart = -3.3 + s * 2.2;
      for (let k = 0; k <= 8; k++) {
        const u = k / 8;
        const bx = xStart + u * 2.2;
        const by = 2.52 - Math.sin(u * Math.PI) * 0.34;
        const col = k % 2 === 0 ? 0xf97316 : 0xfacc15;
        const bead = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), this._mat(col, 0.75, 0.05, null, col, 0.22));
        bead.position.set(bx, by, 4.48);
        this.marigoldGroup.add(bead);
      }
    }
    g.add(this.marigoldGroup);

    // Pair of Glowing Hanging Brass Lanterns flanking the shopfront!
    [-3.2, -1.2, 1.2, 3.2].forEach((lx) => {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.35, 6), this._mat(0x1e293b));
      cord.position.set(lx, 2.48, 3.92); g.add(cord);
      const bulbMat = this._mat(0xfef08a, 0.2, 0.1, null, 0xf59e0b, 0.85);
      const lan = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.28, 6), bulbMat);
      lan.position.set(lx, 2.22, 3.92); g.add(lan);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.11, 6), this._mat(0x78350f, 0.35, 0.7));
      cap.position.set(lx, 2.38, 3.92); g.add(cap);
      if (Math.abs(lx) < 2) {
        const light = new THREE.PointLight(0xffb703, 0, 9);
        light.position.set(lx, 2.2, 4.1); g.add(light);
        this.nightLights.push({ light, bulbMat });
      }
    });

    // Warm Golden Display Windows with dark-wood frames & cross mullions
    const winMat = this._mat(0xfde68a, 0.14, 0.35, null, 0xf59e0b, 0.24);
    this.windowMats.push(winMat);
    [-2.25, 2.25].forEach((wx) => {
      this._box(2.15, 1.88, 0.14, 0x451a03, wx, 1.44, 2.60, g);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(1.92, 1.66, 0.16), winMat);
      pane.position.set(wx, 1.44, 2.62); g.add(pane);
      // wood cross mullions
      this._box(1.96, 0.08, 0.19, 0x78350f, wx, 1.44, 2.62, g);
      this._box(0.08, 1.70, 0.19, 0x78350f, wx, 1.44, 2.62, g);
    });
    // Framed Double Teak & Glass Entry Doors with brass handles
    this._box(1.75, 2.52, 0.16, 0x451a03, 0, 1.26, 2.60, g);
    this._box(0.72, 2.28, 0.18, 0x0c4a6e, -0.38, 1.20, 2.62, g, { rough: 0.14, metal: 0.45 });
    this._box(0.72, 2.28, 0.18, 0x0c4a6e, 0.38, 1.20, 2.62, g, { rough: 0.14, metal: 0.45 });
    this._box(0.05, 0.32, 0.08, 0xfbbf24, -0.09, 1.15, 2.74, g, { metal: 0.85, rough: 0.2 });
    this._box(0.05, 0.32, 0.08, 0xfbbf24, 0.09, 1.15, 2.74, g, { metal: 0.85, rough: 0.2 });
    // Deep royal-blue & gold welcome mat
    this._box(2.3, 0.05, 1.85, 0x1e3a8a, 0, 0.09, 3.62, g, { cast: false });
    this._box(2.05, 0.055, 1.6, 0xb91c1c, 0, 0.095, 3.62, g, { cast: false });

    // === ICONIC MARKET ROOFTOP LANDMARKS (Switched dynamically per Indian Market!) ===
    // 1. Crawford Market Gothic Heritage Clocktower Gable
    const ct = new THREE.Group();
    this._box(2.5, 2.9, 2.1, 0xe8d2b0, 0, 6.2, -1.2, ct);
    this._box(2.8, 0.28, 2.35, 0x1e3a8a, 0, 7.72, -1.2, ct);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(1.7, 2.4, 4), this._mat(0x1e3a8a, 0.35, 0.25));
    spire.rotation.y = Math.PI / 4; spire.position.set(0, 9.0, -1.2); spire.castShadow = true; ct.add(spire);
    const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.08, 0.85, 8), this._mat(0xfbbf24, 0.2, 0.85));
    finial.position.set(0, 10.45, -1.2); ct.add(finial);
    const clockFace = new THREE.Mesh(
      new THREE.CircleGeometry(0.76, 24),
      this._mat(0xffffff, 0.35, 0.1, createClockTexture(), 0xfef3c7, 0.28)
    );
    clockFace.position.set(0, 6.85, -0.12); ct.add(clockFace);
    g.add(ct);
    this.landmarkGroups = { clocktower: ct };

    // 2. Zaveri Bazaar / Chandni Chowk Twin Sandstone Chhatri Domes
    const ch = new THREE.Group();
    [-2.5, 2.5].forEach((dx) => {
      this._box(1.5, 0.25, 1.5, 0xd9b88c, dx, 5.45, -1.1, ch);
      for (const px of [-0.5, 0.5]) for (const pz of [-0.5, 0.5]) {
        const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.15, 8), this._mat(0xe8d2b0));
        pil.position.set(dx + px, 6.1, -1.1 + pz); ch.add(pil);
      }
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.78, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), this._mat(0xf2dfc0, 0.65));
      dome.position.set(dx, 6.65, -1.1); ch.add(dome);
      const top = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.42, 8), this._mat(0xfbbf24, 0.2, 0.9));
      top.position.set(dx, 7.55, -1.1); ch.add(top);
    });
    ch.visible = false; g.add(ch);
    this.landmarkGroups.chhatri = ch;

    // 3. BKC / Dalal Street Modern Corporate Glass Canopy + Greenery Hedge
    const mc = new THREE.Group();
    this._box(7.8, 0.35, 3.2, 0x0f172a, 0, 5.05, -0.6, mc, { metal: 0.6, rough: 0.22 });
    const gCan = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, 0.18, 2.6),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55, roughness: 0.08, metalness: 0.7 })
    );
    gCan.position.set(0, 5.3, -0.6); mc.add(gCan);
    this._box(6.8, 0.55, 0.75, 0x16a34a, 0, 5.2, 1.9, mc);
    mc.visible = false; g.add(mc);
    this.landmarkGroups.modern = mc;

    // === ALWAYS-VISIBLE 3D PRODUCT SHOWCASE COUNTER & CRAWFORD-STYLE SIDE CRATES ===
    this.shopProductMeshes = {};
    this._box(5.95, 0.56, 0.80, 0x78350f, 0, 0.28, 3.05, g);
    this._box(6.12, 0.10, 0.92, 0xd99b26, 0, 0.56, 3.05, g, { metal: 0.4, rough: 0.35 });
    // Decorative brass trim strip along counter front
    this._box(5.75, 0.07, 0.05, 0xfbbf24, 0, 0.32, 3.46, g, { metal: 0.75, rough: 0.25 });
    const prodSlots = [
      ["rc_car", -2.52, 0.72, 3.05],
      ["teddy_bear", -1.80, 0.78, 3.05],
      ["blocks_set", -1.10, 0.72, 3.05],
      ["puzzle_board", -0.42, 0.72, 3.05],
      ["mini_robot", 0.42, 0.82, 3.05],
      ["cricket_set", 1.10, 0.82, 3.05],
      ["art_kit", 1.80, 0.72, 3.05],
      ["color_pencils", 2.52, 0.74, 3.05],
    ];
    prodSlots.forEach(([pid, px, py, pz]) => {
      const m = this._make3DProduct(pid);
      m.position.set(px, py, pz);
      m.scale.setScalar(0.85);
      g.add(m);
      this.shopProductMeshes[pid] = m;
    });

    // Side market wooden display crates filled with bright goods (Crawford Market charm!)
    [[-4.08, 3.05, [0xf97316, 0xfacc15, 0xef4444]], [4.08, 3.05, [0x22c55e, 0xfacc15, 0xf97316]]].forEach(([cx, cz, cols]) => {
      this._box(0.82, 0.52, 0.72, 0x92400e, cx, 0.26, cz, g);
      cols.forEach((col, i) => {
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), this._mat(col, 0.55));
        orb.position.set(cx + (i - 1) * 0.21, 0.60, cz); g.add(orb);
      });
    });

    // === UNLOCKABLE STAGE 2: EXTENDED EAST WING ===
    const wing = new THREE.Group();
    this._box(3.4, 3.7, 4.4, 0xffffff, 5.3, 1.85, 0.2, wing, { map: brickTex });
    this._box(3.7, 0.42, 4.8, 0xff6b35, 5.3, 3.85, 0.2, wing);
    const wSign = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 0.65, 0.2),
      this._mat(0xffffff, 0.3, 0.1, createSignTexture("NEW WING", "STAGE 2", "#ff6b35", "#fff", "#fde047"))
    );
    wSign.position.set(5.3, 4.3, 2.4);
    wing.add(wSign);
    wing.visible = false;
    g.add(wing);
    this.stageMeshes[2] = wing;

    // === UNLOCKABLE STAGE 4: 2nd STORY / FLAGSHIP FLOOR ===
    const floor2 = new THREE.Group();
    this._box(6.8, 3.2, 4.8, 0xfef3c7, 0, 6.4, -0.2, floor2);
    this._box(7.2, 0.4, 5.2, 0xf59e0b, 0, 8.15, -0.2, floor2);
    const f2Win = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.4, 0.12), winMat);
    f2Win.position.set(0, 6.5, 2.25); floor2.add(f2Win);
    floor2.visible = false;
    g.add(floor2);
    this.stageMeshes[4] = floor2;

    // === UNLOCKABLE STAGE 5: GOLDEN TYCOON CROWN ===
    const crownStar = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.95, 0),
      this._mat(0xfacc15, 0.15, 0.85, null, 0xf59e0b, 0.55)
    );
    crownStar.position.set(0, 9.6, 0);
    crownStar.visible = false;
    g.add(crownStar);
    this.spinnerStar = crownStar;
    this.stageMeshes[5] = crownStar;

    // === 3D GOLDEN TROPHY PEDESTAL (Business King of the Day!) ===
    const ped = new THREE.Group();
    this._box(1.1, 0.9, 1.1, 0x1e293b, 0, 0.45, 0, ped, { rough: 0.3, metal: 0.5 });
    const cupMat = this._mat(0xfacc15, 0.12, 0.92, null, 0xfbbf24, 0.35);
    const cupBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.18, 16), cupMat);
    cupBase.position.y = 1.0; ped.add(cupBase);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.14, 0.42, 12), cupMat);
    stem.position.y = 1.28; ped.add(stem);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.18, 0.55, 18), cupMat);
    bowl.position.y = 1.65; ped.add(bowl);
    ped.position.set(-4.3, 0, 3.6);
    ped.visible = false;
    g.add(ped);
    this.trophyGroup = ped;

    // === REWARD 3D UPGRADES ===
    const shelf = new THREE.Group();
    this._box(1.9, 0.9, 0.65, 0x92400e, 0, 0.45, 0, shelf);
    this._box(0.36, 0.36, 0.36, 0xef4444, -0.55, 1.08, 0, shelf);
    this._box(0.36, 0.36, 0.36, 0x3b82f6, 0, 1.08, 0, shelf);
    this._box(0.36, 0.36, 0.36, 0x10b981, 0.55, 1.08, 0, shelf);
    shelf.position.set(-2.5, 0, 3.7); shelf.visible = false;
    g.add(shelf); this.upgradeMeshes["rew_display_shelf"] = shelf;

    const bike = new THREE.Group();
    const wGeo = new THREE.TorusGeometry(0.36, 0.08, 8, 16);
    const w1 = new THREE.Mesh(wGeo, this._mat(0x111827)); w1.position.set(-0.55, 0.4, 0); bike.add(w1);
    const w2 = new THREE.Mesh(wGeo, this._mat(0x111827)); w2.position.set(0.55, 0.4, 0); bike.add(w2);
    this._box(1.1, 0.12, 0.12, 0x22c55e, 0, 0.72, 0, bike);
    this._box(0.52, 0.46, 0.48, 0xff6b35, -0.45, 0.98, 0, bike);
    bike.position.set(3.2, 0, 3.8); bike.visible = false;
    g.add(bike); this.upgradeMeshes["rew_bicycle"] = bike;

    const led = new THREE.Mesh(
      new THREE.BoxGeometry(5.0, 0.35, 0.35),
      this._mat(0x22d3ee, 0.2, 0.2, null, 0x06b6d4, 1.8)
    );
    led.position.set(0, 4.48, 2.75); led.visible = false;
    g.add(led); this.upgradeMeshes["rew_shop_sign"] = led;

    const pup = new THREE.Group();
    this._box(0.55, 0.42, 0.75, 0xd97706, 0, 0.35, 0, pup);
    this._box(0.42, 0.42, 0.42, 0xf59e0b, 0, 0.65, 0.35, pup);
    this.mascotTail = this._box(0.12, 0.35, 0.12, 0xd97706, 0, 0.58, -0.42, pup);
    pup.position.set(1.8, 0, 3.7); pup.visible = false;
    g.add(pup); this.upgradeMeshes["rew_pet_pup"] = pup;

    return g;
  }

  _make3DProduct(productId) {
    const pg = new THREE.Group();
    if (productId === "rc_car") {
      this._box(0.56, 0.16, 0.30, 0xef4444, 0, 0.08, 0, pg, { rough: 0.25, metal: 0.6 });
      this._box(0.28, 0.12, 0.26, 0x1e293b, -0.04, 0.20, 0, pg);
      for (const wx of [-0.18, 0.18]) for (const wz of [-0.15, 0.15]) {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 10), this._mat(0x111827));
        w.rotation.x = Math.PI / 2; w.position.set(wx, 0.07, wz); pg.add(w);
      }
    } else if (productId === "teddy_bear") {
      const fur = this._mat(0xc27834, 0.9);
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), fur); body.position.y = 0.18; pg.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), fur); head.position.y = 0.42; pg.add(head);
      const earL = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), fur); earL.position.set(-0.1, 0.54, 0); pg.add(earL);
      const earR = earL.clone(); earR.position.x = 0.1; pg.add(earR);
      this._box(0.14, 0.05, 0.06, 0xdc2626, 0, 0.29, 0.14, pg); // red bow
    } else if (productId === "blocks_set") {
      this._box(0.22, 0.22, 0.22, 0xf59e0b, -0.12, 0.11, 0, pg);
      this._box(0.22, 0.22, 0.22, 0x3b82f6, 0.12, 0.11, 0, pg);
      this._box(0.22, 0.22, 0.22, 0x10b981, 0, 0.33, 0, pg);
    } else if (productId === "mini_robot") {
      this._box(0.32, 0.34, 0.22, 0x6366f1, 0, 0.24, 0, pg, { rough: 0.25, metal: 0.65 });
      this._box(0.24, 0.20, 0.20, 0x818cf8, 0, 0.52, 0, pg, { rough: 0.25, metal: 0.65 });
      this._box(0.06, 0.05, 0.04, 0x22d3ee, -0.06, 0.53, 0.11, pg, { emissive: 0x06b6d4, ei: 1.8 });
      this._box(0.06, 0.05, 0.04, 0x22d3ee, 0.06, 0.53, 0.11, pg, { emissive: 0x06b6d4, ei: 1.8 });
    } else if (productId === "cricket_set") {
      const bat = this._box(0.11, 0.52, 0.06, 0xe8c391, -0.08, 0.26, 0, pg); bat.rotation.z = 0.18;
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 12), this._mat(0xdc2626, 0.3));
      ball.position.set(0.16, 0.08, 0.06); pg.add(ball);
    } else if (productId === "art_kit") {
      this._box(0.44, 0.26, 0.20, 0xec4899, 0, 0.13, 0, pg);
      this._box(0.36, 0.08, 0.22, 0xfde047, 0, 0.22, 0, pg);
    } else if (productId === "puzzle_board") {
      this._box(0.46, 0.34, 0.08, 0x3b82f6, 0, 0.17, 0, pg);
      this._box(0.28, 0.18, 0.10, 0xfbbf24, 0, 0.17, 0, pg);
    } else {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.30, 12), this._mat(0x14b8a6));
      cup.position.y = 0.15; pg.add(cup);
      [[-0.05, 0xef4444], [0, 0xfacc15], [0.05, 0x3b82f6]].forEach(([ox, col]) => {
        const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.32, 8), this._mat(col));
        pen.position.set(ox, 0.34, 0); pg.add(pen);
      });
    }
    return pg;
  }

  _buildCompetitorShop(title, sub, awningHex, stripeB, wallColor) {
    const g = new THREE.Group();
    const stoneTex = createSandstoneTexture(wallColor, "#c4a77d", 3, 2);
    this._box(6.9, 0.16, 5.2, 0xb59164, 0, 0.08, 0, g, { cast: false });
    this._box(6.5, 4.05, 4.8, 0xffffff, 0, 2.1, 0, g, { map: stoneTex });
    this._box(7.1, 0.36, 5.4, 0x0f172a, 0, 4.28, 0, g);
    this._box(6.95, 0.14, 5.25, 0xd99b26, 0, 4.04, 0, g, { metal: 0.45, rough: 0.32 });
    // Corner sandstone pilasters
    [-3.15, 3.15].forEach((cx) => {
      this._box(0.32, 4.0, 0.28, 0xe5cca4, cx, 2.08, 2.42, g);
    });
    // Ornate Navy & Gold Signboard framed with gold
    this._box(5.3, 1.24, 0.24, 0xd99b26, 0, 5.02, 2.46, g, { metal: 0.5, rough: 0.28 });
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(5.0, 1.04, 0.28),
      this._mat(0xffffff, 0.45, 0.08, createSignTexture(title, sub, awningHex, "#fff", "#fde047"))
    );
    sign.position.set(0, 5.02, 2.46); g.add(sign);
    // Striped boutique awning matching reference market images!
    const awnMat = this._mat(0xffffff, 0.72, 0.05, createAwningTexture(awningHex, stripeB, "#f59e0b"));
    const awn = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.11, 1.75), awnMat);
    awn.position.set(0, 2.75, 3.05); awn.rotation.x = 0.28; awn.castShadow = true; g.add(awn);
    // Warm mullioned display windows
    const winMat = this._mat(0xfde68a, 0.15, 0.3, null, 0xf59e0b, 0.22);
    this.windowMats.push(winMat);
    [-1.85, 1.85].forEach((wx) => {
      this._box(1.75, 1.52, 0.12, 0x451a03, wx, 1.42, 2.40, g);
      const w = new THREE.Mesh(new THREE.BoxGeometry(1.56, 1.32, 0.14), winMat);
      w.position.set(wx, 1.42, 2.42); g.add(w);
      this._box(1.58, 0.07, 0.17, 0x78350f, wx, 1.42, 2.42, g);
      this._box(0.07, 1.34, 0.17, 0x78350f, wx, 1.42, 2.42, g);
    });
    // Wooden framed entry door + hanging brass lantern
    this._box(1.45, 2.22, 0.14, 0x451a03, 0, 1.15, 2.40, g);
    this._box(1.22, 2.02, 0.16, awningHex, 0, 1.1, 2.44, g, { rough: 0.22, metal: 0.35 });
    const lMat = this._mat(0xfef08a, 0.2, 0.1, null, 0xf59e0b, 0.75);
    const lan = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.24, 6), lMat);
    lan.position.set(0, 2.38, 2.86); g.add(lan);
    const lLight = new THREE.PointLight(0xffb703, 0, 7);
    lLight.position.set(0, 2.3, 3.0); g.add(lLight);
    this.nightLights.push({ light: lLight, bulbMat: lMat });
    // Mini wooden counter crate out front
    this._box(1.5, 0.48, 0.62, 0x92400e, -1.9, 0.24, 2.9, g);
    this._box(1.5, 0.48, 0.62, 0x92400e, 1.9, 0.24, 2.9, g);
    return g;
  }

  _buildCarShowroom() {
    const g = new THREE.Group();
    this._box(9.0, 4.2, 6.2, 0x0f172a, 0, 2.1, 0, g, { rough: 0.3, metal: 0.5 });
    const glass = new THREE.Mesh(
      new THREE.BoxGeometry(8.2, 3.2, 0.15),
      new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.38, roughness: 0.08, metalness: 0.6 })
    );
    glass.position.set(0, 1.8, 3.12); g.add(glass);
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 1.15, 0.25),
      this._mat(0xffffff, 0.3, 0.2, createSignTexture("CITY MOTORS", "SPORTS CARS & GIFTS", "#0f172a", "#fff", "#f43f5e"))
    );
    sign.position.set(0, 4.85, 3.0); g.add(sign);
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.6, 0.28, 24), this._mat(0x334155, 0.25, 0.7));
    pad.position.set(0, 0.14, 0.5); g.add(pad);
    this.showroomCar = this._buildVehicle("gold_sports", 0xd9be7a, 0, 0.28, "x", 1, 0, g);
    return g;
  }

  _buildWarehouse() {
    const g = new THREE.Group();
    this._box(7.8, 4.2, 5.6, 0xe2e8f0, 0, 2.1, 0, g);
    this._box(8.3, 0.55, 6.1, 0x0369a1, 0, 4.45, 0, g);
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(6.0, 1.1, 0.24),
      this._mat(0xffffff, 0.35, 0.1, createSignTexture("WHOLESALE HUB", "SUPPLIERS & BULK", "#0369a1", "#fff", "#fde047"))
    );
    sign.position.set(0, 5.2, 2.8); g.add(sign);
    this._box(3.2, 2.6, 0.14, 0xf59e0b, 0, 1.3, 2.82, g);
    return g;
  }

  _buildBank() {
    const g = new THREE.Group();
    this._box(7.4, 4.8, 5.4, 0xf8fafc, 0, 2.4, 0, g);
    this._box(8.0, 0.6, 6.0, 0x1e3a8a, 0, 5.05, 0, g);
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 1.1, 0.24),
      this._mat(0xffffff, 0.3, 0.2, createSignTexture("EMPIRE BANK", "P&L • INVESTMENTS", "#1e3a8a", "#fff", "#facc15"))
    );
    sign.position.set(0, 5.8, 2.7); g.add(sign);
    for (const x of [-2.4, -0.8, 0.8, 2.4]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 3.8, 12), this._mat(0xe2e8f0));
      col.position.set(x, 1.9, 2.85); col.castShadow = true; g.add(col);
    }
    return g;
  }

  _buildGlossyCar(color, x, z, dir, speed, parent = this.scene) {
    return this._buildVehicle("gold_sports", color, x, z, "x", dir, speed, parent);
  }

  _buildVehicle(type, color, x, z, axis = "x", dir = 1, speed = 5.5, parent = this.scene) {
    const key = VEHICLE_SPECS[type] ? type : "gold_sports";
    const spec = VEHICLE_SPECS[key];
    const g = new THREE.Group();
    const chassis = new THREE.Group();
    g.add(chassis);
    void color;

    if (!this.vehicleHeadBeams) this.vehicleHeadBeams = [];
    if (!this.vehicleHeadMats) this.vehicleHeadMats = [];
    if (!this.dustPuffs) this.dustPuffs = [];

    // Grounded soft oval road shadow under the real illustrated vehicle cutout
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(spec.halfLen * 0.94, 24),
      new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.34, depthWrite: false })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.scale.set(1.10, 0.44, 1);
    shadow.position.y = 0.05;
    g.add(shadow);

    // Pure transparent camera-facing sprite cutout using bulletproof dual-direction canvas textures!
    const facingRight = axis === "x" ? dir > 0 : dir < 0;
    const sw = spec.h * spec.asp;
    const sh = spec.h;
    const sprMat = new THREE.SpriteMaterial({
      transparent: true,
      alphaTest: 0.06,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(sprMat);
    sprite.scale.set(sw, sh, 1);
    sprite.position.y = sh * 0.47;
    sprite.renderOrder = 2;
    chassis.add(sprite);

    // Attach 60 FPS REAL rotating golden/silver alloy wheel-spoke sprites at exact hub coordinates!
    const wheelTex = getWheelDiscTex(spec.rim, spec.spokes);
    const wheelSpinners = [];
    (spec.wheels || []).forEach((wh) => {
      const wm = new THREE.SpriteMaterial({ map: wheelTex, transparent: true, depthWrite: false, opacity: 0.92 });
      const wsp = new THREE.Sprite(wm);
      const ww = sw * wh.rx * 1.95;
      const wht = sh * wh.ry * 1.95;
      wsp.scale.set(ww, wht, 1);
      wsp.position.set((facingRight ? -wh.u : wh.u) * sw, sh * 0.47 + wh.v * sh, 0.005);
      wsp.renderOrder = 4;
      chassis.add(wsp);
      wheelSpinners.push({ sprite: wsp, spec: wh });
    });

    const vObj = {
      mesh: g, chassis, sprite, shadow, beam: null, brakeDot: null,
      wheelSpinners, sw, sh,
      facingRight, type: key, axis, dir,
      baseSpeed: speed, curSpeed: speed, halfLen: spec.halfLen,
      wheels: [], frontWheels: [], brakeMat: null, headMat: null,
      hornBoost: 0, puffTimer: Math.random() * 0.25,
    };
    subscribeVehicleTex(key, sprite, () => vObj.facingRight);

    // Subtle glowing headlight beam cone (visible at Sunset/Night!) + brake flare dot (ONLY visible when braking!)
    const headMat = this._mat(0xfef9c3, 0.1, 0.1, null, 0xfef08a, 0.95);
    const brakeMat = this._mat(0x991b1b, 0.15, 0.1, null, 0xef4444, 0.55);
    this.vehicleHeadMats.push(headMat);
    vObj.headMat = headMat;
    vObj.brakeMat = brakeMat;

    const beam = new THREE.Mesh(
      new THREE.ConeGeometry(1.15, 4.2, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })
    );
    beam.rotation.z = Math.PI / 2;
    beam.scale.set(0.32, 1, 1);
    beam.position.set(facingRight ? sw * 0.45 + 1.8 : -(sw * 0.45 + 1.8), 0.35, 0);
    beam.rotation.y = facingRight ? 0 : Math.PI;
    beam.visible = this.timeMode > 0;
    g.add(beam);
    vObj.beam = beam;
    this.vehicleHeadBeams.push(beam);

    const brakeDot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.10, 0.08), brakeMat);
    brakeDot.position.set(facingRight ? -sw * 0.40 : sw * 0.40, 0.72, -0.05);
    brakeDot.visible = false; // Subtle rear brake flare tucked cleanly against the car when stopping!
    g.add(brakeDot);
    vObj.brakeDot = brakeDot;

    g.position.set(x, parent === this.scene ? 0 : z, parent === this.scene ? z : 0);
    parent.add(g);
    return vObj;
  }

  _setVehicleFacing(vObj, faceRight) {
    if (!vObj || vObj.facingRight === faceRight) return;
    vObj.facingRight = faceRight;
    const pair = VEHICLE_TEX_PAIRS[vObj.type];
    if (pair && vObj.sprite) {
      vObj.sprite.material.map = faceRight ? pair.right : pair.left;
      vObj.sprite.material.needsUpdate = true;
    }
    const sw = vObj.sw || 3.2;
    (vObj.wheelSpinners || []).forEach(({ sprite, spec }) => {
      sprite.position.x = (faceRight ? -spec.u : spec.u) * sw;
    });
    if (vObj.beam) {
      vObj.beam.position.x = faceRight ? sw * 0.45 + 1.8 : -(sw * 0.45 + 1.8);
      vObj.beam.rotation.y = faceRight ? 0 : Math.PI;
    }
    if (vObj.brakeDot) vObj.brakeDot.position.x = faceRight ? -sw * 0.42 : sw * 0.42;
  }

  _spawnDustPuff(x, z, facingRight, offsetX = 1.4) {
    if (!this.dustPuffs || this.dustPuffs.length > 28) return;
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 6, 6),
      new THREE.MeshBasicMaterial({ color: 0xfef9ee, transparent: true, opacity: 0.48, depthWrite: false })
    );
    m.position.set(x + (facingRight ? -offsetX : offsetX), 0.28, z + (Math.random() - 0.5) * 0.35);
    this.scene.add(m);
    this.dustPuffs.push({ mesh: m, age: 0, vx: (facingRight ? -1 : 1) * (1.2 + Math.random() * 0.8), vy: 0.55 + Math.random() * 0.35 });
  }

  _buildAirport(x, z) {
    const g = new THREE.Group();
    // Asphalt runway + yellow center dashes
    this._box(24, 0.08, 7.2, 0x1e293b, 0, 0.04, 0, g, { cast: false });
    for (let rx = -9; rx <= 9; rx += 4) this._box(2.0, 0.02, 0.25, 0xfacc15, rx, 0.09, 0, g, { cast: false });
    // Terminal building & control tower
    this._box(8.5, 3.6, 4.4, 0xe2e8f0, -3.5, 1.8, -5.8, g);
    this._box(8.9, 0.4, 4.8, 0x0f172a, -3.5, 3.8, -5.8, g);
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 1.15, 0.24),
      this._mat(0xffffff, 0.4, 0.1, createSignTexture("EMPIRE AIRWAYS", "FLY TO YOUR SHOPS", "#0f172a", "#fff", "#38bdf8"))
    );
    sign.position.set(-3.5, 4.6, -3.5); g.add(sign);
    // Gleaming White & Gold Private Business Jet parked on runway!
    const jet = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.56, 7.2, 16), this._mat(0xf8fafc, 0.18, 0.45));
    body.rotation.z = Math.PI / 2; body.position.y = 1.4; body.castShadow = true; jet.add(body);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.8, 16), this._mat(0xe8be66, 0.2, 0.8));
    nose.rotation.z = -Math.PI / 2; nose.position.set(4.5, 1.4, 0); jet.add(nose);
    // Swept navy-trimmed wings + tail fin
    this._box(2.2, 0.14, 8.6, 0x1e3a8a, 0.2, 1.25, 0, jet);
    this._box(1.5, 1.9, 0.18, 0x1e3a8a, -2.9, 2.35, 0, jet);
    this._box(1.1, 0.12, 3.4, 0xe8be66, -3.1, 1.85, 0, jet);
    jet.position.set(3.2, 0, 0);
    g.add(jet);
    // Helipad ring
    const pad = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.7, 28), new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide }));
    pad.rotation.x = -Math.PI / 2; pad.position.set(-7.5, 0.10, 4.8); g.add(pad);
    g.position.set(x, 0, z);
    g.userData = { panel: "airport" };
    this.scene.add(g);
    this.interactables.push(g);
  }

  _buildPlotMarker(plot) {
    const g = new THREE.Group();
    // Glowing empty commercial plot outline
    this._box(7.8, 0.08, 6.2, 0xdcfce7, 0, 0.06, 0, g, { cast: false });
    const borderMat = this._mat(0x22c55e, 0.3, 0.2, null, 0x22c55e, 0.65);
    this._box(8.1, 0.16, 0.28, 0x22c55e, 0, 0.12, -3.1, g, { cast: false });
    this._box(8.1, 0.16, 0.28, 0x22c55e, 0, 0.12,  3.1, g, { cast: false });
    this._box(0.28, 0.16, 6.2, 0x22c55e, -3.95, 0.12, 0, g, { cast: false });
    this._box(0.28, 0.16, 6.2, 0x22c55e,  3.95, 0.12, 0, g, { cast: false });
    void borderMat;
    // Tall FOR SALE signpost visible clearly from Drone View!
    this._box(0.18, 2.8, 0.18, 0x78350f, 0, 1.4, 0, g);
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(4.8, 1.55, 0.22),
      this._mat(0xffffff, 0.4, 0.1, createSignTexture("FOR SALE", `₹${plot.askPrice} • ${plot.name.split(" ")[0]}`, "#14532d", "#fff", "#fde047"))
    );
    sign.position.set(0, 3.15, 0);
    g.add(sign);
    // Pulsing floating golden beacon ring for Drone View
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.1, 1.55, 24),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
    );
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.22; g.add(ring);
    g.userData = { plotId: plot.id, panel: `plot:${plot.id}`, ring };
    g.position.set(plot.x, 0, plot.z);
    this.scene.add(g);
    this.plotMeshes[plot.id] = g;
    this.interactables.push(g);
  }

  buildShopOnPlot(plotId, designId = "heritage", shopName = "MY NEW SHOP", bizLabel = "NEW BRANCH") {
    const plot = WORLD_PLOTS.find((p) => p.id === plotId);
    if (!plot) return;
    if (this.plotMeshes[plotId]) this.plotMeshes[plotId].visible = false;
    if (this.builtPlotShops[plotId]) {
      this.scene.remove(this.builtPlotShops[plotId]);
    }
    const styles = {
      heritage: { wall: "#edd8b5", awnA: "#1e3a8a", awnB: "#fef9ee", roof: 0x0f172a, trim: 0xd99b26 },
      modern:   { wall: "#e0f2fe", awnA: "#0284c7", awnB: "#ffffff", roof: 0x0f172a, trim: 0x38bdf8 },
      luxury:   { wall: "#fef3c7", awnA: "#181a1f", awnB: "#e8be66", roof: 0x181a1f, trim: 0xfbbf24 },
      megamart: { wall: "#fce7f3", awnA: "#be185d", awnB: "#fef9ee", roof: 0x831843, trim: 0xf59e0b },
    };
    const st = styles[designId] || styles.heritage;
    const shop = this._buildCompetitorShop(shopName.toUpperCase().slice(0, 14), bizLabel, st.awnA, st.awnB, st.wall);
    shop.position.set(plot.x, 0, plot.z);
    shop.userData = { panel: "myshops", plotId };
    this.scene.add(shop);
    this.builtPlotShops[plotId] = shop;
    this.interactables.push(shop);
  }

  spawnHelperAtShop(shopKey, name = "Helper", wage = 180, x = 2.8, z = 1.6, avatarId = "finance_wizard") {
    if (this.helperMeshes[shopKey]) this.scene.remove(this.helperMeshes[shopKey]);
    const av = window.MBE_WORLD_DATA ? window.MBE_WORLD_DATA.getAvatar(avatarId) : null;
    const npc = createRealisticCharacter({
      shirt: "#16a34a", accent: "#16a34a", avatarId, img: av?.img || "./assets/art/char_finance_wizard.jpg",
    });
    npc.position.set(x, 0, z);
    const lbl = new THREE.Sprite(new THREE.SpriteMaterial({
      map: createNameplateTexture(`👷 ${name}`, `Helper • ₹${wage}/day`, false, "#16a34a"),
      transparent: true,
    }));
    lbl.scale.set(2.9, 0.85, 1); lbl.position.set(0, 2.85, 0); npc.add(lbl);
    this.scene.add(npc);
    this.helperMeshes[shopKey] = npc;
  }

  setDroneMode(flag) {
    this.droneMode = Boolean(flag);
    if (this.droneMode) {
      this.drivingMode = false;
      if (window.MBE_AUDIO?.updateEngine) window.MBE_AUDIO.updateEngine(0, null, false);
    }
    return this.droneMode;
  }

  teleportTo(x, z) {
    const actor = this.drivingMode ? this.playerCar : this.playerMesh;
    if (actor) {
      actor.position.set(x, 0, z);
      this.walkTarget = null;
    }
    this.droneMode = false;
  }

  setNavTarget(x, z, label = "Shop", autoDrive = true) {
    this.navTarget = { x: Number(x), z: Number(z), label };
    this.droneMode = false;
    if (this.navGroup) {
      this.navGroup.visible = true;
      this.navRing.position.set(this.navTarget.x, 0.20, this.navTarget.z);
      this.navArrow.position.set(this.navTarget.x, 5.4, this.navTarget.z);
    }
    if (autoDrive && !this.drivingMode) {
      this.ownsCar = true;
      if (this.playerCar) this.playerCar.visible = true;
      this.setDriving(true);
    }
  }

  clearNavTarget() {
    this.navTarget = null;
    if (this.navGroup) this.navGroup.visible = false;
    if (this.onNavUpdate) this.onNavUpdate(null);
  }

  _buildPlayerCar(vehicleType = "gold_sports") {
    const prevPos = this.playerCar ? this.playerCar.position.clone() : new THREE.Vector3(4.4, 0, 3.6);
    const prevRot = this.playerCar ? this.playerCar.rotation.y : 0;
    const wasVis = this.playerCar ? this.playerCar.visible : false;
    if (this.playerCar) this.scene.remove(this.playerCar);
    this.activeVehicleType = vehicleType;
    this.playerCarObj = this._buildVehicle(vehicleType, 0xd9be7a, prevPos.x, prevPos.z, "x", 1, 0);
    // Add bright golden halo ring lifted cleanly ABOVE raised sandstone plaza tiles (y=0.14)!
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.75, 2.08, 32),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
    );
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.145; ring.renderOrder = 1;
    this.playerCarObj.mesh.add(ring);
    this.playerCarObj.mesh.rotation.y = prevRot;
    this.playerCarObj.mesh.visible = wasVis;
    this.playerCar = this.playerCarObj.mesh;
    this.carSpeed = 0;
  }

  setPlayerVehicle(vehicleType) {
    this._buildPlayerCar(vehicleType);
    if (this.ownsCar || this.drivingMode) this.playerCar.visible = true;
    return this.activeVehicleType;
  }

  honkHorn() {
    const vType = this.drivingMode ? (this.activeVehicleType || "gold_sports") : "gold_sports";
    if (window.MBE_AUDIO?.playHorn) window.MBE_AUDIO.playHorn(vType);
    const origin = this.drivingMode ? this.playerCar.position : (this.playerMesh ? this.playerMesh.position : new THREE.Vector3());
    // Expanding golden sound-wave ring around the horn source
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.6, 0.9, 28),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(origin.x, 0.35, origin.z);
    this.scene.add(ring);
    let age = 0;
    const step = () => {
      age += 0.05;
      ring.scale.setScalar(1 + age * 10);
      ring.material.opacity = Math.max(0, 0.9 - age * 1.6);
      if (age < 0.6) requestAnimationFrame(step);
      else { this.scene.remove(ring); ring.geometry.dispose(); ring.material.dispose(); }
    };
    requestAnimationFrame(step);
    // Gently nudge nearby traffic to move along!
    this.cars.forEach((c) => {
      if (c.mesh.position.distanceTo(origin) < 16) c.hornBoost = 1.6;
    });
  }

  _buildFountain(x, z) {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.55, 24), this._mat(0xe2e8f0, 0.4));
    base.position.set(x, 0.28, z); base.receiveShadow = true; this.scene.add(base);
    const water = new THREE.Mesh(new THREE.CylinderGeometry(2.25, 2.25, 0.32, 24), this._mat(0x38bdf8, 0.12, 0.3, null, 0x0ea5e9, 0.15));
    water.position.set(x, 0.45, z); this.scene.add(water);
    const spout = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.8, 14), this._mat(0xe0f2fe, 0.1, 0.1, null, 0x7dd3fc, 0.25));
    spout.position.set(x, 1.35, z); this.scene.add(spout);
  }

  _buildTree(x, z, scale = 1) {
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 1.8, 8), this._mat(0x6b4226, 0.9));
    trunk.position.y = 0.9; trunk.castShadow = true; g.add(trunk);
    const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.25, 1), this._mat(0x1f8a4c, 0.9));
    c1.position.y = 2.4; c1.castShadow = true; g.add(c1);
    const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.88, 1), this._mat(0x2eb85c, 0.88));
    c2.position.set(0.35, 3.2, 0.15); c2.castShadow = true; g.add(c2);
    g.scale.setScalar(scale); g.position.set(x, 0, z); this.scene.add(g);
  }

  _buildStreetLamp(x, z) {
    const g = new THREE.Group();
    const iron = this._mat(0x1e293b, 0.4, 0.72);
    // Decorative heritage base + tapered iron column
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 0.55, 8), iron);
    base.position.y = 0.28; g.add(base);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.11, 4.15, 8), iron);
    pole.position.y = 2.25; pole.castShadow = true; g.add(pole);
    // Cross-arm for hanging flower baskets (BKC / Dalal / Linking Road charm!)
    this._box(1.2, 0.06, 0.06, 0x1e293b, 0, 3.35, 0, g);
    [-0.52, 0.52].forEach((bx) => {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.10, 0.18, 8), this._mat(0xb45309, 0.8));
      pot.position.set(bx, 3.12, 0); g.add(pot);
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.19, 0), this._mat(0x22c55e, 0.85));
      bush.position.set(bx, 3.28, 0); g.add(bush);
    });
    // Heritage lantern cap & warm glowing glass globe
    const bulbMat = this._mat(0xfef08a, 0.2, 0.1, null, 0xfbbf24, 0.35);
    const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.42, 6), bulbMat);
    bulb.position.y = 4.38; g.add(bulb);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.30, 0.22, 6), iron);
    cap.position.y = 4.68; g.add(cap);
    const light = new THREE.PointLight(0xffd166, 0, 15);
    light.position.y = 4.15; g.add(light);
    this.nightLights.push({ light, bulbMat });
    g.position.set(x, 0, z);
    this.scene.add(g);
  }

  _buildPalmTree(x, z, scale = 1) {
    const g = new THREE.Group();
    const trunkMat = this._mat(0x8d6346, 0.92);
    // Slightly curved segmented tropical Mumbai palm trunk
    for (let i = 0; i < 6; i++) {
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.16 - i * 0.012, 0.19 - i * 0.012, 0.88, 7), trunkMat);
      seg.position.set(Math.sin(i * 0.25) * 0.18, 0.44 + i * 0.78, 0);
      seg.rotation.z = -0.06;
      seg.castShadow = true;
      g.add(seg);
    }
    const frondMat = this._mat(0x2d8a4e, 0.82);
    const topX = Math.sin(5 * 0.25) * 0.18;
    for (let a = 0; a < 7; a++) {
      const ang = (a / 7) * Math.PI * 2;
      const frond = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 2.35), frondMat);
      frond.position.set(topX + Math.sin(ang) * 1.05, 5.15, Math.cos(ang) * 1.05);
      frond.rotation.y = ang;
      frond.rotation.x = 0.34;
      frond.castShadow = true;
      g.add(frond);
    }
    g.scale.setScalar(scale);
    g.position.set(x, 0, z);
    this.scene.add(g);
    if (!this.palmTrees) this.palmTrees = [];
    this.palmTrees.push({ group: g, phase: Math.random() * Math.PI * 2 });
  }

  _buildPlanter(x, z) {
    const g = new THREE.Group();
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.28, 0.56, 10), this._mat(0xb85d38, 0.82));
    pot.position.y = 0.28; pot.castShadow = true; g.add(pot);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.44, 0.10, 10), this._mat(0x9c4627, 0.8));
    rim.position.y = 0.54; g.add(rim);
    const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 1), this._mat(0x2eb85c, 0.85));
    leaf.position.y = 0.90; leaf.castShadow = true; g.add(leaf);
    // tiny floral pops
    [0xfacc15, 0xf472b6, 0xf97316].forEach((fc, i) => {
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), this._mat(fc, 0.7));
      fl.position.set(Math.cos(i * 2.1) * 0.28, 1.08, Math.sin(i * 2.1) * 0.28); g.add(fl);
    });
    g.position.set(x, 0, z);
    this.scene.add(g);
  }

  _buildMarketUmbrella(x, z, colA = 0x1d4ed8, colB = 0xfacc15) {
    const g = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.75, 8), this._mat(0x78350f, 0.6));
    pole.position.y = 1.38; g.add(pole);
    // Alternating blue & gold octagonal umbrella panels (Linking Road plaza style!)
    for (let i = 0; i < 8; i++) {
      const slice = new THREE.Mesh(
        new THREE.ConeGeometry(1.55, 0.72, 1, 1, false, (i / 8) * Math.PI * 2, Math.PI / 4),
        this._mat(i % 2 === 0 ? colA : colB, 0.72)
      );
      slice.position.y = 2.65; slice.castShadow = true; g.add(slice);
    }
    const table = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.08, 12), this._mat(0xc49a6c, 0.65));
    table.position.y = 0.82; table.castShadow = true; g.add(table);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.82, 8), this._mat(0x451a03));
    leg.position.y = 0.41; g.add(leg);
    g.position.set(x, 0, z);
    this.scene.add(g);
  }

  _addFestoonLine(x1, y1, z1, x2, y2, z2, parent) {
    const steps = 10;
    const wirePts = [];
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const wx = x1 + (x2 - x1) * u;
      const wy = y1 + (y2 - y1) * u - Math.sin(u * Math.PI) * 0.62;
      const wz = z1 + (z2 - z1) * u;
      wirePts.push(new THREE.Vector3(wx, wy, wz));
      if (i > 0 && i < steps) {
        const bulbMat = this._mat(0xfef9c3, 0.1, 0.1, null, 0xfbbf24, 0.55);
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), bulbMat);
        bulb.position.set(wx, wy - 0.09, wz);
        parent.add(bulb);
        this.nightLights.push({ light: { intensity: 0 }, bulbMat });
      }
    }
    const lineGeo = new THREE.BufferGeometry().setFromPoints(wirePts);
    parent.add(new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0x334155 })));
  }

  _spawnRivalNPC(id, name, shirt, jacket, x, z, rot = 0, imgUrl = "./assets/art/char_fashion_designer.jpg") {
    const npc = createRealisticCharacter({ shirt, jacket, img: imgUrl, accent: shirt });
    npc.position.set(x, 0, z); npc.rotation.y = rot;
    this.scene.add(npc);
    this.rivalMeshes[id] = npc;

    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: createNameplateTexture(name, "₹0 today", false, shirt), transparent: true }));
    spr.scale.set(3.2, 0.94, 1); spr.position.set(x, 2.95, z);
    this.scene.add(spr);
    this.rivalLabels[id] = spr;
  }

  _buildPlayerAvatar(cfg) {
    const pos = this.playerMesh ? this.playerMesh.position.clone() : new THREE.Vector3(0, 0, 2.1);
    if (this.playerMesh) this.scene.remove(this.playerMesh);
    this.playerMesh = createRealisticCharacter({
      ...cfg,
      accent: cfg.accent || cfg.shirt || "#fbbf24",
      img: cfg.img || (cfg.avatarId && window.MBE_WORLD_DATA ? window.MBE_WORLD_DATA.getAvatar(cfg.avatarId).img : "./assets/art/char_finance_wizard.jpg"),
    });
    this.playerMesh.position.copy(pos);
    this.scene.add(this.playerMesh);
    if (this.playerMesh.userData?.spriteSet) triggerCharacterGreeting(this.playerMesh, 2.0);
  }

  updateAvatar(cfg) { this._buildPlayerAvatar(cfg); }

  greetPlayer() { triggerCharacterGreeting(this.playerMesh, 2.2); }

  updateShopSign(name, sub = "EMPIRE HQ") {
    this.activeShopName = name || this.activeShopName || "MY SHOP";
    if (!this.shopSigns[0]) return;
    const tex = createSignTexture(this.activeShopName.toUpperCase(), sub.toUpperCase(), "#0f172a", "#fff", "#fbbf24");
    this.shopSigns[0].material.map = tex;
    this.shopSigns[0].material.emissiveMap = tex;
    this.shopSigns[0].material.needsUpdate = true;
  }

  applyMarketTheme(market) {
    if (!market) return;
    this.activeMarketName = market.shortName || "EMPIRE HQ";
    this.updateShopSign(this.activeShopName || "WONDER TOY SHOP", `${market.shortName} • ${market.city}`);
    triggerCharacterGreeting(this.playerMesh, 2.2);

    // Dynamically transform hero shop architecture, awning stripes, landmarks & lighting to match each Indian Market!
    const id = market.id;
    const lg = this.landmarkGroups || {};
    if (lg.clocktower) lg.clocktower.visible = id === "crawford_market" || id === "linking_road";
    if (lg.chhatri) lg.chhatri.visible = id === "zaveri_bazaar" || id === "chandni_chowk";
    if (lg.modern) lg.modern.visible = id === "bkc_promenade" || id === "dalal_street";
    if (this.marigoldGroup) this.marigoldGroup.visible = id === "zaveri_bazaar" || id === "chandni_chowk" || id === "crawford_market";
    if (this.stringLightsGroup) this.stringLightsGroup.visible = id === "linking_road" || id === "chandni_chowk" || id === "crawford_market";

    if (this.heroAwningMat) {
      const schemes = {
        crawford_market: ["#1e3a8a", "#fef9ee", "#f59e0b"],
        zaveri_bazaar: ["#1d4ed8", "#1e3a8a", "#fbbf24"],
        chandni_chowk: ["#c2410c", "#fef3c7", "#f59e0b"],
        linking_road: ["#2563eb", "#ffffff", "#facc15"],
        bkc_promenade: ["#0f172a", "#0284c7", "#f59e0b"],
        dalal_street: ["#0f172a", "#065f46", "#fbbf24"],
      };
      const [sA, sB, tr] = schemes[id] || schemes.crawford_market;
      this.heroAwningMat.map = createAwningTexture(sA, sB, tr);
      this.heroAwningMat.needsUpdate = true;
    }

    if (this.heroWallMat) {
      const walls = {
        crawford_market: "#edd8b5",
        zaveri_bazaar: "#f3dfb8",
        chandni_chowk: "#e9bfa0",
        linking_road: "#f4ead5",
        bkc_promenade: "#e2edf7",
        dalal_street: "#dde8e4",
      };
      this.heroWallMat.map = createSandstoneTexture(walls[id] || "#edd8b5", "#c4a77d", 3.5, 2.0);
      this.heroWallMat.needsUpdate = true;
    }

    if (this.timeMode === 0 && !this.rainEnabled) {
      if (id === "zaveri_bazaar") {
        this.sun.color.set(0xffe082); this.scene.fog.color.set(0xfff1c9);
      } else if (id === "chandni_chowk") {
        this.sun.color.set(0xffc994); this.scene.fog.color.set(0xffe2c2);
      } else if (id === "dalal_street") {
        this.sun.color.set(0xd9f99d); this.scene.fog.color.set(0xcbe8e0);
      } else if (id === "bkc_promenade") {
        this.sun.color.set(0xe0f2fe); this.scene.fog.color.set(0xa5d8ff);
      } else {
        this.sun.color.set(0xfff4d6); this.scene.fog.color.set(0x9dd8ff);
      }
    }
  }

  setStage(stage = 1) {
    Object.entries(this.stageMeshes).forEach(([lvl, mesh]) => {
      mesh.visible = stage >= Number(lvl);
    });
    if (this.playerCar) {
      this.playerCar.visible = stage >= 3 || this.ownsCar;
    }
  }

  setOwnedRewards(rewardIds = []) {
    const owned = new Set(rewardIds);
    Object.entries(this.upgradeMeshes).forEach(([id, mesh]) => { mesh.visible = owned.has(id); });
    this.ownsCar = owned.has("rew_sports_car") || owned.has("rew_car") || owned.has("rew_scooter");
    if (this.playerCar && this.ownsCar) this.playerCar.visible = true;
  }

  setKingTrophyVisible(hasTrophy) {
    if (this.trophyGroup) this.trophyGroup.visible = Boolean(hasTrophy);
  }

  setDriving(flag) {
    if (flag && !this.playerCar.visible) return false;
    this.drivingMode = Boolean(flag);
    if (this.drivingMode) {
      this.playerMesh.visible = false;
      this.playerCar.position.set(this.playerMesh.position.x, 0, Math.max(2.5, this.playerMesh.position.z));
    } else {
      this.playerMesh.visible = true;
      this.playerMesh.position.set(this.playerCar.position.x + 1.8, 0, this.playerCar.position.z);
      if (window.MBE_AUDIO?.updateEngine) window.MBE_AUDIO.updateEngine(0, null, false);
    }
    return this.drivingMode;
  }

  updateLeaderboardVisuals(board = []) {
    board.forEach((entry) => {
      if (this.rivalLabels[entry.id]) {
        const spr = this.rivalLabels[entry.id];
        spr.material.map = createNameplateTexture(entry.name, `₹${Math.round(entry.daily_sales)} • ${entry.shop_name}`, entry.isKing, entry.color);
        spr.material.needsUpdate = true;
      }
      // Never spawn a duplicate peer standee for the local player or overlap at the shop door!
      if (entry.isYou || entry.isAI || entry.id === this.localPlayerId || this.rivalMeshes[entry.id]) return;
      let pm = this.peerMeshes[entry.id];
      if (!pm) {
        const avInfo = entry.avatarId && window.MBE_WORLD_DATA ? window.MBE_WORLD_DATA.getAvatar(entry.avatarId) : null;
        const mesh = createRealisticCharacter({
          shirt: entry.color || "#3b82f6",
          accent: entry.color || "#3b82f6",
          jacket: "#0f172a",
          avatarId: entry.avatarId || null,
          img: entry.img || avInfo?.img || null,
        });
        const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: createNameplateTexture(entry.name, entry.shop_name, entry.isKing, entry.color), transparent: true }));
        spr.scale.set(2.4, 0.72, 1); spr.position.set(0, 2.85, 0); mesh.add(spr);
        this.scene.add(mesh);
        pm = { mesh, spr }; this.peerMeshes[entry.id] = pm;
      }
      const px = Math.abs(entry.x || 0) < 2 && Math.abs(entry.z || 0) < 3 ? 6.5 : (entry.x || 6.5);
      pm.mesh.position.set(px, 0, entry.z || 4);
      pm.mesh.rotation.y = entry.rot || 0;
      pm.mesh.visible = !this.talkMode;
      pm.spr.material.map = createNameplateTexture(entry.name, `₹${Math.round(entry.daily_sales)}`, entry.isKing, entry.color);
      pm.spr.material.needsUpdate = true;
    });
  }

  spawnCustomerVisual(shirtColor = "#3b82f6", imgUrl = "./assets/art/char_tech_entrepreneur.jpg", avatarId = null) {
    if (this.customerMesh) this.scene.remove(this.customerMesh);
    this.customerMesh = createRealisticCharacter({
      shirt: shirtColor,
      accent: shirtColor,
      img: imgUrl,
      avatarId,
    });
    this.customerMesh.position.set(5.5, 0, 5.2);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.75, 0.95, 28),
      new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.08;
    this.customerMesh.add(ring);
    this.scene.add(this.customerMesh);
    this.customerState = "walking_in";
    triggerCharacterGreeting(this.playerMesh, 2.0);
  }

  enterTalkCamera(productId = "teddy_bear") {
    this.talkMode = true;
    this.drivingMode = false;
    if (window.MBE_AUDIO?.updateEngine) window.MBE_AUDIO.updateEngine(0, null, false);
    this._carWasVisible = this.playerCar ? this.playerCar.visible : false;
    if (this.playerCar) this.playerCar.visible = false;
    this.handoffActive = false;
    this.handoffProgress = 0;
    Object.values(this.peerMeshes).forEach((pm) => { pm.mesh.visible = false; });

    // Place owner on LEFT facing RIGHT directly at customer!
    if (this.playerMesh) {
      this.playerMesh.visible = true;
      this.playerMesh.position.set(-1.55, 0, 0.25);
      this.playerMesh.rotation.y = Math.PI * 0.5;
      setCharacterFacing(this.playerMesh, false);
    }
    // Place customer on RIGHT facing LEFT directly at owner!
    if (this.customerMesh) {
      this.customerMesh.position.set(1.55, 0, -0.05);
      this.customerMesh.rotation.y = -Math.PI * 0.5;
      setCharacterFacing(this.customerMesh, true);
      this.customerState = "waiting";
      // Trigger pointing finger pose toward the requested product!
      pulseCharacterMouth(this.customerMesh, 4);
    }

    // Spawn spotlighted 3D product right between them with golden bouncing pointer arrow!
    if (this.showcaseGroup) this.scene.remove(this.showcaseGroup);
    if (this.carriedProduct && this.customerMesh) { this.customerMesh.remove(this.carriedProduct); this.carriedProduct = null; }
    const sg = new THREE.Group();
    const item = this._make3DProduct(productId);
    item.scale.setScalar(1.75);
    sg.add(item);
    // Golden spotlight halo ring under item
    const halo = new THREE.Mesh(
      new THREE.RingGeometry(0.46, 0.62, 24),
      new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide })
    );
    halo.rotation.x = -Math.PI / 2; halo.position.y = -0.15; sg.add(halo);
    // Bouncing downward golden pointer arrow showing what they want!
    const arrow = new THREE.Mesh(
      new THREE.ConeGeometry(0.20, 0.42, 4),
      this._mat(0xfacc15, 0.2, 0.8, null, 0xf59e0b, 0.6)
    );
    arrow.rotation.x = Math.PI; arrow.position.y = 1.18; sg.add(arrow);
    sg.userData = { item, arrow, productId };
    sg.position.set(0, 1.05, 0.15);
    this.scene.add(sg);
    this.showcaseGroup = sg;
  }

  exitTalkCamera() {
    this.talkMode = false;
    if (this.showcaseGroup && !this.handoffActive) {
      this.scene.remove(this.showcaseGroup);
      this.showcaseGroup = null;
    }
    if (this.playerCar && this._carWasVisible) this.playerCar.visible = true;
    Object.values(this.peerMeshes).forEach((pm) => { pm.mesh.visible = true; });
    if (this.customerMesh) this.customerMesh.userData.isTalking = false;
  }

  setCustomerTalking(flag) {
    if (this.customerMesh) this.customerMesh.userData.isTalking = Boolean(flag);
  }

  pulseCustomerMouth(visemeIdx = 1) {
    if (this.customerMesh) pulseCharacterMouth(this.customerMesh, visemeIdx);
  }

  celebrateCustomer(productId = "teddy_bear") {
    // Animate physical product HAND-OFF from owner (left) -> customer (right)!
    if (this.customerMesh) {
      this.customerMesh.userData.isTalking = false;
      this.customerMesh.userData.mood = "happy";
    }
    if (this.playerMesh) this.playerMesh.userData.mood = "happy";
    this.handoffActive = true;
    this.handoffProgress = 0;
    this.handoffProductId = this.showcaseGroup?.userData?.productId || productId;

    setTimeout(() => {
      // Attach purchased 3D product into the customer's hands so they carry it away!
      if (this.showcaseGroup) { this.scene.remove(this.showcaseGroup); this.showcaseGroup = null; }
      this.handoffActive = false;
      if (this.customerMesh) {
        const bag = this._make3DProduct(this.handoffProductId);
        bag.scale.setScalar(1.3);
        bag.position.set(0.62, 0.92, 0.35);
        this.customerMesh.add(bag);
        this.carriedProduct = bag;
        this.customerMesh.userData.mood = "idle";
        setCharacterFacing(this.customerMesh, false);
      }
      if (this.playerMesh) this.playerMesh.userData.mood = "idle";
      this.customerState = "leaving";
    }, 1500);
  }

  dismissCustomer() {
    this.talkMode = false;
    if (this.customerMesh) this.customerMesh.userData.isTalking = false;
    this.customerState = "leaving";
  }

  _buildRainStarsClouds() {
    // Clouds
    for (let i = 0; i < 12; i++) {
      const cl = new THREE.Group();
      const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.78 });
      for (let j = 0; j < 3; j++) {
        const p = new THREE.Mesh(new THREE.SphereGeometry(2.6 + (j % 2), 10, 8), mat);
        p.position.set(j * 2.5 - 2.5, (j % 2) * 0.7, 0);
        p.scale.set(1.4, 0.55, 1); cl.add(p);
      }
      cl.position.set((Math.random() - 0.5) * 140, 28 + Math.random() * 14, -30 - Math.random() * 40);
      this.scene.add(cl); this.clouds.push(cl);
    }
    // Stars
    const sp = [];
    for (let i = 0; i < 320; i++) sp.push((Math.random() - 0.5) * 190, 28 + Math.random() * 55, (Math.random() - 0.5) * 190);
    const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3));
    this.starsMesh = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.5 }));
    this.starsMesh.visible = false; this.scene.add(this.starsMesh);
    // Rain
    const rp = [];
    for (let i = 0; i < 900; i++) rp.push((Math.random() - 0.5) * 70, Math.random() * 32, (Math.random() - 0.5) * 60);
    const rg = new THREE.BufferGeometry(); rg.setAttribute("position", new THREE.Float32BufferAttribute(rp, 3));
    this.rainPoints = new THREE.Points(rg, new THREE.PointsMaterial({ color: 0xbae6fd, size: 0.16, transparent: true, opacity: 0.8 }));
    this.rainPoints.visible = false; this.scene.add(this.rainPoints);

    // === CINEMATIC MOVIE-LIKE ATMOSPHERE (Golden Sun Motes, Gliding Birds, Sky Jet & Fountain Splash!) ===
    const mp = [];
    for (let i = 0; i < 110; i++) mp.push((Math.random() - 0.5) * 60, 0.8 + Math.random() * 8.5, (Math.random() - 0.5) * 40);
    const mg = new THREE.BufferGeometry(); mg.setAttribute("position", new THREE.Float32BufferAttribute(mp, 3));
    this.sunMotes = new THREE.Points(mg, new THREE.PointsMaterial({ color: 0xfde68a, size: 0.24, transparent: true, opacity: 0.62, depthWrite: false }));
    this.scene.add(this.sunMotes);

    // Flapping white/charcoal birds gliding across the sunlit sky
    this.skyBirds = [];
    for (let i = 0; i < 7; i++) {
      const bird = new THREE.Group();
      const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.05, 0.22), this._mat(0xf8fafc, 0.5));
      wingL.position.x = -0.32; bird.add(wingL);
      const wingR = wingL.clone(); wingR.position.x = 0.32; bird.add(wingR);
      bird.userData = { wingL, wingR, ang: (i / 7) * Math.PI * 2, radius: 18 + (i % 3) * 8, y: 15 + (i % 3) * 3.5, spd: 0.28 + (i % 3) * 0.08 };
      this.scene.add(bird); this.skyBirds.push(bird);
    }

    // Cruising EMPIRE AIRWAYS Private Jet with soft glowing contrail high above the skyline!
    const jet = new THREE.Group();
    const jb = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 4.4, 10), this._mat(0xf8fafc, 0.18, 0.5));
    jb.rotation.z = Math.PI / 2; jet.add(jb);
    const jw = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 4.6), this._mat(0x1e3a8a, 0.25, 0.4));
    jet.add(jw);
    const jn = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.0, 10), this._mat(0xe8be66, 0.2, 0.8));
    jn.rotation.z = -Math.PI / 2; jn.position.x = 2.6; jet.add(jn);
    const trail = new THREE.Mesh(new THREE.BoxGeometry(16, 0.12, 0.28), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.36, depthWrite: false }));
    trail.position.x = -10; jet.add(trail);
    jet.position.set(-85, 25, -24);
    this.scene.add(jet);
    this.skyJet = jet;

    // Animated sparkling fountain water splash droplets rising from the south plaza fountain (0, 18.8)
    const fp = [];
    for (let i = 0; i < 42; i++) fp.push(0, 1.2 + Math.random() * 1.8, 18.8);
    const fg = new THREE.BufferGeometry(); fg.setAttribute("position", new THREE.Float32BufferAttribute(fp, 3));
    this.fountainDrops = new THREE.Points(fg, new THREE.PointsMaterial({ color: 0xe0f2fe, size: 0.24, transparent: true, opacity: 0.86 }));
    this.scene.add(this.fountainDrops);
  }

  applyTimeMode(mode) {
    this.timeMode = mode % 3;
    const isNight = this.timeMode === 2, isSunset = this.timeMode === 1;
    const skyIdx = this.rainEnabled ? 3 : this.timeMode;
    this.skyMat.map = createSkyDomeTexture(skyIdx); this.skyMat.needsUpdate = true;

    if (this.rainEnabled) {
      this.scene.fog.color.set(0x52647a); this.sun.intensity = 0.72; this.hemi.intensity = 0.55;
    } else if (isNight) {
      this.scene.fog.color.set(0x0b1224); this.sun.intensity = 0.38; this.sun.color.set(0x93c5fd); this.hemi.intensity = 0.34;
    } else if (isSunset) {
      this.scene.fog.color.set(0xf59e6b); this.sun.intensity = 1.6; this.sun.color.set(0xffb703); this.hemi.intensity = 0.72;
    } else {
      this.scene.fog.color.set(0x9dd8ff); this.sun.intensity = 2.0; this.sun.color.set(0xfff4d6); this.hemi.intensity = 0.88;
    }
    // Note: in daytime, let market theme's subtle warm sandstone tone apply cleanly
    this.starsMesh.visible = isNight && !this.rainEnabled;
    this.nightLights.forEach(({ light, bulbMat }) => {
      light.intensity = isNight || isSunset ? 2.2 : 0;
      bulbMat.emissiveIntensity = isNight || isSunset ? 2.0 : 0.18;
    });
    this.windowMats.forEach((m) => { m.emissiveIntensity = isNight ? 0.95 : isSunset ? 0.45 : 0.15; });
    (this.vehicleHeadBeams || []).forEach((beam) => { beam.visible = isNight || isSunset; });
    (this.vehicleHeadMats || []).forEach((hm) => { hm.emissiveIntensity = isNight ? 2.8 : isSunset ? 1.9 : 0.8; });
  }

  setRain(flag) { this.rainEnabled = Boolean(flag); this.rainPoints.visible = this.rainEnabled; this.applyTimeMode(this.timeMode); }
  setQuality(q) {
    this.renderer.setPixelRatio(q === "low" ? 1 : q === "high" ? Math.min(window.devicePixelRatio || 1, 2) : Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.shadowMap.enabled = q !== "low";
  }
  setOrbitMode(flag) { this.orbitMode = flag; }
  setJoystick(x, z) { this.joystickVec.x = x; this.joystickVec.z = z; }

  _bindEvents() {
    window.addEventListener("resize", () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
    window.addEventListener("keydown", (e) => {
      if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) return;
      const k = e.key.toLowerCase();
      if (k === "h" && !this.keys["h"]) this.honkHorn();
      this.keys[k] = true;
    });
    window.addEventListener("keyup", (e) => { this.keys[e.key.toLowerCase()] = false; });

    this.renderer.domElement.addEventListener("pointerdown", (e) => {
      if (this.orbitMode || this.talkMode) return;
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointer, this.camera);

      const bHits = this.raycaster.intersectObjects(this.interactables, true);
      if (bHits.length > 0 && this.onBuildingClick) {
        let obj = bHits[0].object;
        while (obj && !obj.userData.panel) obj = obj.parent;
        if (obj && obj.userData.panel) { this.onBuildingClick(obj.userData.panel); return; }
      }
      if (this.customerMesh && this.customerState === "waiting") {
        if (this.raycaster.intersectObject(this.customerMesh, true).length > 0 && this.onBuildingClick) {
          this.onBuildingClick("customer"); return;
        }
      }
      if (this.groundMesh) {
        const gHits = this.raycaster.intersectObject(this.groundMesh);
        if (gHits.length > 0 && !this.droneMode) {
          const p = gHits[0].point;
          this.walkTarget = new THREE.Vector3(Math.max(-68, Math.min(68, p.x)), 0, Math.max(-32, Math.min(42, p.z)));
        }
      }
    });
  }

  _animate() {
    requestAnimationFrame(() => this._animate());
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const t = this.clock.elapsedTime;

    if (this.spinnerStar && this.spinnerStar.visible) {
      this.spinnerStar.rotation.y += dt * 1.6;
      this.spinnerStar.position.y = 9.6 + Math.sin(t * 2.5) * 0.2;
    }
    if (this.trophyGroup && this.trophyGroup.visible) {
      this.trophyGroup.children.forEach((ch, idx) => { if (idx > 0) ch.rotation.y += dt * 1.8; });
    }
    if (this.showroomCar) this.showroomCar.mesh.rotation.y += dt * 0.5;
    if (this.showcaseGroup) {
      const ud = this.showcaseGroup.userData;
      if (ud.item) ud.item.rotation.y += dt * 1.9;
      if (ud.arrow) ud.arrow.position.y = 1.18 + Math.sin(t * 7) * 0.14;
      if (this.handoffActive) {
        this.handoffProgress = Math.min(1, (this.handoffProgress || 0) + dt * 1.4);
        const p = this.handoffProgress;
        // Arc smoothly from owner (-1.2) right into customer (+1.2)!
        const hx = -1.15 + p * 2.35;
        const hy = 1.15 + Math.sin(p * Math.PI) * 0.95;
        this.showcaseGroup.position.set(hx, hy, 0.25);
        if (ud.arrow) ud.arrow.visible = false;
      } else {
        this.showcaseGroup.position.y = 1.05 + Math.sin(t * 3.0) * 0.1;
      }
    }
    if (this.mascotTail) this.mascotTail.rotation.z = Math.sin(t * 10) * 0.45;
    this.clouds.forEach((cl) => { cl.position.x += dt * 0.85; if (cl.position.x > 85) cl.position.x = -85; });

    // === CINEMATIC LIVING WORLD ANIMATIONS ===
    // 1. Palm trees swaying softly in the coastal Mumbai breeze
    (this.palmTrees || []).forEach(({ group, phase }) => {
      group.rotation.z = Math.sin(t * 1.15 + phase) * 0.035;
      group.rotation.x = Math.cos(t * 0.85 + phase) * 0.022;
    });
    // 2. Golden sun motes / night fireflies drifting across the market plaza
    if (this.sunMotes) {
      const mPos = this.sunMotes.geometry.attributes.position;
      for (let i = 0; i < mPos.count; i++) {
        let my = mPos.getY(i) + dt * (0.18 + (i % 3) * 0.07);
        let mx = mPos.getX(i) + Math.sin(t * 0.6 + i) * dt * 0.25;
        if (my > 9.5) my = 0.8;
        if (mx > 32) mx = -32;
        mPos.setXY(i, mx, my);
      }
      mPos.needsUpdate = true;
      this.sunMotes.material.opacity = this.timeMode === 2 ? 0.88 : 0.48;
      this.sunMotes.material.size = this.timeMode === 2 ? 0.34 : 0.22;
    }
    // 3. Flapping white birds circling overhead
    (this.skyBirds || []).forEach((b) => {
      const u = b.userData;
      u.ang += dt * u.spd;
      b.position.set(Math.cos(u.ang) * u.radius, u.y + Math.sin(t * 2 + u.ang) * 0.8, Math.sin(u.ang) * u.radius - 8);
      b.rotation.y = -u.ang;
      const flap = Math.sin(t * 8.5 + u.ang * 4) * 0.55;
      u.wingL.rotation.z = flap;
      u.wingR.rotation.z = -flap;
    });
    // 4. Cruising EMPIRE AIRWAYS private jet high across the skyline
    if (this.skyJet) {
      this.skyJet.position.x += dt * 11.5;
      this.skyJet.position.y = 25 + Math.sin(t * 0.8) * 0.9;
      if (this.skyJet.position.x > 110) {
        this.skyJet.position.x = -110;
        this.skyJet.position.z = -28 + Math.random() * 14;
      }
    }
    // 5. Sparkling animated water fountain droplets
    if (this.fountainDrops) {
      const fp = this.fountainDrops.geometry.attributes.position;
      for (let i = 0; i < fp.count; i++) {
        const phase = (t * 2.2 + i * 0.19) % 1;
        const ang = (i / fp.count) * Math.PI * 2;
        const rad = phase * 1.95;
        fp.setXYZ(i, Math.cos(ang) * rad, 1.3 + Math.sin(phase * Math.PI) * 1.9, 18.8 + Math.sin(ang) * rad);
      }
      fp.needsUpdate = true;
    }

    // Real-time smart city traffic AI (axis-aware lanes, following distance braking, pedestrian yielding & brake lights!)
    const walkHazards = [];
    if (this.playerMesh && this.playerMesh.visible) walkHazards.push(this.playerMesh.position);
    if (this.customerMesh && this.customerState !== "hidden") walkHazards.push(this.customerMesh.position);

    this.cars.forEach((c) => {
      if (c.hornBoost > 0) c.hornBoost = Math.max(0, c.hornBoost - dt);
      let targetSpeed = c.baseSpeed + (c.hornBoost > 0 ? 1.8 : 0);
      const isX = c.axis === "x";
      const pos = c.mesh.position;

      // 1. Same-lane following distance check
      for (let i = 0; i < this.cars.length; i++) {
        const o = this.cars[i];
        if (o === c || o.axis !== c.axis || o.dir !== c.dir) continue;
        const lat = isX ? Math.abs(o.mesh.position.z - pos.z) : Math.abs(o.mesh.position.x - pos.x);
        if (lat > 2.0) continue;
        const fwd = isX ? (o.mesh.position.x - pos.x) * c.dir : (o.mesh.position.z - pos.z) * c.dir;
        const safeGap = c.halfLen + o.halfLen + 2.4;
        if (fwd > 0 && fwd < safeGap + 4.5) {
          targetSpeed = fwd < safeGap ? 0 : Math.min(targetSpeed, o.curSpeed * 0.85);
        }
      }

      // 2. Yield to player / customer crossing the road
      for (let i = 0; i < walkHazards.length; i++) {
        const hp = walkHazards[i];
        const lat = isX ? Math.abs(hp.z - pos.z) : Math.abs(hp.x - pos.x);
        const fwd = isX ? (hp.x - pos.x) * c.dir : (hp.z - pos.z) * c.dir;
        if (lat < 2.35 && fwd > 0 && fwd < c.halfLen + 5.0) {
          targetSpeed = 0;
        }
      }

      // 3. Polite intersection yielding (vertical traffic yields to cars already inside the boulevard)
      if (!isX) {
        const distToBlvd = (9.2 - pos.z) * c.dir;
        if (distToBlvd > 3.2 && distToBlvd < 8.5) {
          const ix = Math.round(pos.x);
          for (let i = 0; i < this.cars.length; i++) {
            const o = this.cars[i];
            if (o.axis === "x" && Math.abs(o.mesh.position.x - ix) < 7.0) {
              targetSpeed = 0;
              break;
            }
          }
        }
      }

      const braking = targetSpeed < c.curSpeed - 0.35 || targetSpeed === 0;
      const rate = braking ? 7.5 : 3.2;
      c.curSpeed += (targetSpeed - c.curSpeed) * Math.min(1, dt * rate);
      if (Math.abs(c.curSpeed) < 0.05 && targetSpeed === 0) c.curSpeed = 0;

      // Glowing brake lights when decelerating or stopped
      if (c.brakeMat) c.brakeMat.emissiveIntensity = braking ? 2.8 : 0.55;

      // Move along active lane & wrap smoothly at expanded city edges
      if (isX) {
        pos.x += c.dir * c.curSpeed * dt;
        if (c.dir > 0 && pos.x > 88) pos.x = -88;
        if (c.dir < 0 && pos.x < -88) pos.x = 88;
      } else {
        pos.z += c.dir * c.curSpeed * dt;
        if (c.dir > 0 && pos.z > 64) pos.z = -64;
        if (c.dir < 0 && pos.z < -64) pos.z = 64;
      }

      // 60 FPS REAL rotating alloy wheels + road suspension bounce + acceleration tilt + exhaust dust puffs!
      const spinDir = c.facingRight ? -1 : 1;
      (c.wheelSpinners || []).forEach(({ sprite: ws }) => {
        ws.material.rotation += spinDir * dt * c.curSpeed * 3.8;
      });
      if (c.chassis) c.chassis.position.y = Math.abs(Math.sin(t * (7 + c.curSpeed * 1.4))) * Math.min(0.07, c.curSpeed * 0.010);
      if (c.sprite?.material) {
        const tilt = braking ? (c.facingRight ? -0.045 : 0.045) : (c.curSpeed > 2 ? (c.facingRight ? 0.02 : -0.02) : 0);
        c.sprite.material.rotation += (tilt - c.sprite.material.rotation) * Math.min(1, dt * 8);
      }
      if (c.brakeDot) c.brakeDot.visible = braking && c.curSpeed > 0.1;
      c.puffTimer -= dt;
      if (c.curSpeed > 3.0 && c.puffTimer <= 0) {
        c.puffTimer = 0.28 + Math.random() * 0.22;
        this._spawnDustPuff(pos.x, pos.z, c.facingRight, c.halfLen * 0.85);
      }
    });

    // Update exhaust/dust puff particles
    if (this.dustPuffs) {
      for (let i = this.dustPuffs.length - 1; i >= 0; i--) {
        const pf = this.dustPuffs[i];
        pf.age += dt;
        pf.mesh.position.x += pf.vx * dt;
        pf.mesh.position.y += pf.vy * dt;
        const sc = 1 + pf.age * 2.8;
        pf.mesh.scale.setScalar(sc);
        pf.mesh.material.opacity = Math.max(0, 0.45 - pf.age * 0.8);
        if (pf.age > 0.58) {
          this.scene.remove(pf.mesh);
          pf.mesh.geometry.dispose();
          pf.mesh.material.dispose();
          this.dustPuffs.splice(i, 1);
        }
      }
    }

    // Pulse FOR SALE plot beacons (extra bright in Drone Mode!)
    Object.values(this.plotMeshes || {}).forEach((pm) => {
      if (pm.visible && pm.userData.ring) {
        const sc = 1 + Math.sin(t * 4) * 0.22;
        pm.userData.ring.scale.setScalar(this.droneMode ? sc * 1.65 : sc);
        pm.userData.ring.material.opacity = this.droneMode ? 0.95 : 0.6;
      }
    });
    // Idle animate hired helper NPCs
    Object.values(this.helperMeshes || {}).forEach((npc) => animateRealisticCharacter(npc, dt, t, 0));

    if (this.rainEnabled && this.rainPoints) {
      const pos = this.rainPoints.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i) - dt * 26;
        if (y < 0) y = 30;
        pos.setY(i, y);
      }
      pos.needsUpdate = true;
    }

    // Idle animate rival NPCs
    Object.values(this.rivalMeshes).forEach((npc) => animateRealisticCharacter(npc, dt, t, 0));

    // Player Walk / Drive movement
    let dx = this.joystickVec.x, dz = this.joystickVec.z;
    if (this.keys["w"] || this.keys["arrowup"]) dz -= 1;
    if (this.keys["s"] || this.keys["arrowdown"]) dz += 1;
    if (this.keys["a"] || this.keys["arrowleft"]) dx -= 1;
    if (this.keys["d"] || this.keys["arrowright"]) dx += 1;

    let actorPos = new THREE.Vector3();
    if (!this.orbitMode && !this.talkMode) {
      const actor = this.drivingMode ? this.playerCar : this.playerMesh;
      const inputMag = Math.hypot(dx, dz);
      let speedRatio = 0;

      if (this.drivingMode && this.playerCarObj) {
        // Real illustrated vehicle cutout driving physics (horizontal mirror flip, road hop, tilt & engine hum!)
        const targetCarSpeed = inputMag > 0.1 ? 18.0 * Math.min(1, inputMag) : 0;
        const braking = targetCarSpeed < (this.carSpeed || 0) - 0.5;
        this.carSpeed = (this.carSpeed || 0) + (targetCarSpeed - (this.carSpeed || 0)) * Math.min(1, dt * (braking ? 6.5 : 3.6));
        if (Math.abs(this.carSpeed) < 0.08 && targetCarSpeed === 0) this.carSpeed = 0;

        if (inputMag > 0.1) {
          this.walkTarget = null;
          actor.position.x = Math.max(-68, Math.min(68, actor.position.x + (dx / inputMag) * this.carSpeed * dt));
          actor.position.z = Math.max(-32, Math.min(42, actor.position.z + (dz / inputMag) * this.carSpeed * dt));
          if (Math.abs(dx) > 0.12) this._setVehicleFacing(this.playerCarObj, dx > 0);
        }
        // 60 FPS REAL rotating alloy wheels + exhaust puff trail on YOUR driven vehicle!
        const pSpinDir = this.playerCarObj.facingRight ? -1 : 1;
        (this.playerCarObj.wheelSpinners || []).forEach(({ sprite: ws }) => {
          ws.material.rotation += pSpinDir * dt * this.carSpeed * 3.8;
        });
        this.playerCarObj.puffTimer = (this.playerCarObj.puffTimer || 0) - dt;
        if (this.carSpeed > 3.5 && this.playerCarObj.puffTimer <= 0) {
          this.playerCarObj.puffTimer = 0.14;
          this._spawnDustPuff(actor.position.x, actor.position.z, this.playerCarObj.facingRight, this.playerCarObj.halfLen * 0.9);
        }
        if (this.playerCarObj.brakeDot) this.playerCarObj.brakeDot.visible = braking && this.carSpeed > 0.1;
        if (this.playerCarObj.chassis) this.playerCarObj.chassis.position.y = Math.abs(Math.sin(t * 14)) * Math.min(0.09, this.carSpeed * 0.006);
        if (this.playerCarObj.sprite?.material) {
          const fr = this.playerCarObj.facingRight;
          const tilt = braking ? (fr ? -0.055 : 0.055) : (this.carSpeed > 1 ? (fr ? 0.03 : -0.03) : 0);
          this.playerCarObj.sprite.material.rotation += (tilt - this.playerCarObj.sprite.material.rotation) * Math.min(1, dt * 8);
        }
        speedRatio = this.carSpeed / 18.0;
        if (window.MBE_AUDIO?.updateEngine) window.MBE_AUDIO.updateEngine(speedRatio, this.activeVehicleType || "gold_sports", true);
      } else {
        if (window.MBE_AUDIO?.updateEngine) window.MBE_AUDIO.updateEngine(0, null, false);
        if (inputMag > 0.1) {
          this.walkTarget = null;
          actor.position.x = Math.max(-68, Math.min(68, actor.position.x + (dx / inputMag) * 8.2 * dt));
          actor.position.z = Math.max(-32, Math.min(42, actor.position.z + (dz / inputMag) * 8.2 * dt));
          actor.rotation.y = Math.atan2(dx, dz);
          if (Math.abs(dx) > 0.1) setCharacterFacing(this.playerMesh, dx < 0);
          speedRatio = 1;
        } else if (this.walkTarget) {
          const diff = new THREE.Vector3().subVectors(this.walkTarget, actor.position);
          diff.y = 0;
          if (diff.length() > 0.35) {
            diff.normalize();
            actor.position.addScaledVector(diff, 7.6 * dt);
            actor.rotation.y = Math.atan2(diff.x, diff.z);
            speedRatio = 1;
          } else this.walkTarget = null;
        }
        animateRealisticCharacter(this.playerMesh, dt, t, speedRatio);
      }
      actorPos.copy(actor.position);

      // Live 3D GPS Route Line, Bouncing Arrow & Arrival Check (Real Driving Navigation!)
      if (this.navTarget && this.navGroup?.visible) {
        const dxN = this.navTarget.x - actorPos.x;
        const dzN = this.navTarget.z - actorPos.z;
        const dist = Math.hypot(dxN, dzN);
        const posArr = this.navLine.geometry.attributes.position.array;
        posArr[0] = actorPos.x; posArr[1] = 0.28; posArr[2] = actorPos.z;
        posArr[3] = this.navTarget.x; posArr[4] = 0.28; posArr[5] = this.navTarget.z;
        this.navLine.geometry.attributes.position.needsUpdate = true;
        this.navArrow.position.y = 5.2 + Math.sin(t * 5.5) * 0.65;
        this.navArrow.rotation.y += dt * 2.5;
        const scR = 1 + Math.sin(t * 5) * 0.16;
        this.navRing.scale.setScalar(scR);
        if (dist < 6.8) {
          const arrivedLabel = this.navTarget.label;
          this.clearNavTarget();
          if (this.onNavArrive) this.onNavArrive(arrivedLabel);
        } else if (this.onNavUpdate) {
          this.onNavUpdate({ label: this.navTarget.label, dist: Math.round(dist) });
        }
      }

      // Proximity zone check for Wholesale Hub, Airport Jet & Empty FOR SALE Plots!
      if (this.onProximity) {
        let near = null;
        if (this.wholesalePos && actorPos.distanceTo(this.wholesalePos) < 9.5) {
          near = { id: "suppliers", label: "🚚 Enter Wholesale Hub & Negotiate!" };
        } else if (this.airportPos && actorPos.distanceTo(this.airportPos) < 12.5) {
          near = { id: "airport", label: "✈️ Fly by Jet to Your Shops!" };
        } else {
          for (const p of WORLD_PLOTS) {
            if (this.plotMeshes[p.id]?.visible && Math.hypot(actorPos.x - p.x, actorPos.z - p.z) < 7.8) {
              near = { id: `plot:${p.id}`, label: `🏗️ Buy ${p.name} (₹${p.askPrice})` };
              break;
            }
          }
        }
        const key = near ? near.id : "";
        if (key !== this.lastProximityKey) {
          this.lastProximityKey = key;
          this.onProximity(near);
        }
      }

      // Sync multiplayer position ~4x/sec
      if (this.onMoveSync && t - this.lastSyncAt > 0.25) {
        this.lastSyncAt = t;
        this.onMoveSync(actorPos.x, actorPos.z, actor.rotation.y);
      }
    } else if (this.playerMesh) {
      animateRealisticCharacter(this.playerMesh, dt, t, 0);
      actorPos.copy(this.playerMesh.position);
    }

    // Customer AI movement & realistic talk animation
    if (this.customerMesh) {
      let cSpeed = 0;
      if (this.customerState === "walking_in") {
        const target = new THREE.Vector3(0.95, 0, -0.2);
        const diff = new THREE.Vector3().subVectors(target, this.customerMesh.position);
        if (diff.length() > 0.35) {
          diff.normalize();
          this.customerMesh.position.addScaledVector(diff, 4.1 * dt);
          this.customerMesh.rotation.y = Math.atan2(diff.x, diff.z);
          cSpeed = 0.85;
        } else {
          this.customerState = "waiting";
          this.customerMesh.rotation.y = -Math.PI * 0.25;
        }
      } else if (this.customerState === "leaving") {
        this.customerMesh.position.x += dt * 4.8;
        this.customerMesh.position.z += dt * 2.2;
        this.customerMesh.rotation.y = Math.atan2(4.8, 2.2);
        cSpeed = 0.95;
        if (this.customerMesh.position.x > 22) {
          this.scene.remove(this.customerMesh);
          this.customerMesh = null;
          this.customerState = "hidden";
        }
      }
      if (this.customerMesh) animateRealisticCharacter(this.customerMesh, dt, t, cSpeed);
    }

    // Camera Controller (Orbit Splash | Drone Overview | GTA Face-to-Face Talk | Open-World Follow)
    if (this.orbitMode) {
      const ang = t * 0.14;
      this.camera.position.set(Math.sin(ang) * 32, 14.5, Math.cos(ang) * 32 - 2);
      this.camera.lookAt(0, 2.2, -3.2);
    } else if (this.droneMode) {
      // High aerial Drone Overview covering ALL 6 FOR SALE plots, Wholesale Hub, Airport Jet & Big Open World!
      this.camera.position.lerp(new THREE.Vector3(actorPos.x * 0.25 + 4, 48, 38), 0.08);
      this.camera.lookAt(actorPos.x * 0.2 + 4, 0, -4);
    } else if (this.talkMode && this.customerMesh) {
      // Wide cinematic front-facing 3D view: owner LEFT facing RIGHT, product CENTER, customer RIGHT facing LEFT!
      const camPos = new THREE.Vector3(0.0, 1.95, 5.15);
      const lookAt = new THREE.Vector3(0.0, 1.25, 0.1);
      this.camera.position.lerp(camPos, 0.12);
      this.camera.lookAt(lookAt);
    } else {
      // Wide open-world framing with gentle cinema-camera breathing drift!
      const swayX = Math.sin(t * 0.45) * 0.35;
      const swayY = Math.cos(t * 0.38) * 0.14;
      const distZ = this.drivingMode ? 19.5 : 22.8;
      const distY = (this.drivingMode ? 11.2 : 12.6) + swayY;
      const lookOffsetZ = this.drivingMode ? -1.4 : 2.2;
      this.camera.position.lerp(new THREE.Vector3(actorPos.x * 0.82 + swayX, distY, actorPos.z + distZ), 0.08);
      this.camera.lookAt(actorPos.x * 0.82, 1.4, actorPos.z + lookOffsetZ);
    }

    this.renderer.render(this.scene, this.camera);
  }
}

window.MBE_SCENE = null;
window.MBE_WORLD_PLOTS = WORLD_PLOTS;
window.addEventListener("DOMContentLoaded", () => {
  const el = document.getElementById("scene-container");
  if (el) {
    try { window.MBE_SCENE = new BusinessCity3D(el); }
    catch (err) {
      console.error("3D Scene init error:", err);
      el.style.background = "linear-gradient(#38bdf8, #4ade80)";
    }
  }
});
