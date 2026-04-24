<template>
  <canvas ref="canvas" class="w-full h-full block"></canvas>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader'

const props = defineProps({ item: Object })
const canvas = ref(null)

let renderer, scene, camera, rafId, model

const GLB_MODELS = {
  sofa:  '/models/sofa.glb',
  chair: '/models/silla_gamer.glb',
  table: '/models/mesa.glb',
  bed:   '/models/cama.glb',
  shelf: '/models/estanteria.glb',
  tv:    '/models/Television.glb',
  plant: '/models/planta.glb',
  lamp:  '/models/lampara.glb'
}

const normalizeModel = (obj, targetSize) => {
  const box = new THREE.Box3().setFromObject(obj)
  const dim = box.getSize(new THREE.Vector3())
  const maxDim = Math.max(dim.x, dim.y, dim.z)
  if (maxDim === 0) return
  obj.scale.setScalar(targetSize / maxDim)
  box.setFromObject(obj)
  const center = box.getCenter(new THREE.Vector3())
  obj.position.x -= center.x
  obj.position.z -= center.z
  obj.position.y -= box.min.y
}

const createGeometry = (type, color) => {
  const group = new THREE.Group()
  const mat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 })

  switch (type) {
    case 'bed': {
      const m = new THREE.Mesh(new THREE.BoxGeometry(2, 0.3, 1.5), mat(color))
      m.position.y = 0.5
      group.add(m)
      const h = new THREE.Mesh(new THREE.BoxGeometry(2, 0.8, 0.1), mat(color))
      h.position.set(0, 0.65, -0.75)
      group.add(h)
      break
    }
    case 'shelf': {
      for (let i = 0; i < 4; i++) {
        const s = new THREE.Mesh(new THREE.BoxGeometry(1, 0.05, 0.4), mat(color))
        s.position.y = i * 0.4 + 0.2
        group.add(s)
      }
      break
    }
    case 'tv': {
      const sc = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.7, 0.1), mat(color))
      sc.position.y = 0.8
      group.add(sc)
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), mat(color))
      st.position.y = 0.15
      group.add(st)
      break
    }
    case 'plant': {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.3, 16), mat(0x8B4513))
      pot.position.y = 0.15
      group.add(pot)
      const pl = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 8), mat(color))
      pl.position.y = 0.5
      group.add(pl)
      break
    }
    case 'lamp': {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 16), mat(0x444444))
      base.position.y = 0.025
      group.add(base)
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 8), mat(0x666666))
      pole.position.y = 0.5
      group.add(pole)
      const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 0.3, 16), mat(color))
      shade.position.y = 1.15
      group.add(shade)
      break
    }
    default: {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat(color))
      mesh.position.y = 0.5
      group.add(mesh)
    }
  }
  return group
}

onMounted(() => {
  renderer = new THREE.WebGLRenderer({ canvas: canvas.value, antialias: true, alpha: true })
  renderer.setSize(120, 120, false)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))

  scene = new THREE.Scene()
  camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100)
  camera.position.set(2.5, 2, 2.5)
  camera.lookAt(0, 0.6, 0)

  scene.add(new THREE.AmbientLight(0xffffff, 0.85))
  const dl = new THREE.DirectionalLight(0xffffff, 0.9)
  dl.position.set(3, 5, 3)
  scene.add(dl)
  const fill = new THREE.DirectionalLight(0xffffff, 0.3)
  fill.position.set(-3, 2, -3)
  scene.add(fill)

  if (GLB_MODELS[props.item.type]) {
    const loader = new GLTFLoader()
    loader.load(GLB_MODELS[props.item.type], (gltf) => {
      model = gltf.scene
      normalizeModel(model, 1.5)
      scene.add(model)
    })
  } else {
    model = createGeometry(props.item.type, props.item.color)
    normalizeModel(model, 1.5)
    scene.add(model)
  }

  const frameInterval = 1000 / 24
  let lastTime = 0
  const loop = (time = 0) => {
    rafId = requestAnimationFrame(loop)
    if (time - lastTime < frameInterval) return
    lastTime = time
    if (model) model.rotation.y += 0.03
    renderer.render(scene, camera)
  }
  loop()
})

onUnmounted(() => {
  cancelAnimationFrame(rafId)
  renderer?.dispose()
})
</script>
