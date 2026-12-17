// Entry for the trimmed three.js bundle in assets/vendor/three.min.js: only what scene.js uses.
// Rebuild with tools/build-three.sh after scene.js starts using another three.js class.
export {
  Box3, BoxGeometry, CanvasTexture, CircleGeometry, Clock, ConeGeometry, CylinderGeometry, DirectionalLight,
  DoubleSide, ExtrudeGeometry, Fog, Group, HemisphereLight, LatheGeometry, MathUtils, Mesh, MeshBasicMaterial,
  MeshPhysicalMaterial, MeshStandardMaterial, NeutralToneMapping, PerspectiveCamera, Plane, PlaneGeometry,
  PMREMGenerator, Raycaster, RingGeometry, Scene, ShadowMaterial, Shape, SphereGeometry, SRGBColorSpace,
  TorusGeometry, Vector2, Vector3, VSMShadowMap, WebGLRenderer,
} from 'three';
export { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
