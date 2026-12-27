// Colorful cartoon-realistic 3D virtual city powered by local Three.js!
// Zero external CDN calls required.
import * as THREE from "./vendor/three.module.js";

class BusinessCity3D {
  constructor(container) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.5, 220);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    container.appendChild(this.renderer.domElement);

    this.clock = new THREE.Clock();
    this.keys = {};
    this.joystickVec = { x: 0, z: 0 };
    this.walkTarget = null;
    this.orbitMode = true; // splash orbit until game starts
    this.timeMode = 0; // 0 = sunny day, 1 = golden sunset, 2 = starry night
    this.rainEnabled = false;
    this.interactables = [];
    this.onBuildingClick = null;
    this.upgradeMeshes = {};
    this.customerMesh = null;
    this.customerState = "hidden"; // hidden | walking_in | waiting | happy | leaving
    this.customerTargetZ = 1.5;
    this.cars = [];
    this.nightLights = [];
    this.shopWindows = [];
    this.starsMesh = null;
    this.rainPoints = null;
    this.spinnerToy = null;
    this.mascotTail = null;
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.groundMesh = null;

    this._buildLights();
    this._buildWorld();
    this._buildPlayerAvatar({ shirt: "#ff6b35", skin: "#f1c27d", hair: "#2d1b0e", accessory: "cap" });
    this._buildRainAndStars();
    this._bindEvents();
    this.applyTimeMode(0);
    this._animate();
  }

  _mat(color, rough = 0.72, metal = 0.05, emissive = 0x000000, emissiveIntensity = 0) {
    return new THREE.MeshStandardMaterial({
      color, roughness: rough, metalness: metal, emissive, emissiveIntensity,
    });
  }

  _addBox(w, h, d, color, x, y, z, parent = this.scene, castShadow = true) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), this._mat(color));
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  _buildLights() {
    this.hemi = new THREE.HemisphereLight(0xdff4ff, 0x7cb342, 0.9);
    this.scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight(0xfff6dc, 1.85);
    this.sun.position.set(18, 28, 16);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.camera.near = 2;
    this.sun.shadow.camera.far = 90;
    const s = 28;
    this.sun.shadow.camera.left = -s;
    this.sun.shadow.camera.right = s;
    this.sun.shadow.camera.top = s;
    this.sun.shadow.camera.bottom = -s;
    this.scene.add(this.sun);

    this.scene.fog = new THREE.Fog(0x87d8ff, 42, 120);
  }

  _buildWorld() {
    // Lush grass ground
    const ground = new THREE.Mesh(
      new THREE.CylinderGeometry(75, 75, 1, 48),
      this._mat(0x6bd06e, 0.95)
    );
    ground.position.y = -0.5;
    ground.receiveShadow = true;
    this.scene.add(ground);
    this.groundMesh = ground;

    // Sunny paved plaza
    this._addBox(24, 0.08, 16, 0xf1ece1, 0, 0.02, -1, this.scene, false);

    // Asphalt main road
    this._addBox(120, 0.06, 6.2, 0x3b4452, 0, 0.03, 9.2, this.scene, false);
    // Cross road
    this._addBox(5.2, 0.06, 80, 0x3b4452, -13.5, 0.03, 0, this.scene, false);

    // Road lane dashes
    for (let x = -46; x <= 46; x += 4) {
      this._addBox(1.8, 0.02, 0.24, 0xfde047, x, 0.075, 9.2, this.scene, false);
    }
    // Zebra crossing in front of Toy Shop
    for (let i = -2; i <= 2; i++) {
      this._addBox(0.55, 0.02, 4.6, 0xffffff, i * 1.1, 0.075, 9.2, this.scene, false);
    }

    // === HERO TOY SHOP (Center) ===
    const toyShop = this._buildToyShop();
    toyShop.position.set(0, 0, -4.5);
    toyShop.userData = { buildingId: "toy_shop", panel: "shop" };
    this.scene.add(toyShop);
    this.interactables.push(toyShop);

    // === SUPPLIER WAREHOUSE (Left) ===
    const depot = this._buildSupplierDepot();
    depot.position.set(-8.6, 0, -3.5);
    depot.userData = { buildingId: "suppliers", panel: "suppliers" };
    this.scene.add(depot);
    this.interactables.push(depot);

    // === BANK & FINANCE HUB (Right) ===
    const bank = this._buildBank();
    bank.position.set(8.8, 0, -3.6);
    bank.userData = { buildingId: "finances", panel: "finances" };
    this.scene.add(bank);
    this.interactables.push(bank);

    // === FUTURE DISTRICT: BAKERY & GROCERY (Far Left) ===
    const bakery = this._buildSimpleShop(0xfde68a, 0xef4444, 4.2, 3.2, 3.6);
    bakery.position.set(-19.5, 0, -4.0);
    bakery.userData = { buildingId: "roadmap", panel: "roadmap" };
    this.scene.add(bakery);
    this.interactables.push(bakery);

    const grocery = this._buildSimpleShop(0xa7f3d0, 0x16a34a, 4.4, 3.0, 3.8);
    grocery.position.set(-19.5, 0, 2.5);
    grocery.userData = { buildingId: "roadmap", panel: "roadmap" };
    this.scene.add(grocery);
    this.interactables.push(grocery);

    // === FUTURE DISTRICT: MALL & CORPORATE SKYLINE (Back) ===
    const mall = this._buildTower(6.5, 7.5, 5.2, 0x93c5fd, 0x2563eb);
    mall.position.set(17.5, 0, -10.5);
    mall.userData = { buildingId: "roadmap", panel: "roadmap" };
    this.scene.add(mall);
    this.interactables.push(mall);

    const hq = this._buildTower(5.5, 11.5, 5.5, 0xc4b5fd, 0x7c3aed);
    hq.position.set(9.5, 0, -16.5);
    hq.userData = { buildingId: "roadmap", panel: "roadmap" };
    this.scene.add(hq);

    const apt = this._buildTower(5.0, 8.2, 4.8, 0xfecdd3, 0xf43f5e);
    apt.position.set(-6.5, 0, -16.5);
    this.scene.add(apt);

    const house1 = this._buildSimpleShop(0xffedd5, 0xf97316, 4.0, 2.6, 3.6);
    house1.position.set(0, 0, -16.5);
    this.scene.add(house1);

    const academy = this._buildSimpleShop(0xe0e7ff, 0x4f46e5, 4.5, 3.4, 3.8);
    academy.position.set(16.8, 0, -2.5);
    academy.userData = { buildingId: "academy", panel: "academy" };
    this.scene.add(academy);
    this.interactables.push(academy);

    // Park Fountain on South Plaza
    this._buildFountain(0, 0, 16.5);

    // Trees & Street Lamps
    const treeCoords = [
      [-11, 4.5], [11.5, 4.5], [-23, 13], [22, 13], [23, -4], [-25, -10],
      [4, -12], [-4, -12], [18, 14], [-6, 15.5], [6, 15.5], [-19, 15],
    ];
    treeCoords.forEach(([x, z], idx) => this._buildTree(x, z, 0.85 + (idx % 3) * 0.18));

    [[-5.5, 5.4], [5.5, 5.4], [-11, 13], [11, 13]].forEach(([x, z]) => this._buildStreetLamp(x, z));

    // Moving Vehicles on Main Road
    this.cars.push(this._buildCar(0xef4444, -22, 8.0, 1, 5.2));
    this.cars.push(this._buildCar(0xfacc15, 18, 10.4, -1, 4.4));
    this.cars.push(this._buildCar(0x38bdf8, -5, 10.4, -1, 6.2));
  }

  _buildToyShop() {
    const g = new THREE.Group();
    // Main cream building
    this._addBox(6.8, 4.2, 4.8, 0xfff7ed, 0, 2.1, 0, g);
    // Colorful trim roof
    this._addBox(7.3, 0.55, 5.3, 0xff6b35, 0, 4.45, 0, g);
    this._addBox(6.0, 0.65, 4.2, 0xfbbf24, 0, 5.0, 0, g);

    // Striped red & white awning
    for (let i = 0; i < 7; i++) {
      const col = i % 2 === 0 ? 0xff4d4f : 0xffffff;
      const stripe = this._addBox(0.95, 0.18, 1.8, col, -2.85 + i * 0.95, 2.55, 3.0, g);
      stripe.rotation.x = 0.35;
    }

    // Glowing display windows
    const winMat = this._mat(0x93c5fd, 0.2, 0.1, 0xfde68a, 0.15);
    this.shopWindows.push(winMat);
    const leftWin = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.6, 0.12), winMat);
    leftWin.position.set(-2.0, 1.4, 2.42);
    g.add(leftWin);
    const rightWin = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.6, 0.12), winMat);
    rightWin.position.set(2.0, 1.4, 2.42);
    g.add(rightWin);

    // Door
    this._addBox(1.3, 2.2, 0.14, 0x0ea5e9, 0, 1.1, 2.42, g);
    // Outdoor counter mat
    this._addBox(2.4, 0.06, 1.4, 0xffb703, 0, 0.04, 3.4, g, false);

    // Spinning Giant Toy Star on roof
    const starGeo = new THREE.OctahedronGeometry(0.85, 0);
    const star = new THREE.Mesh(starGeo, this._mat(0xfde047, 0.3, 0.3, 0xf59e0b, 0.4));
    star.position.set(0, 6.2, 0);
    star.castShadow = true;
    g.add(star);
    this.spinnerToy = star;

    // === UNLOCKABLE 3D UPGRADES (shown when player buys them!) ===
    // 1. Display Shelf
    const shelf = new THREE.Group();
    this._addBox(1.8, 0.85, 0.65, 0xd97706, 0, 0.42, 0, shelf);
    this._addBox(0.35, 0.35, 0.35, 0xef4444, -0.5, 1.0, 0, shelf);
    this._addBox(0.35, 0.35, 0.35, 0x3b82f6, 0, 1.0, 0, shelf);
    this._addBox(0.35, 0.35, 0.35, 0x10b981, 0.5, 1.0, 0, shelf);
    shelf.position.set(-2.3, 0, 3.5);
    shelf.visible = false;
    g.add(shelf);
    this.upgradeMeshes["rew_display_shelf"] = shelf;

    // 2. Delivery Bicycle
    const bike = new THREE.Group();
    const wheelGeo = new THREE.TorusGeometry(0.36, 0.08, 8, 16);
    const w1 = new THREE.Mesh(wheelGeo, this._mat(0x1e293b));
    w1.position.set(-0.55, 0.4, 0);
    bike.add(w1);
    const w2 = new THREE.Mesh(wheelGeo, this._mat(0x1e293b));
    w2.position.set(0.55, 0.4, 0);
    bike.add(w2);
    this._addBox(1.1, 0.12, 0.12, 0x22c55e, 0, 0.72, 0, bike);
    this._addBox(0.55, 0.48, 0.5, 0xff6b35, -0.45, 0.98, 0, bike); // delivery box
    bike.position.set(2.8, 0, 3.5);
    bike.visible = false;
    g.add(bike);
    this.upgradeMeshes["rew_bicycle"] = bike;

    // 3. LED Glow Signboard
    const led = new THREE.Group();
    const ledMat = this._mat(0x22d3ee, 0.2, 0.2, 0x06b6d4, 1.4);
    const board = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.75, 0.25), ledMat);
    board.position.set(0, 4.95, 2.35);
    led.add(board);
    led.visible = false;
    g.add(led);
    this.upgradeMeshes["rew_shop_sign"] = led;

    // 4. Shop Mascot Puppy
    const pup = new THREE.Group();
    this._addBox(0.55, 0.42, 0.75, 0xd97706, 0, 0.35, 0, pup);
    this._addBox(0.42, 0.42, 0.42, 0xf59e0b, 0, 0.65, 0.35, pup);
    const tail = this._addBox(0.12, 0.35, 0.12, 0xd97706, 0, 0.58, -0.42, pup);
    this.mascotTail = tail;
    pup.position.set(1.6, 0, 3.6);
    pup.visible = false;
    g.add(pup);
    this.upgradeMeshes["rew_pet_pup"] = pup;

    return g;
  }

  _buildSupplierDepot() {
    const g = new THREE.Group();
    this._addBox(5.6, 3.4, 4.6, 0xe0f2fe, 0, 1.7, 0, g);
    this._addBox(6.0, 0.45, 5.0, 0x0284c7, 0, 3.6, 0, g);
    this._addBox(2.8, 2.1, 0.14, 0xf59e0b, 0, 1.05, 2.32, g);
    // Crates outside
    this._addBox(0.9, 0.9, 0.9, 0xb45309, -2.0, 0.45, 2.9, g);
    this._addBox(0.75, 0.75, 0.75, 0xd97706, -1.9, 1.25, 2.9, g);
    this._addBox(0.85, 0.85, 0.85, 0x92400e, 1.9, 0.42, 2.9, g);
    return g;
  }

  _buildBank() {
    const g = new THREE.Group();
    this._addBox(5.4, 4.0, 4.5, 0xf8fafc, 0, 2.0, 0, g);
    this._addBox(5.9, 0.5, 5.0, 0x1d4ed8, 0, 4.25, 0, g);
    this._addBox(4.2, 0.65, 3.4, 0x2563eb, 0, 4.8, 0, g);
    for (let i = -1; i <= 1; i++) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 3.2, 10), this._mat(0xe2e8f0));
      col.position.set(i * 1.4, 1.6, 2.45);
      col.castShadow = true;
      g.add(col);
    }
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.15, 20), this._mat(0xfbbf24, 0.25, 0.65));
    coin.rotation.x = Math.PI / 2;
    coin.position.set(0, 5.65, 0);
    g.add(coin);
    return g;
  }

  _buildSimpleShop(wallColor, roofColor, w, h, d) {
    const g = new THREE.Group();
    this._addBox(w, h, d, wallColor, 0, h / 2, 0, g);
    this._addBox(w + 0.4, 0.4, d + 0.4, roofColor, 0, h + 0.2, 0, g);
    this._addBox(1.1, 1.7, 0.12, 0x475569, 0, 0.85, d / 2 + 0.04, g);
    return g;
  }

  _buildTower(w, h, d, wallColor, accentColor) {
    const g = new THREE.Group();
    this._addBox(w, h, d, wallColor, 0, h / 2, 0, g);
    this._addBox(w + 0.3, 0.5, d + 0.3, accentColor, 0, h + 0.25, 0, g);
    const winMat = this._mat(0xe0f2fe, 0.2, 0.2, 0xfef08a, 0.2);
    this.shopWindows.push(winMat);
    for (let y = 1.6; y < h - 1; y += 1.6) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(w - 0.8, 0.6, d + 0.08), winMat);
      strip.position.set(0, y, 0);
      g.add(strip);
    }
    return g;
  }

  _buildTree(x, z, scale = 1) {
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 1.4, 7), this._mat(0x8d5524));
    trunk.position.y = 0.7;
    trunk.castShadow = true;
    g.add(trunk);
    const crown1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.05, 1), this._mat(0x22c55e));
    crown1.position.y = 2.05;
    crown1.castShadow = true;
    g.add(crown1);
    const crown2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 1), this._mat(0x4ade80));
    crown2.position.set(0.3, 2.75, 0.2);
    g.add(crown2);
    g.scale.setScalar(scale);
    g.position.set(x, 0, z);
    this.scene.add(g);
  }

  _buildStreetLamp(x, z) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 3.6, 8), this._mat(0x334155));
    pole.position.set(x, 1.8, z);
    pole.castShadow = true;
    this.scene.add(pole);
    const bulbMat = this._mat(0xfef08a, 0.2, 0.1, 0xfbbf24, 0.2);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 12), bulbMat);
    bulb.position.set(x, 3.7, z);
    this.scene.add(bulb);
    const light = new THREE.PointLight(0xffd166, 0, 12);
    light.position.set(x, 3.5, z);
    this.scene.add(light);
    this.nightLights.push({ light, bulbMat });
  }

  _buildFountain(x, y, z) {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.5, 20), this._mat(0xe2e8f0));
    base.position.set(x, y + 0.25, z);
    base.receiveShadow = true;
    this.scene.add(base);
    const water = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 1.85, 0.3, 20), this._mat(0x38bdf8, 0.15, 0.2));
    water.position.set(x, y + 0.42, z);
    this.scene.add(water);
    const spout = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.2, 12), this._mat(0xbae6fd, 0.1));
    spout.position.set(x, y + 1.1, z);
    this.scene.add(spout);
  }

  _buildCar(color, x, z, dir, speed) {
    const g = new THREE.Group();
    this._addBox(2.4, 0.72, 1.35, color, 0, 0.55, 0, g);
    this._addBox(1.3, 0.58, 1.18, 0xf8fafc, -0.1, 1.12, 0, g);
    for (const wx of [-0.75, 0.75]) {
      for (const wz of [-0.68, 0.68]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 12), this._mat(0x1e293b));
        wheel.rotation.x = Math.PI / 2;
        wheel.position.set(wx, 0.28, wz);
        g.add(wheel);
      }
    }
    g.position.set(x, 0, z);
    g.rotation.y = dir > 0 ? 0 : Math.PI;
    this.scene.add(g);
    return { mesh: g, dir, speed };
  }

  _makeCharacter(cfg = {}) {
    const g = new THREE.Group();
    const shirt = cfg.shirt || "#ff6b35";
    const skin = cfg.skin || "#f1c27d";
    const hair = cfg.hair || "#2d1b0e";

    const legL = this._addBox(0.26, 0.55, 0.26, 0x1e3a8a, -0.18, 0.28, 0, g);
    const legR = this._addBox(0.26, 0.55, 0.26, 0x1e3a8a, 0.18, 0.28, 0, g);
    this._addBox(0.72, 0.78, 0.44, shirt, 0, 0.92, 0, g);
    const armL = this._addBox(0.22, 0.62, 0.22, shirt, -0.5, 0.92, 0, g);
    const armR = this._addBox(0.22, 0.62, 0.22, shirt, 0.5, 0.92, 0, g);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 16), this._mat(skin));
    head.position.y = 1.66;
    head.castShadow = true;
    g.add(head);
    const hairMesh = new THREE.Mesh(new THREE.SphereGeometry(0.37, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), this._mat(hair));
    hairMesh.position.y = 1.72;
    g.add(hairMesh);

    if (cfg.accessory === "cap") {
      const cap = this._addBox(0.78, 0.16, 0.85, 0xfbbf24, 0, 1.98, 0.08, g);
      cap.castShadow = false;
    } else if (cfg.accessory === "crown") {
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.28, 6), this._mat(0xfacc15, 0.25, 0.7));
      crown.position.y = 2.08;
      g.add(crown);
    }
    g.userData = { legL, legR, armL, armR };
    return g;
  }

  _buildPlayerAvatar(cfg) {
    if (this.playerMesh) {
      const pos = this.playerMesh.position.clone();
      this.scene.remove(this.playerMesh);
      this.playerMesh = this._makeCharacter(cfg);
      this.playerMesh.position.copy(pos);
    } else {
      this.playerMesh = this._makeCharacter(cfg);
      this.playerMesh.position.set(0, 0, 2.2);
    }
    this.scene.add(this.playerMesh);
  }

  updateAvatar(cfg) {
    this._buildPlayerAvatar(cfg);
  }

  setOwnedRewards(rewardIds = []) {
    const owned = new Set(rewardIds);
    Object.entries(this.upgradeMeshes).forEach(([id, mesh]) => {
      mesh.visible = owned.has(id);
    });
  }

  spawnCustomerVisual(shirtColor = "#3b82f6") {
    if (this.customerMesh) this.scene.remove(this.customerMesh);
    const mesh = this._makeCharacter({ shirt: shirtColor, skin: "#e0ac69", hair: "#1f2937" });
    mesh.position.set(6.5, 0, 6.2);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.75, 24),
      new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.06;
    mesh.add(ring);
    this.scene.add(mesh);
    this.customerMesh = mesh;
    this.customerState = "walking_in";
  }

  celebrateCustomer() {
    this.customerState = "happy";
    setTimeout(() => {
      this.customerState = "leaving";
    }, 1200);
  }

  dismissCustomer() {
    this.customerState = "leaving";
  }

  _buildRainAndStars() {
    // Stars
    const starPos = [];
    for (let i = 0; i < 240; i++) {
      starPos.push((Math.random() - 0.5) * 140, 22 + Math.random() * 35, (Math.random() - 0.5) * 140);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.Float32BufferAttribute(starPos, 3));
    this.starsMesh = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.45 }));
    this.starsMesh.visible = false;
    this.scene.add(this.starsMesh);

    // Rain
    const rainPos = [];
    for (let i = 0; i < 700; i++) {
      rainPos.push((Math.random() - 0.5) * 55, Math.random() * 28, (Math.random() - 0.5) * 45);
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute("position", new THREE.Float32BufferAttribute(rainPos, 3));
    this.rainPoints = new THREE.Points(
      rainGeo,
      new THREE.PointsMaterial({ color: 0xbae6fd, size: 0.16, transparent: true, opacity: 0.78 })
    );
    this.rainPoints.visible = false;
    this.scene.add(this.rainPoints);
  }

  applyTimeMode(mode) {
    this.timeMode = mode % 3;
    const isNight = this.timeMode === 2;
    const isSunset = this.timeMode === 1;
    if (this.rainEnabled) {
      this.scene.background = new THREE.Color(0x526b82);
      this.scene.fog.color.set(0x526b82);
      this.sun.intensity = 0.7;
      this.hemi.intensity = 0.55;
    } else if (isNight) {
      this.scene.background = new THREE.Color(0x0f172a);
      this.scene.fog.color.set(0x0f172a);
      this.sun.intensity = 0.35;
      this.sun.color.set(0x93c5fd);
      this.hemi.intensity = 0.3;
    } else if (isSunset) {
      this.scene.background = new THREE.Color(0xfb923c);
      this.scene.fog.color.set(0xfb923c);
      this.sun.intensity = 1.45;
      this.sun.color.set(0xffb703);
      this.hemi.intensity = 0.7;
    } else {
      this.scene.background = new THREE.Color(0x7fd4ff);
      this.scene.fog.color.set(0x7fd4ff);
      this.sun.intensity = 1.85;
      this.sun.color.set(0xfff6dc);
      this.hemi.intensity = 0.9;
    }
    if (this.starsMesh) this.starsMesh.visible = isNight && !this.rainEnabled;
    this.nightLights.forEach(({ light, bulbMat }) => {
      light.intensity = isNight || isSunset ? 1.8 : 0;
      bulbMat.emissiveIntensity = isNight || isSunset ? 1.8 : 0.15;
    });
    this.shopWindows.forEach((m) => {
      m.emissiveIntensity = isNight ? 1.1 : isSunset ? 0.55 : 0.1;
    });
  }

  setRain(enabled) {
    this.rainEnabled = Boolean(enabled);
    if (this.rainPoints) this.rainPoints.visible = this.rainEnabled;
    this.applyTimeMode(this.timeMode);
  }

  setQuality(quality) {
    if (quality === "low") {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
    } else if (quality === "high") {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.shadowMap.enabled = true;
    } else {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      this.renderer.shadowMap.enabled = true;
    }
  }

  setOrbitMode(flag) {
    this.orbitMode = flag;
  }

  setJoystick(x, z) {
    this.joystickVec.x = x;
    this.joystickVec.z = z;
  }

  _bindEvents() {
    window.addEventListener("resize", () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
    window.addEventListener("keydown", (e) => {
      if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) return;
      this.keys[e.key.toLowerCase()] = true;
    });
    window.addEventListener("keyup", (e) => {
      this.keys[e.key.toLowerCase()] = false;
    });

    this.renderer.domElement.addEventListener("pointerdown", (e) => {
      if (this.orbitMode) return;
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointer, this.camera);

      // Check building clicks first
      const bHits = this.raycaster.intersectObjects(this.interactables, true);
      if (bHits.length > 0 && this.onBuildingClick) {
        let obj = bHits[0].object;
        while (obj && !obj.userData.panel) obj = obj.parent;
        if (obj && obj.userData.panel) {
          this.onBuildingClick(obj.userData.panel);
          return;
        }
      }
      // Check customer click
      if (this.customerMesh && this.customerState === "waiting") {
        const cHits = this.raycaster.intersectObject(this.customerMesh, true);
        if (cHits.length > 0 && this.onBuildingClick) {
          this.onBuildingClick("customer");
          return;
        }
      }
      // Otherwise walk to clicked ground point
      if (this.groundMesh) {
        const gHits = this.raycaster.intersectObject(this.groundMesh);
        if (gHits.length > 0) {
          const pt = gHits[0].point;
          this.walkTarget = new THREE.Vector3(
            Math.max(-20, Math.min(20, pt.x)),
            0,
            Math.max(-2, Math.min(18, pt.z))
          );
        }
      }
    });
  }

  _animate() {
    requestAnimationFrame(() => this._animate());
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const t = this.clock.elapsedTime;

    // Spin toy star & wag mascot tail
    if (this.spinnerToy) {
      this.spinnerToy.rotation.y += dt * 1.4;
      this.spinnerToy.position.y = 6.2 + Math.sin(t * 2.5) * 0.16;
    }
    if (this.mascotTail) {
      this.mascotTail.rotation.z = Math.sin(t * 10) * 0.45;
    }

    // Move cars along road
    this.cars.forEach((c) => {
      c.mesh.position.x += c.dir * c.speed * dt;
      if (c.dir > 0 && c.mesh.position.x > 36) c.mesh.position.x = -36;
      if (c.dir < 0 && c.mesh.position.x < -36) c.mesh.position.x = 36;
    });

    // Rain animation
    if (this.rainEnabled && this.rainPoints) {
      const pos = this.rainPoints.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i) - dt * 22;
        if (y < 0) y = 26;
        pos.setY(i, y);
      }
      pos.needsUpdate = true;
    }

    // Player movement
    let dx = this.joystickVec.x;
    let dz = this.joystickVec.z;
    if (this.keys["w"] || this.keys["arrowup"]) dz -= 1;
    if (this.keys["s"] || this.keys["arrowdown"]) dz += 1;
    if (this.keys["a"] || this.keys["arrowleft"]) dx -= 1;
    if (this.keys["d"] || this.keys["arrowright"]) dx += 1;

    if (!this.orbitMode && this.playerMesh) {
      let moving = false;
      if (Math.hypot(dx, dz) > 0.1) {
        this.walkTarget = null;
        const len = Math.hypot(dx, dz);
        const speed = 7.2;
        this.playerMesh.position.x = Math.max(-22, Math.min(22, this.playerMesh.position.x + (dx / len) * speed * dt));
        this.playerMesh.position.z = Math.max(-1.5, Math.min(18, this.playerMesh.position.z + (dz / len) * speed * dt));
        this.playerMesh.rotation.y = Math.atan2(dx, dz);
        moving = true;
      } else if (this.walkTarget) {
        const diff = new THREE.Vector3().subVectors(this.walkTarget, this.playerMesh.position);
        diff.y = 0;
        if (diff.length() > 0.3) {
          diff.normalize();
          this.playerMesh.position.addScaledVector(diff, 6.8 * dt);
          this.playerMesh.rotation.y = Math.atan2(diff.x, diff.z);
          moving = true;
        } else {
          this.walkTarget = null;
        }
      }

      const ud = this.playerMesh.userData;
      if (moving) {
        ud.legL.rotation.x = Math.sin(t * 12) * 0.55;
        ud.legR.rotation.x = -Math.sin(t * 12) * 0.55;
        ud.armL.rotation.x = -Math.sin(t * 12) * 0.4;
        ud.armR.rotation.x = Math.sin(t * 12) * 0.4;
      } else {
        ud.legL.rotation.x = 0; ud.legR.rotation.x = 0;
        ud.armL.rotation.x = 0; ud.armR.rotation.x = 0;
      }
    }

    // Customer AI animation
    if (this.customerMesh) {
      if (this.customerState === "walking_in") {
        const target = new THREE.Vector3(1.1, 0, -0.3);
        const diff = new THREE.Vector3().subVectors(target, this.customerMesh.position);
        if (diff.length() > 0.35) {
          diff.normalize();
          this.customerMesh.position.addScaledVector(diff, 4.2 * dt);
          this.customerMesh.rotation.y = Math.atan2(diff.x, diff.z);
        } else {
          this.customerState = "waiting";
          this.customerMesh.rotation.y = Math.PI;
        }
      } else if (this.customerState === "waiting") {
        this.customerMesh.position.y = Math.abs(Math.sin(t * 3.2)) * 0.12;
      } else if (this.customerState === "happy") {
        this.customerMesh.position.y = Math.abs(Math.sin(t * 9)) * 0.65;
        this.customerMesh.rotation.y += dt * 4;
      } else if (this.customerState === "leaving") {
        this.customerMesh.position.x += dt * 4.5;
        this.customerMesh.position.z += dt * 2.0;
        this.customerMesh.rotation.y = Math.atan2(4.5, 2.0);
        if (this.customerMesh.position.x > 16) {
          this.scene.remove(this.customerMesh);
          this.customerMesh = null;
          this.customerState = "hidden";
        }
      }
    }

    // Camera positioning
    if (this.orbitMode) {
      const ang = t * 0.16;
      this.camera.position.set(Math.sin(ang) * 23, 12.5, Math.cos(ang) * 23 - 1);
      this.camera.lookAt(0, 2.0, -3.2);
    } else if (this.playerMesh) {
      const targetCam = new THREE.Vector3(
        this.playerMesh.position.x * 0.65,
        10.8,
        this.playerMesh.position.z + 15.2
      );
      this.camera.position.lerp(targetCam, 0.08);
      this.camera.lookAt(this.playerMesh.position.x * 0.5, 1.8, this.playerMesh.position.z - 2.6);
    }

    this.renderer.render(this.scene, this.camera);
  }
}

window.MBE_SCENE = null;
window.addEventListener("DOMContentLoaded", () => {
  const el = document.getElementById("scene-container");
  if (el) {
    try {
      window.MBE_SCENE = new BusinessCity3D(el);
    } catch (err) {
      console.error("3D Scene init error:", err);
      el.style.background = "linear-gradient(#7dd3fc, #4ade80)";
    }
  }
});
