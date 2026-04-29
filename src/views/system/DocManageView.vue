<template>
  <div class="page-container">
    <div class="doc-layout">
      <!-- 文件夹树侧栏 -->
      <div class="card folder-sidebar">
        <div class="card-header">
          <span class="card-title">文件夹</span>
          <button class="btn btn-primary btn-sm" @click="showCreateFolder = true">新建</button>
        </div>
        <div class="folder-tree">
          <div
            v-for="folder in folders"
            :key="folder.id"
            :class="['folder-item', { active: activeFolder === folder.id }]"
            @click="selectFolder(folder.id)"
          >
            <span class="folder-icon">📁</span>
            <span class="folder-name">{{ folder.name }}</span>
            <span class="folder-count">{{ folder.fileCount }}</span>
          </div>
          <div v-if="folders.length === 0" class="empty-state" style="padding:24px">暂无文件夹</div>
        </div>
      </div>

      <!-- 文件列表 -->
      <div class="card file-main">
        <div class="card-header">
          <span class="card-title">文档管理</span>
          <div style="display:flex;gap:8px">
            <label class="btn btn-primary btn-sm upload-btn">
              上传文件
              <input type="file" multiple hidden @change="handleUpload" />
            </label>
            <button class="btn btn-sm" @click="fetchFiles">刷新</button>
          </div>
        </div>

        <div v-if="fileLoading" class="loading-text">加载中...</div>
        <table v-else>
          <thead>
            <tr>
              <th style="width:40px">
                <input type="checkbox" @change="toggleSelectAll" :checked="allSelected" />
              </th>
              <th>文件名</th>
              <th style="width:100px">大小</th>
              <th style="width:120px">上传者</th>
              <th style="width:140px">上传时间</th>
              <th style="width:80px">可见性</th>
              <th style="width:120px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="file in files" :key="file.id">
              <td><input type="checkbox" v-model="file.selected" /></td>
              <td>
                <span class="file-icon">{{ fileIcon(file.name) }}</span>
                {{ file.name }}
              </td>
              <td>{{ formatSize(file.size) }}</td>
              <td>{{ file.uploader }}</td>
              <td>{{ file.uploadTime }}</td>
              <td>
                <label class="toggle-switch">
                  <input type="checkbox" :checked="file.visible" @change="toggleVisibility(file)" />
                  <span class="toggle-slider"></span>
                </label>
              </td>
              <td>
                <div style="display:flex;gap:8px">
                  <a style="cursor:pointer;color:var(--primary)" @click="downloadFile(file)">下载</a>
                  <a style="cursor:pointer;color:var(--red)" @click="deleteFile(file)">删除</a>
                </div>
              </td>
            </tr>
            <tr v-if="files.length === 0">
              <td colspan="7" class="empty-state">暂无文件</td>
            </tr>
          </tbody>
        </table>
        <div v-if="files.length" class="pagination-bar">
          <span>共 {{ files.length }} 个文件</span>
        </div>
      </div>
    </div>

    <!-- 新建文件夹弹窗 -->
    <div v-if="showCreateFolder" class="modal-overlay" @click.self="showCreateFolder = false">
      <div class="modal-panel">
        <div class="modal-title">
          新建文件夹
          <span style="cursor:pointer;font-size:18px" @click="showCreateFolder = false">&times;</span>
        </div>
        <div class="form-group">
          <label>文件夹名称 <span class="text-red">*</span></label>
          <input v-model="newFolderName" placeholder="请输入文件夹名称" maxlength="50" />
        </div>
        <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:16px">
          <button class="btn" @click="showCreateFolder = false">取消</button>
          <button class="btn btn-primary" @click="createFolder" :disabled="!newFolderName.trim()">创建</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { http } from '@/utils/request'
import { toast } from '@/utils/toast'

interface Folder {
  id: number
  name: string
  fileCount: number
}

interface DocFile {
  id: number
  name: string
  size: number
  uploader: string
  uploadTime: string
  visible: boolean
  folderId: number
  selected?: boolean
}

const folders = ref<Folder[]>([])
const files = ref<DocFile[]>([])
const activeFolder = ref<number | null>(null)
const fileLoading = ref(false)
const showCreateFolder = ref(false)
const newFolderName = ref('')

const allSelected = computed(() => files.value.length > 0 && files.value.every(f => f.selected))

function toggleSelectAll(e: Event) {
  const checked = (e.target as HTMLInputElement).checked
  files.value.forEach(f => (f.selected = checked))
}


async function fetchFolders() {
  try {
    const res = await http.get<Folder[]>('/system/docs/folders')
    folders.value = res
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  }
}

async function fetchFiles() {
  fileLoading.value = true
  try {
    const params: Record<string, unknown> = {}
    if (activeFolder.value) params.folderId = activeFolder.value
    const res = await http.get<DocFile[]>('/system/docs/files', params)
    files.value = res.map(f => ({ ...f, selected: false }))
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  }
}

function selectFolder(id: number) {
  activeFolder.value = activeFolder.value === id ? null : id
  fetchFiles()
}

async function createFolder() {
  const name = newFolderName.value.trim()
  if (!name) return
  try {
    await http.post('/system/docs/folders', { name })
    toast.success('文件夹创建成功')
    showCreateFolder.value = false
    newFolderName.value = ''
    fetchFolders()
  } catch (e: any) {
    toast.error(`创建失败: ${e?.message || e}`)
  }
}

async function handleUpload(e: Event) {
  const input = e.target as HTMLInputElement
  const fileList = input.files
  if (!fileList || fileList.length === 0) return
  for (const file of Array.from(fileList)) {
    try {
      await http.upload('/system/docs/files/upload', file)
      toast.success(`${file.name} 上传成功`)
    } catch (e: any) {
      toast.error(`${file.name} 上传失败: ${e?.message || e}`)
    }
  }
  input.value = ''
  fetchFiles()
}

async function deleteFile(file: DocFile) {
  if (!confirm(`确定删除文件 "${file.name}"？`)) return
  try {
    await http.delete(`/system/docs/files/${file.id}`)
    toast.success('文件已删除')
    fetchFiles()
  } catch (e: any) {
    toast.error(`删除失败: ${e?.message || e}`)
  }
}

async function toggleVisibility(file: DocFile) {
  file.visible = !file.visible
  try {
    await http.put(`/system/docs/files/${file.id}`, { visible: file.visible })
    toast.success(file.visible ? '文件已设为可见' : '文件已设为隐藏')
  } catch (e: any) {
    file.visible = !file.visible
    toast.error(`操作失败: ${e?.message || e}`)
  }
}

function downloadFile(file: DocFile) {
  toast.info(`下载 ${file.name}`)
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / 1048576).toFixed(1) + ' MB'
}

function fileIcon(name: string): string {
  const ext = name.split('.').pop()?.toLowerCase()
  const icons: Record<string, string> = { pdf: '📄', docx: '📝', xlsx: '📊', pptx: '📽', doc: '📝', xls: '📊' }
  return icons[ext ?? ''] ?? '📎'
}

onMounted(() => {
  fetchFolders()
  fetchFiles()
})
</script>

<style scoped>
.page-container { padding: 0; }
.doc-layout { display: grid; grid-template-columns: 240px 1fr; gap: 12px; }
.folder-sidebar { min-height: 400px; }
.folder-tree { display: flex; flex-direction: column; gap: 2px; padding: 8px 0; }
.folder-item { display: flex; align-items: center; gap: 8px; padding: 8px 12px; cursor: pointer; border-radius: 4px; transition: background 0.15s; }
.folder-item:hover { background: var(--bg2, #f5f5f5); }
.folder-item.active { background: var(--primary-light, #e6f4ff); color: var(--primary, #1677ff); font-weight: 600; }
.folder-icon { font-size: 16px; }
.folder-name { flex: 1; font-size: 13px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.folder-count { font-size: 11px; color: #999; background: #f0f0f0; padding: 1px 6px; border-radius: 8px; }
.file-icon { margin-right: 6px; }
.file-main { min-height: 400px; }
.upload-btn { cursor: pointer; }
.loading-text { text-align: center; padding: 32px; color: #999; }
.empty-state { text-align: center; color: #999; padding: 32px; }
.pagination-bar { display: flex; justify-content: space-between; align-items: center; padding: 12px 16px; font-size: 13px; color: #666; }
.toggle-switch { position: relative; display: inline-block; width: 36px; height: 20px; }
.toggle-switch input { opacity: 0; width: 0; height: 0; }
.toggle-slider { position: absolute; cursor: pointer; top: 0; left: 0; right: 0; bottom: 0; background: #ccc; border-radius: 20px; transition: 0.2s; }
.toggle-slider::before { content: ''; position: absolute; height: 14px; width: 14px; left: 3px; bottom: 3px; background: #fff; border-radius: 50%; transition: 0.2s; }
.toggle-switch input:checked + .toggle-slider { background: var(--primary, #1677ff); }
.toggle-switch input:checked + .toggle-slider::before { transform: translateX(16px); }
</style>
