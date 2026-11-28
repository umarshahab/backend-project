import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// Paths
const distDir = path.resolve(__dirname, '../dist')
const distHtmlPath = path.join(distDir, 'index.html')
const distAssetsDir = path.join(distDir, 'assets')

const projectRoot = path.resolve(__dirname, '../../')
const djangoTemplatesDir = path.join(projectRoot, 'templates', 'si_tuah')
const djangoTemplateFile = path.join(djangoTemplatesDir, 'index.html')
const djangoStaticDir = path.join(projectRoot, 'static', 'assets')

if (!fs.existsSync(distHtmlPath)) {
  console.error('Error: frontend/dist/index.html tidak ditemukan. Jalankan vite build terlebih dahulu.')
  process.exit(1)
}

// 1. Read dist HTML
let html = fs.readFileSync(distHtmlPath, 'utf8')

// 2. Transform into Django Template
// Prepend {% load static %}
if (!html.startsWith('{% load static %}')) {
  html = `{% load static %}\n${html}`
}

// Replace /assets/ with {% static 'assets/...' %}
html = html.replace(/src="\/assets\/([^"]+)"/g, `src="{% static 'assets/$1' %}"`)
html = html.replace(/href="\/assets\/([^"]+)"/g, `href="{% static 'assets/$1' %}"`)

// Insert CSRF meta tag inside <head> if not present
if (!html.includes('csrf-token')) {
  html = html.replace(
    '</head>',
    `  <meta name="csrf-token" content="{{ csrf_token }}">\n  </head>`
  )
}

// Insert {% csrf_token %} tag inside <body> if not present
if (!html.includes('{% csrf_token %}')) {
  html = html.replace('<div id="root">', '{% csrf_token %}\n    <div id="root">')
}

// 3. Ensure target directories exist
fs.mkdirSync(djangoTemplatesDir, { recursive: true })
fs.mkdirSync(djangoStaticDir, { recursive: true })

// 4. Write Django Template
fs.writeFileSync(djangoTemplateFile, html, 'utf8')
console.log(`[Django Build] Berhasil menghasilkan template Django di: ${djangoTemplateFile}`)

// 5. Copy built assets to project static/assets
if (fs.existsSync(distAssetsDir)) {
  const files = fs.readdirSync(distAssetsDir)
  files.forEach((file) => {
    const srcFile = path.join(distAssetsDir, file)
    const destFile = path.join(djangoStaticDir, file)
    fs.copyFileSync(srcFile, destFile)
  })
  console.log(`[Django Build] Berhasil menyalin ${files.length} berkas aset ke: ${djangoStaticDir}`)
}
