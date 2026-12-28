import { Geometry, Texture } from 'ogl'

const TYPE_SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }
const COMP_ARRAY = {
  5120: Int8Array,
  5121: Uint8Array,
  5122: Int16Array,
  5123: Uint16Array,
  5125: Uint32Array,
  5126: Float32Array,
}

function readAccessor(json, bin, idx) {
  const acc = json.accessors[idx]
  const bv = json.bufferViews[acc.bufferView]
  const size = TYPE_SIZE[acc.type]
  const Ctor = COMP_ARRAY[acc.componentType]
  const baseOff = bin.byteOffset + (bv.byteOffset || 0) + (acc.byteOffset || 0)
  const total = acc.count * size
  const stride = bv.byteStride || 0
  if (!stride || stride === size * Ctor.BYTES_PER_ELEMENT) {
    return {
      data: new Ctor(bin.buffer.slice(baseOff, baseOff + total * Ctor.BYTES_PER_ELEMENT)),
      size,
      count: acc.count,
      componentType: acc.componentType,
    }
  }
  // Interleaved bufferView fallback
  const out = new Ctor(total)
  const dv = new DataView(bin.buffer, bin.byteOffset + (bv.byteOffset || 0) + (acc.byteOffset || 0))
  const readFn = {
    5126: (o) => dv.getFloat32(o, true),
    5125: (o) => dv.getUint32(o, true),
    5123: (o) => dv.getUint16(o, true),
    5121: (o) => dv.getUint8(o),
  }[acc.componentType]
  for (let i = 0; i < acc.count; i++) {
    for (let k = 0; k < size; k++) {
      out[i * size + k] = readFn(i * stride + k * Ctor.BYTES_PER_ELEMENT)
    }
  }
  return { data: out, size, count: acc.count, componentType: acc.componentType }
}

async function decodeImageTexture(gl, json, bin, imgIdx) {
  const im = json.images?.[imgIdx]
  if (!im) return null
  const bv = json.bufferViews[im.bufferView]
  const off = bin.byteOffset + (bv.byteOffset || 0)
  const slice = new Uint8Array(bin.buffer, off, bv.byteLength)
  const blob = new Blob([slice], { type: im.mimeType || 'image/webp' })
  let source = null
  if (typeof createImageBitmap === 'function') {
    source = await createImageBitmap(blob, { imageOrientation: 'none' }).catch(() => null)
  }
  if (!source) {
    const url = URL.createObjectURL(blob)
    source = await new Promise((resolve, reject) => {
      const el = new Image()
      el.onload = () => {
        URL.revokeObjectURL(url)
        resolve(el)
      }
      el.onerror = (err) => {
        URL.revokeObjectURL(url)
        reject(err)
      }
      el.src = url
    })
  }
  return new Texture(gl, {
    image: source,
    flipY: false, // glTF UV origin is top-left
    wrapS: gl.REPEAT,
    wrapT: gl.REPEAT,
    generateMipmaps: false,
    minFilter: gl.LINEAR,
    magFilter: gl.LINEAR,
  })
}

export async function loadGlb(gl, url) {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Failed to load GLB ${url}: ${res.status}`)
  const ab = await res.arrayBuffer()
  const dv = new DataView(ab)
  const magic = dv.getUint32(0, true)
  if (magic !== 0x46546c67) throw new Error(`Invalid GLB header in ${url}`)

  const c0Len = dv.getUint32(12, true)
  const jsonBytes = new Uint8Array(ab, 20, c0Len)
  const json = JSON.parse(new TextDecoder().decode(jsonBytes))

  const c1Off = 20 + c0Len
  const c1Len = dv.getUint32(c1Off, true)
  const bin = new Uint8Array(ab, c1Off + 8, c1Len)

  // Decode all embedded images once in parallel (shared across every mesh/material!)
  const textures = await Promise.all(
    (json.images || []).map((_, i) => decodeImageTexture(gl, json, bin, i)),
  )

  const primitives = []
  ;(json.meshes || []).forEach((mesh, meshIdx) => {
    ;(mesh.primitives || []).forEach((pr) => {
      const attrs = {}
      let vertCount = 0
      if (pr.attributes.POSITION !== undefined) {
        const a = readAccessor(json, bin, pr.attributes.POSITION)
        attrs.position = { size: 3, data: a.data }
        vertCount = a.count
      }
      if (pr.attributes.NORMAL !== undefined) {
        const a = readAccessor(json, bin, pr.attributes.NORMAL)
        attrs.normal = { size: 3, data: a.data }
      } else if (vertCount) {
        const nArr = new Float32Array(vertCount * 3)
        for (let i = 1; i < nArr.length; i += 3) nArr[i] = 1 // safe unit +Y fallback (avoids NaN normalize)
        attrs.normal = { size: 3, data: nArr }
      }
      if (pr.attributes.TEXCOORD_0 !== undefined) {
        const a = readAccessor(json, bin, pr.attributes.TEXCOORD_0)
        attrs.uv = { size: 2, data: a.data }
      } else if (vertCount) {
        attrs.uv = { size: 2, data: new Float32Array(vertCount * 2) }
      }
      if (pr.attributes.COLOR_0 !== undefined) {
        const a = readAccessor(json, bin, pr.attributes.COLOR_0)
        attrs.color = { size: a.size, data: a.data }
      }
      if (pr.indices !== undefined) {
        const ix = readAccessor(json, bin, pr.indices)
        attrs.index = { data: ix.data }
      }
      const mat = json.materials?.[pr.material] || {}
      primitives.push({
        meshIdx,
        name: mesh.name || `mesh_${meshIdx}`,
        materialName: mat.name || '',
        baseColorTexIdx: mat.pbrMetallicRoughness?.baseColorTexture?.index,
        hasEmissive: mat.emissiveTexture !== undefined,
        geometry: new Geometry(gl, attrs),
      })
    })
  })

  return { json, textures, primitives }
}
