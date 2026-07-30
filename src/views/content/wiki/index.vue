<script setup lang="tsx">
import {
  NButton,
  NCard,
  NInput,
  NModal,
  NPopconfirm,
  NSelect,
  NTabPane,
  NTabs,
  NTree,
  useDialog,
  useMessage,
} from 'naive-ui'
import { computed, h, onMounted, reactive, ref } from 'vue'

import {
  createWikiCategory,
  createWikiDoc,
  deleteWikiCategory,
  listWikiCategories,
  listWikiDocs,
  listWikiSections,
  reorderWikiCategories,
  reorderWikiDocs,
  updateWikiCategory,
} from '@/api'
import PageIntro from '@/components/admin/PageIntro.vue'
import { useUserStore } from '@/stores'
import { resolveErrorMessage } from '@/utils/admin'

import CategoryModal from './CategoryModal.vue'
import DocEditor from './DocEditor.vue'

import type {
  AdminWikiCategoryItem,
  AdminWikiDocMeta,
  AdminWikiSectionMeta,
  WikiSection,
} from '@/types/admin'
import type { TreeDropInfo, TreeOption } from 'naive-ui'

defineOptions({
  name: 'ContentWiki',
})

const message = useMessage()
const dialog = useDialog()
const userStore = useUserStore()
const canEdit = computed(() => userStore.user.role === 'admin')

const loading = ref(false)
const sectionsMeta = ref<AdminWikiSectionMeta[]>([
  { key: 'compass', title: '入坑指南', sort_order: 10, allow_categories: false },
  { key: 'major', title: '专业指北', sort_order: 20, allow_categories: true },
])
const categories = ref<AdminWikiCategoryItem[]>([])
const docs = ref<AdminWikiDocMeta[]>([])
const section = ref<WikiSection>('compass')
const selectedDocId = ref<string | null>(null)
const editorRef = ref<InstanceType<typeof DocEditor> | null>(null)

const currentSectionMeta = computed(
  () => sectionsMeta.value.find((s) => s.key === section.value) ?? null,
)
const allowCategories = computed(() => currentSectionMeta.value?.allow_categories ?? false)

const categoryModal = reactive<{
  show: boolean
  mode: 'create' | 'edit'
  id: string | null
  initialName: string
  saving: boolean
}>({ show: false, mode: 'create', id: null, initialName: '', saving: false })

const docModal = reactive<{
  show: boolean
  saving: boolean
  form: { title: string; category_id: string }
}>({ show: false, saving: false, form: { title: '', category_id: '' } })

const sectionCategories = computed(() =>
  categories.value.filter((c) => c.section === section.value),
)

const docCategoryOptions = computed(() => [
  { label: '板块直属(无分类)', value: '' },
  ...sectionCategories.value.map((c) => ({ label: c.name, value: c.id })),
])

function docNode(doc: AdminWikiDocMeta): TreeOption {
  return {
    key: `doc:${doc.id}`,
    label: doc.title,
    suffix: doc.is_published
      ? undefined
      : () => h('span', { class: 'text-xs text-amber-500' }, '草稿'),
  }
}

function treeData(sec: WikiSection): TreeOption[] {
  const sectionDocs = docs.value.filter((d) => d.section === sec)
  const rootDocs = sectionDocs.filter((d) => !d.category_id).map(docNode)
  const meta = sectionsMeta.value.find((s) => s.key === sec)
  if (!meta?.allow_categories) {
    return rootDocs
  }
  const cats = categories.value.filter((c) => c.section === sec)
  const categoryNodes = cats.map((c) => ({
    key: `cat:${c.id}`,
    label: c.name,
    children: sectionDocs.filter((d) => d.category_id === c.id).map(docNode),
  }))
  return [...rootDocs, ...categoryNodes]
}

const currentTree = computed(() => treeData(section.value))
const selectedKeys = computed(() => (selectedDocId.value ? [`doc:${selectedDocId.value}`] : []))

async function loadAll() {
  loading.value = true
  try {
    const [sectionItems, categoryItems, docPage] = await Promise.all([
      listWikiSections().catch(() => sectionsMeta.value),
      listWikiCategories(),
      listWikiDocs({ size: 200 }),
    ])
    if (Array.isArray(sectionItems) && sectionItems.length > 0) {
      sectionsMeta.value = sectionItems
      if (!sectionsMeta.value.some((s) => s.key === section.value)) {
        section.value = sectionsMeta.value[0]!.key
      }
    }
    categories.value = categoryItems
    docs.value = docPage.items
  } catch (error) {
    message.error(resolveErrorMessage(error))
  } finally {
    loading.value = false
  }
}

function selectDoc(id: string | null) {
  if (id === selectedDocId.value) return
  if (editorRef.value?.dirty) {
    dialog.warning({
      title: '未保存的修改',
      content: '当前文档有未保存的修改,切换后将丢失。确认切换?',
      positiveText: '放弃修改并切换',
      negativeText: '留在本页',
      onPositiveClick: () => {
        selectedDocId.value = id
      },
    })
    return
  }
  selectedDocId.value = id
}

function onSelectKeys(keys: Array<string | number>) {
  const key = String(keys[0] ?? '')
  if (key.startsWith('doc:')) {
    selectDoc(key.slice(4))
  }
}

// ---------- 拖拽排序:仅允许同父节点内 before/after ----------

function nodeParentKey(key: string): string {
  if (key.startsWith('cat:')) return 'cat-root'
  const id = key.slice(4)
  const doc = docs.value.find((d) => d.id === id)
  if (!doc) return 'unknown'
  return doc.category_id ? `cat:${doc.category_id}` : `root:${doc.section}`
}

function allowDrop({
  dropPosition,
  node,
  phase,
}: {
  dropPosition: 'before' | 'inside' | 'after'
  node: TreeOption
  phase: string
}) {
  void phase
  if (!canEdit.value || dropPosition === 'inside') return false
  return typeof node.key === 'string'
}

async function handleDrop({ node, dragNode, dropPosition }: TreeDropInfo) {
  const dragKey = String(dragNode.key)
  const targetKey = String(node.key)
  if (dropPosition === 'inside') return
  const parent = nodeParentKey(dragKey)
  if (parent !== nodeParentKey(targetKey)) {
    message.warning('仅支持同层级内拖拽排序;移动文档到其他分类请在编辑区修改所属分类')
    return
  }

  const isCategory = dragKey.startsWith('cat:')
  const siblings = isCategory
    ? sectionCategories.value.map((c) => c.id)
    : docs.value
        .filter((d) => {
          const drag = docs.value.find((x) => x.id === dragKey.slice(4))
          if (!drag) return false
          return d.section === drag.section && (d.category_id ?? '') === (drag.category_id ?? '')
        })
        .map((d) => d.id)

  const dragId = dragKey.slice(4)
  const targetId = targetKey.slice(4)
  const rest = siblings.filter((id) => id !== dragId)
  const targetIndex = rest.indexOf(targetId)
  if (targetIndex === -1) return
  const insertAt = dropPosition === 'before' ? targetIndex : targetIndex + 1
  const ordered = [...rest.slice(0, insertAt), dragId, ...rest.slice(insertAt)]

  try {
    if (isCategory) {
      await reorderWikiCategories(ordered)
    } else {
      await reorderWikiDocs(ordered)
    }
    message.success('排序已更新')
    await loadAll()
  } catch (error) {
    message.error(resolveErrorMessage(error))
  }
}

// ---------- 分类增删改 ----------

function openCreateCategory() {
  categoryModal.mode = 'create'
  categoryModal.id = null
  categoryModal.initialName = ''
  categoryModal.show = true
}

function openRenameCategory(category: AdminWikiCategoryItem) {
  categoryModal.mode = 'edit'
  categoryModal.id = category.id
  categoryModal.initialName = category.name
  categoryModal.show = true
}

async function submitCategory(name: string) {
  categoryModal.saving = true
  try {
    if (categoryModal.mode === 'create') {
      await createWikiCategory({ section: section.value, name })
      message.success('分类已创建')
    } else if (categoryModal.id) {
      await updateWikiCategory(categoryModal.id, { name })
      message.success('分类已重命名')
    }
    categoryModal.show = false
    await loadAll()
  } catch (error) {
    message.error(resolveErrorMessage(error))
  } finally {
    categoryModal.saving = false
  }
}

async function removeCategory(category: AdminWikiCategoryItem) {
  try {
    await deleteWikiCategory(category.id)
    message.success('分类已删除')
    await loadAll()
  } catch (error) {
    message.error(resolveErrorMessage(error))
  }
}

const selectedCategoryForActions = computed(() =>
  sectionCategories.value.length > 0 ? sectionCategories.value : [],
)

// ---------- 新建文档 ----------

function openCreateDoc() {
  docModal.form = { title: '', category_id: '' }
  docModal.show = true
}

async function submitCreateDoc() {
  if (!docModal.form.title.trim()) return
  docModal.saving = true
  try {
    const created = await createWikiDoc({
      section: section.value,
      title: docModal.form.title.trim(),
      category_id:
        allowCategories.value && docModal.form.category_id
          ? docModal.form.category_id
          : undefined,
    })
    message.success('文档已创建(草稿),编辑后记得发布')
    docModal.show = false
    await loadAll()
    selectedDocId.value = created.id
  } catch (error) {
    message.error(resolveErrorMessage(error))
  } finally {
    docModal.saving = false
  }
}

function onDocDeleted() {
  selectedDocId.value = null
  void loadAll()
}

onMounted(() => {
  void loadAll()
})
</script>

<template>
  <div class="flex h-full flex-col gap-4 overflow-hidden p-4">
    <PageIntro
      :title="canEdit ? 'Wiki 文档' : 'Wiki 查看'"
      :description="
        canEdit
          ? '管理各 Wiki 板块文档:编辑 Markdown 正文、调整目录结构与发布状态,发布后即在主站生存指北页可见。板块由后端注册表驱动,可扩展。'
          : '查看 Wiki 文档内容与发布状态。'
      "
    />

    <div class="flex min-h-0 flex-1 gap-4">
      <NCard
        class="w-80 shrink-0 rounded-xl"
        content-class="flex h-full min-h-0 flex-col gap-3"
      >
        <NTabs
          v-model:value="section"
          type="segment"
          size="small"
        >
          <NTabPane
            v-for="sec in sectionsMeta"
            :key="sec.key"
            :name="sec.key"
            :tab="sec.title"
          />
        </NTabs>

        <div
          v-if="canEdit"
          class="flex gap-2"
        >
          <NButton
            size="small"
            type="primary"
            secondary
            @click="openCreateDoc"
          >
            新建文档
          </NButton>
          <NButton
            v-if="allowCategories"
            size="small"
            secondary
            @click="openCreateCategory"
          >
            新建分类
          </NButton>
        </div>

        <div class="min-h-0 flex-1 overflow-auto">
          <NTree
            :data="currentTree"
            :selected-keys="selectedKeys"
            :draggable="canEdit"
            :allow-drop="allowDrop"
            block-line
            default-expand-all
            :loading="loading"
            @drop="handleDrop"
            @update:selected-keys="onSelectKeys"
          />
        </div>

        <div
          v-if="canEdit && allowCategories && selectedCategoryForActions.length"
          class="border-t border-neutral-200 pt-2 dark:border-neutral-700"
        >
          <div class="mb-1 text-xs text-neutral-400">分类操作</div>
          <div class="flex max-h-28 flex-col gap-1 overflow-auto">
            <div
              v-for="category in selectedCategoryForActions"
              :key="category.id"
              class="flex items-center justify-between gap-2 text-sm"
            >
              <span class="truncate">{{ category.name }}</span>
              <span class="flex shrink-0 gap-1">
                <NButton
                  size="tiny"
                  quaternary
                  @click="openRenameCategory(category)"
                >
                  重命名
                </NButton>
                <NPopconfirm @positive-click="removeCategory(category)">
                  <template #trigger>
                    <NButton
                      size="tiny"
                      quaternary
                      type="error"
                      :disabled="category.doc_count > 0"
                    >
                      删除
                    </NButton>
                  </template>
                  确认删除分类「{{ category.name }}」?
                </NPopconfirm>
              </span>
            </div>
          </div>
        </div>
      </NCard>

      <NCard
        class="min-w-0 flex-1 rounded-xl"
        content-class="h-full min-h-0"
      >
        <DocEditor
          v-if="selectedDocId"
          ref="editorRef"
          :doc-id="selectedDocId"
          :can-edit="canEdit"
          :categories="categories"
          @changed="loadAll"
          @deleted="onDocDeleted"
        />
        <div
          v-else
          class="flex h-full items-center justify-center text-neutral-400"
        >
          从左侧选择一篇文档开始{{ canEdit ? '编辑' : '查看' }}
        </div>
      </NCard>
    </div>

    <CategoryModal
      v-model:show="categoryModal.show"
      :mode="categoryModal.mode"
      :initial-name="categoryModal.initialName"
      :saving="categoryModal.saving"
      @submit="submitCategory"
    />

    <NModal
      v-model:show="docModal.show"
      preset="card"
      title="新建文档"
      class="max-w-md"
    >
      <div class="space-y-4">
        <NInput
          v-model:value="docModal.form.title"
          placeholder="文档标题(slug 默认与标题一致)"
          maxlength="128"
        />
        <NSelect
          v-if="allowCategories"
          v-model:value="docModal.form.category_id"
          :options="docCategoryOptions"
          placeholder="所属分类"
        />
        <div class="flex justify-end gap-3">
          <NButton @click="docModal.show = false">取消</NButton>
          <NButton
            type="primary"
            :loading="docModal.saving"
            :disabled="!docModal.form.title.trim()"
            @click="submitCreateDoc"
          >
            创建
          </NButton>
        </div>
      </div>
    </NModal>
  </div>
</template>
