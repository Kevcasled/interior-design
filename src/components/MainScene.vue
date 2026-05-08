<template>
  <div
    class="flex-1 relative overflow-hidden bg-[#f0ede8]"
    @drop="onDrop"
    @dragover="onDragOver"
    @dragleave="onDragLeave"
    @contextmenu.prevent
  >
    <canvas
      ref="canvasRef"
      class="w-full h-full block"
      :class="isInPlacementMode ? 'cursor-crosshair' : 'cursor-grab'"
    ></canvas>

    <!-- Indicador modo colocación -->
    <Transition name="controls-fade">
      <div v-if="isInPlacementMode" class="absolute top-[18px] left-1/2 -translate-x-1/2 flex items-center gap-2 px-5 py-[9px] bg-[#1a1a2e] text-white text-[0.82rem] font-medium rounded-full pointer-events-none whitespace-nowrap shadow-[0_4px_20px_rgba(26,26,46,0.25)]">
        <Crosshair :size="14" />
        Clic para colocar &nbsp;·&nbsp; <kbd class="bg-white/15 px-[7px] py-px rounded-[5px] font-[inherit] text-[0.78rem] border border-white/20">ESC</kbd> para cancelar
      </div>
    </Transition>

    <!-- Controles cuando hay un objeto seleccionado -->
    <Transition name="controls-fade">
      <div v-if="selectedObject" class="absolute bottom-6 left-1/2 -translate-x-1/2 bg-white border border-[#e8e4de] rounded-[18px] px-4 py-3 flex flex-col items-center gap-2.5 shadow-[0_8px_32px_rgba(0,0,0,0.12),0_2px_8px_rgba(0,0,0,0.06)] pointer-events-auto">
        <span class="text-[#6366f1] text-[0.72rem] font-bold uppercase tracking-[0.08em]">{{ selectedObject.userData.name || 'Objeto' }}</span>
        <div class="flex items-center gap-3">
          <div class="flex flex-col items-center gap-1">
            <label class="text-[0.65rem] font-bold uppercase tracking-[0.08em] text-[#9a9aaa]">Rotación</label>
            <div class="flex items-center bg-[#f5f2ee] border border-[#e0dbd4] rounded-lg overflow-hidden w-20">
              <input
                type="number"
                class="bg-transparent border-none outline-none text-[#1a1a2e] text-[0.9rem] font-semibold px-2 py-1.5 w-full text-right"
                v-model.number="rotationDeg"
                @change="applyRotationDeg"
                step="1"
                min="-360"
                max="360"
              />
              <span class="text-[#9a9aaa] text-[0.8rem] pr-2 pointer-events-none select-none">°</span>
            </div>
          </div>
          <div class="flex gap-1.5">
            <button class="flex items-center gap-1 px-3 py-[7px] border border-[#e8e4de] rounded-[10px] bg-[#f5f2ee] text-[#3a3a4a] text-[0.82rem] font-semibold cursor-pointer transition-all duration-150 hover:bg-[#eeeaf4] hover:border-[#c4bef0] hover:text-[#4f46e5] hover:-translate-y-px hover:shadow-[0_3px_10px_rgba(99,102,241,0.15)]" @click="quickRotate(-90)" title="Rotar -90°">
              <RotateCcw :size="16" />−90°
            </button>
            <button class="flex items-center gap-1 px-3 py-[7px] border border-[#e8e4de] rounded-[10px] bg-[#f5f2ee] text-[#3a3a4a] text-[0.82rem] font-semibold cursor-pointer transition-all duration-150 hover:bg-[#eeeaf4] hover:border-[#c4bef0] hover:text-[#4f46e5] hover:-translate-y-px hover:shadow-[0_3px_10px_rgba(99,102,241,0.15)]" @click="quickRotate(90)" title="Rotar +90°">
              <RotateCw :size="16" />+90°
            </button>
            <button class="flex items-center gap-1 px-3 py-[7px] border border-[#fecaca] rounded-[10px] bg-[#fff5f5] text-[#ef4444] text-[0.82rem] font-semibold cursor-pointer transition-all duration-150 hover:bg-[#fee2e2] hover:border-[#f87171] hover:text-[#dc2626]" @click="deleteSelected" title="Eliminar">
              <Trash2 :size="16" />Eliminar
            </button>
          </div>
        </div>
        <div class="text-[#b0acaa] text-[0.68rem]">Arrastra para mover • Clic en vacío para deseleccionar</div>
      </div>
    </Transition>
  </div>
</template>

<script setup>
import { ref, watch, onMounted, onUnmounted } from 'vue'
import { usePlacement } from '../composables/usePlacement'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader'
import { Crosshair, RotateCcw, RotateCw, Trash2 } from 'lucide-vue-next'

const canvasRef = ref(null)
const selectedObject = ref(null)
const isInPlacementMode = ref(false)
const rotationDeg = ref(0)

let scene, camera, renderer, controls, raycaster, mouse
let placedFurniture = []
let selectionHelper = null
let isPointerDownOnFurniture = false
let isMovingObject = false
let pointerDownPos = { x: 0, y: 0 }
const MOVE_THRESHOLD = 5
let ghostMesh = null
let cellHighlight = null
let currentPlacementItem = null
let isDraggingFromSidebar = false
const CELL_SIZE = 0.5

const { pendingItem } = usePlacement()
watch(pendingItem, (item) => {
  if (item) { enterPlacementMode(item); pendingItem.value = null }
})

const gltfLoader = new GLTFLoader()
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

onMounted(() => {
  initThreeJS()
  createRoom()
  addLighting()
  animate()

  window.addEventListener('resize', onWindowResize)
  window.addEventListener('keydown', onKeyDown)
  canvasRef.value.addEventListener('pointerdown', onPointerDown)
  canvasRef.value.addEventListener('pointermove', onPointerMove)
  canvasRef.value.addEventListener('pointerup', onPointerUp)
})

onUnmounted(() => {
  window.removeEventListener('resize', onWindowResize)
  window.removeEventListener('keydown', onKeyDown)
  if (canvasRef.value) {
    canvasRef.value.removeEventListener('pointerdown', onPointerDown)
    canvasRef.value.removeEventListener('pointermove', onPointerMove)
    canvasRef.value.removeEventListener('pointerup', onPointerUp)
  }
  if (renderer) renderer.dispose()
})

const initThreeJS = () => {
  scene = new THREE.Scene()
  scene.background = new THREE.Color(0xf0ede8)

  camera = new THREE.PerspectiveCamera(75, canvasRef.value.clientWidth / canvasRef.value.clientHeight, 0.1, 1000)
  camera.position.set(8, 8, 8)
  camera.lookAt(0, 0, 0)

  renderer = new THREE.WebGLRenderer({ canvas: canvasRef.value, antialias: true })
  renderer.setSize(canvasRef.value.clientWidth, canvasRef.value.clientHeight)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap

  controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.dampingFactor = 0.05
  controls.maxPolarAngle = Math.PI / 2 - 0.1

  raycaster = new THREE.Raycaster()
  mouse = new THREE.Vector2()
}

const createRoom = () => {
  const roomSize = 10
  const wallHeight = 5
  const wallThickness = 0.4

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(roomSize, roomSize),
    new THREE.MeshStandardMaterial({ color: 0xe8dcc4, roughness: 0.8, metalness: 0.1 })
  )
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  floor.name = 'floor'
  scene.add(floor)
  scene.add(new THREE.GridHelper(roomSize, 20, 0xd0d0d0, 0xe8e8e8))

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xfafafa, roughness: 0.9 })

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(roomSize + wallThickness, wallHeight, wallThickness), wallMat)
  backWall.position.set(-wallThickness / 2, wallHeight / 2, -(roomSize / 2 + wallThickness / 2))
  backWall.castShadow = true
  backWall.receiveShadow = true
  scene.add(backWall)

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(wallThickness, wallHeight, roomSize), wallMat)
  leftWall.position.set(-(roomSize / 2 + wallThickness / 2), wallHeight / 2, 0)
  leftWall.castShadow = true
  leftWall.receiveShadow = true
  scene.add(leftWall)
}

const addLighting = () => {
  scene.add(new THREE.AmbientLight(0xfff8f0, 1.1))

  const sun = new THREE.DirectionalLight(0xfff8f0, 1.0)
  sun.position.set(5, 10, 5)
  sun.castShadow = true
  sun.shadow.camera.left = -10
  sun.shadow.camera.right = 10
  sun.shadow.camera.top = 10
  sun.shadow.camera.bottom = -10
  sun.shadow.mapSize.width = 2048
  sun.shadow.mapSize.height = 2048
  scene.add(sun)

  const fill = new THREE.DirectionalLight(0xffffff, 0.3)
  fill.position.set(-5, 5, -5)
  scene.add(fill)
}

const createGhostMesh = () => {
  const ghostMat = new THREE.MeshStandardMaterial({
    color: 0x3b82f6, transparent: true, opacity: 0.5, depthWrite: false
  })
  const group = new THREE.Group()
  group.name = 'ghost'
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.2, 1.5), ghostMat)
  mesh.position.y = 0.6
  group.add(mesh)
  return group
}

const createCellHighlight = () => {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.MeshBasicMaterial({
      color: 0x3b82f6, transparent: true, opacity: 0.18,
      depthWrite: false, side: THREE.DoubleSide
    })
  )
  mesh.rotation.x = -Math.PI / 2
  mesh.position.y = 0.006
  mesh.name = 'cellHighlight'
  return mesh
}

const showGhost = (item) => {
  removeGhost()
  currentPlacementItem = item
  ghostMesh = createGhostMesh()
  ghostMesh.visible = false
  scene.add(ghostMesh)
  cellHighlight = createCellHighlight()
  cellHighlight.visible = false
  scene.add(cellHighlight)
}

const removeGhost = () => {
  if (ghostMesh) { scene.remove(ghostMesh); ghostMesh = null }
  if (cellHighlight) { scene.remove(cellHighlight); cellHighlight = null }
  currentPlacementItem = null
  isDraggingFromSidebar = false
}

const updateGhostPosition = (clientX, clientY) => {
  if (!ghostMesh) return
  const rect = canvasRef.value.getBoundingClientRect()
  mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1
  mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1
  raycaster.setFromCamera(mouse, camera)
  const floor = scene.children.find(c => c.name === 'floor')
  if (!floor) return
  const hits = raycaster.intersectObject(floor)
  if (!hits.length) return
  const p = hits[0].point
  ghostMesh.position.x = p.x
  ghostMesh.position.z = p.z
  ghostMesh.visible = true

  // Colorear el ghost según si hay solapamiento (rojo = bloqueado, azul = libre)
  const overlapping = checkOverlap(p)
  const ghostColor = overlapping ? 0xef4444 : 0x3b82f6
  ghostMesh.traverse(child => {
    if (child.isMesh) child.material.color.set(ghostColor)
  })

  if (cellHighlight) {
    cellHighlight.position.x = Math.round(p.x / CELL_SIZE) * CELL_SIZE
    cellHighlight.position.z = Math.round(p.z / CELL_SIZE) * CELL_SIZE
    cellHighlight.visible = true
    cellHighlight.material.color.set(ghostColor)
  }
}

const enterPlacementMode = (item) => {
  isInPlacementMode.value = true
  showGhost(item)
  controls.enabled = false
}

const exitPlacementMode = () => {
  isInPlacementMode.value = false
  removeGhost()
  controls.enabled = true
}

const placeFurnitureAtGhost = () => {
  if (!ghostMesh || !currentPlacementItem) return
  const pos = ghostMesh.position.clone()
  if (checkOverlap(pos)) return  // bloqueado por colisión
  const item = currentPlacementItem
  if (GLB_MODELS[item.type]) {
    loadGLBModel(GLB_MODELS[item.type], pos, item)
  }
}

const onKeyDown = (event) => {
  if (event.key === 'Escape' && isInPlacementMode.value) exitPlacementMode()
}

const checkOverlap = (pos, excludeObj = null) => {
  const half = 0.75  // mitad del footprint estándar (1.5 unidades)
  for (const obj of placedFurniture) {
    if (obj === excludeObj) continue
    const box = new THREE.Box3().setFromObject(obj)
    if (pos.x + half > box.min.x && pos.x - half < box.max.x &&
        pos.z + half > box.min.z && pos.z - half < box.max.z) {
      return true
    }
  }
  return false
}

const normalizeModel = (model, targetSize) => {
  const box = new THREE.Box3().setFromObject(model)
  const maxDim = Math.max(...box.getSize(new THREE.Vector3()).toArray())
  model.scale.setScalar(targetSize / maxDim)
  box.setFromObject(model)
  const center = box.getCenter(new THREE.Vector3())
  model.position.x -= center.x
  model.position.z -= center.z
  model.position.y -= box.min.y
}

const loadGLBModel = (path, dropPosition, furnitureData, targetSize = 1.5) => {
  gltfLoader.load(
    path,
    (gltf) => {
      const model = gltf.scene
      model.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true
          child.receiveShadow = true
        }
      })

      normalizeModel(model, targetSize)
      model.position.x += dropPosition.x
      model.position.z += dropPosition.z
      model.userData = { ...furnitureData, draggable: true }

      scene.add(model)
      placedFurniture.push(model)
    },
    undefined,
    (error) => console.error('Error cargando modelo GLB:', error)
  )
}

const onDragOver = (event) => {
  event.preventDefault()
  event.dataTransfer.dropEffect = 'copy'
  if (!isDraggingFromSidebar) {
    isDraggingFromSidebar = true
    showGhost(null)
  }
  updateGhostPosition(event.clientX, event.clientY)
}

const onDragLeave = (event) => {
  if (!canvasRef.value.contains(event.relatedTarget)) {
    if (ghostMesh) ghostMesh.visible = false
    if (cellHighlight) cellHighlight.visible = false
  }
}

const onDrop = (event) => {
  event.preventDefault()
  try {
    const furnitureData = JSON.parse(event.dataTransfer.getData('furniture'))
    let dropPosition
    if (ghostMesh?.visible) {
      dropPosition = ghostMesh.position.clone()
    } else {
      const rect = canvasRef.value.getBoundingClientRect()
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1
      raycaster.setFromCamera(mouse, camera)
      const floor = scene.children.find(c => c.name === 'floor')
      if (!floor) { removeGhost(); return }
      const hits = raycaster.intersectObject(floor)
      if (!hits.length) { removeGhost(); return }
      dropPosition = hits[0].point
    }
    if (checkOverlap(dropPosition)) { removeGhost(); return }
    removeGhost()
    if (GLB_MODELS[furnitureData.type]) {
      loadGLBModel(GLB_MODELS[furnitureData.type], dropPosition, furnitureData)
    }
  } catch (error) {
    removeGhost()
    console.error('Error al colocar mueble:', error)
  }
}

const FRAME_INTERVAL = 1000 / 24
let lastFrameTime = 0

const animate = (time = 0) => {
  requestAnimationFrame(animate)
  if (time - lastFrameTime < FRAME_INTERVAL) return
  lastFrameTime = time
  controls.update()
  if (selectionHelper) selectionHelper.update()
  renderer.render(scene, camera)
}

const selectObject = (object) => {
  if (selectionHelper) { scene.remove(selectionHelper); selectionHelper = null }
  selectedObject.value = object
  selectionHelper = new THREE.BoxHelper(object, 0x6366f1)
  selectionHelper.name = 'selectionHelper'
  scene.add(selectionHelper)
  rotationDeg.value = Math.round(THREE.MathUtils.radToDeg(object.rotation.y))
}

const deselectObject = () => {
  if (selectionHelper) { scene.remove(selectionHelper); selectionHelper = null }
  selectedObject.value = null
}

const rotateSelected = (angle) => {
  if (!selectedObject.value) return
  selectedObject.value.rotation.y += angle
  rotationDeg.value = Math.round(THREE.MathUtils.radToDeg(selectedObject.value.rotation.y))
}

const quickRotate = (deg) => rotateSelected(THREE.MathUtils.degToRad(deg))

const applyRotationDeg = () => {
  if (!selectedObject.value) return
  selectedObject.value.rotation.y = THREE.MathUtils.degToRad(rotationDeg.value)
}

const deleteSelected = () => {
  if (!selectedObject.value) return
  scene.remove(selectedObject.value)
  placedFurniture = placedFurniture.filter(f => f !== selectedObject.value)
  deselectObject()
}

const onPointerDown = (event) => {
  if (isInPlacementMode.value) {
    if (event.button === 0) {
      placeFurnitureAtGhost()
      exitPlacementMode()
    } else if (event.button === 2) {
      exitPlacementMode()
    }
    return
  }

  if (event.button !== 0) return

  const rect = canvasRef.value.getBoundingClientRect()
  mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
  mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1

  raycaster.setFromCamera(mouse, camera)

  const allMeshes = []
  placedFurniture.forEach(obj => {
    obj.traverse(child => {
      if (child.isMesh) allMeshes.push(child)
    })
  })

  const intersects = raycaster.intersectObjects(allMeshes, false)

  if (intersects.length > 0) {
    let hit = intersects[0].object
    while (hit.parent && !placedFurniture.includes(hit)) {
      hit = hit.parent
    }

    selectObject(hit)
    isPointerDownOnFurniture = true
    isMovingObject = false
    pointerDownPos = { x: event.clientX, y: event.clientY }
    controls.enabled = false
  } else {
    deselectObject()
  }
}

const onPointerMove = (event) => {
  if (isInPlacementMode.value) {
    updateGhostPosition(event.clientX, event.clientY)
    return
  }
  if (!isPointerDownOnFurniture || !selectedObject.value) return

  const dx = event.clientX - pointerDownPos.x
  const dy = event.clientY - pointerDownPos.y
  if (!isMovingObject && Math.sqrt(dx * dx + dy * dy) < MOVE_THRESHOLD) return
  isMovingObject = true

  const rect = canvasRef.value.getBoundingClientRect()
  mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
  mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1

  raycaster.setFromCamera(mouse, camera)

  const floor = scene.children.find(c => c.name === 'floor')
  if (!floor) return

  const hits = raycaster.intersectObject(floor)
  if (!hits.length) return

  const p = hits[0].point
  selectedObject.value.position.x = p.x
  selectedObject.value.position.z = p.z
}

const onPointerUp = () => {
  isPointerDownOnFurniture = false
  isMovingObject = false
  controls.enabled = true
}


const onWindowResize = () => {
  camera.aspect = canvasRef.value.clientWidth / canvasRef.value.clientHeight
  camera.updateProjectionMatrix()
  renderer.setSize(canvasRef.value.clientWidth, canvasRef.value.clientHeight)
}

</script>

<style scoped>
/* Vue Transition "controls-fade" — requiere nombres de clase específicos */
.controls-fade-enter-active,
.controls-fade-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}
.controls-fade-enter-from,
.controls-fade-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(8px);
}
</style>
