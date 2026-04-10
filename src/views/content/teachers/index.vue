<script setup lang="tsx">
import { NButton, NCard, NDataTable, NInput, NModal, NSelect, useMessage } from 'naive-ui'
import { computed, h, onMounted, reactive, ref } from 'vue'

import {
  addTeacherRelation,
  createTeacher,
  deleteTeacher,
  getDepartments,
  listCourses,
  listTeacherRelations,
  listTeachers,
  removeTeacherRelation,
  updateTeacher,
} from '@/api'
import PageIntro from '@/components/admin/PageIntro.vue'
import StatusTag from '@/components/admin/StatusTag.vue'
import { courseTypeLabel, formatDateTime, resolveErrorMessage } from '@/utils/admin'
import { useUserStore } from '@/stores'

import type {
  AdminCourseItem,
  AdminTeacherItem,
  AdminTeacherRelationItem,
  DepartmentItem,
  TeacherPayload,
} from '@/types/admin'
import type { DataTableColumns } from 'naive-ui'

defineOptions({
  name: 'ContentTeachers',
})

const message = useMessage()
const userStore = useUserStore()
const canEdit = computed(() => userStore.user.role === 'admin')
const loading = ref(false)
const saving = ref(false)
const rows = ref<AdminTeacherItem[]>([])
const departments = ref<DepartmentItem[]>([])
const departmentsLoading = ref(false)
const total = ref(0)
const filters = reactive({
  status: '',
  keyword: '',
  department_id: undefined as number | undefined,
  page: 1,
  size: 10,
})
const modal = reactive<{
  show: boolean
  mode: 'create' | 'edit'
  id: string | null
  form: {
    name: string
    department_id: number | null
    title: string
    avatar_url: string
    bio: string
    tutor_type: string
    homepage_url: string
  }
}>({
  show: false,
  mode: 'create',
  id: null,
  form: {
    name: '',
    department_id: null,
    title: '',
    avatar_url: '',
    bio: '',
    tutor_type: '',
    homepage_url: '',
  },
})
const relationModal = reactive<{
  show: boolean
  teacher: AdminTeacherItem | null
  keyword: string
}>({
  show: false,
  teacher: null,
  keyword: '',
})
const relationLoading = ref(false)
const relationSearchLoading = ref(false)
const relationSubmittingId = ref<string | null>(null)
const relationRows = ref<AdminTeacherRelationItem[]>([])
const relationCandidates = ref<AdminCourseItem[]>([])
const relatedCourseIds = computed(() => new Set(relationRows.value.map((item) => item.course_id)))
const filteredRelationCandidates = computed(() =>
  relationCandidates.value.filter((item) => !relatedCourseIds.value.has(item.id)),
)
let departmentsPromise: Promise<void> | null = null

const columns = computed<DataTableColumns<AdminTeacherItem>>(() => {
  const base: DataTableColumns<AdminTeacherItem> = [
    { title: '教师ID', key: 'id', width: 160 },
    { title: '姓名', key: 'name', width: 140 },
    { title: '职称', key: 'title', width: 140 },
    { title: '导师类型', key: 'tutor_type', width: 180 },
    { title: '学院', key: 'department_name', minWidth: 160 },
    { title: '收藏数', key: 'favorite_count', width: 90 },
    { title: '评价数', key: 'eval_count', width: 90 },
    {
      title: '状态',
      key: 'status',
      width: 100,
      render: (row) => h(StatusTag, { value: row.status }),
    },
    {
      title: '更新时间',
      key: 'updated_at',
      width: 170,
      render: (row) => formatDateTime(row.updated_at),
    },
  ]
  if (!canEdit.value) return base
  base.push({
    title: '操作',
    key: 'actions',
    width: 260,
    render: (row) => [
      h(
        NButton,
        {
          size: 'small',
          secondary: true,
          style: 'margin-right: 8px;',
          onClick: () => openEdit(row),
        },
        { default: () => '编辑' },
      ),
      h(
        NButton,
        {
          size: 'small',
          secondary: true,
          style: 'margin-right: 8px;',
          disabled: row.status === 'deleted',
          onClick: () => openRelationManager(row),
        },
        { default: () => '关联课程' },
      ),
      h(
        NButton,
        {
          size: 'small',
          secondary: true,
          type: 'error',
          disabled: row.status === 'deleted',
          onClick: () => removeTeacher(row.id),
        },
        { default: () => '删除' },
      ),
    ],
  })
  return base
})

const relationColumns = computed<DataTableColumns<AdminTeacherRelationItem>>(() => [
  { title: '课程 ID', key: 'course_id', width: 160 },
  { title: '课程名称', key: 'course_name', minWidth: 180 },
  {
    title: '课程类型',
    key: 'course_type',
    width: 120,
    render: (row) => courseTypeLabel(row.course_type),
  },
  {
    title: '关联时间',
    key: 'updated_at',
    width: 180,
    render: (row) => formatDateTime(row.updated_at),
  },
  {
    title: '操作',
    key: 'actions',
    width: 120,
    render: (row) =>
      h(
        NButton,
        {
          size: 'small',
          secondary: true,
          type: 'error',
          loading: relationSubmittingId.value === row.course_id,
          onClick: () => unlinkCourse(row),
        },
        { default: () => '取消关联' },
      ),
  },
])

const candidateColumns = computed<DataTableColumns<AdminCourseItem>>(() => [
  { title: '课程 ID', key: 'id', width: 160 },
  { title: '课程名称', key: 'name', minWidth: 180 },
  {
    title: '课程类型',
    key: 'course_type',
    width: 120,
    render: (row) => courseTypeLabel(row.course_type),
  },
  { title: '评价数', key: 'eval_count', width: 90 },
  {
    title: '操作',
    key: 'actions',
    width: 100,
    render: (row) =>
      h(
        NButton,
        {
          size: 'small',
          type: 'primary',
          ghost: true,
          loading: relationSubmittingId.value === row.id,
          onClick: () => linkCourse(row),
        },
        { default: () => '添加' },
      ),
  },
])

function resetModal() {
  modal.id = null
  modal.form = {
    name: '',
    department_id: null,
    title: '',
    avatar_url: '',
    bio: '',
    tutor_type: '',
    homepage_url: '',
  }
}

async function openCreate() {
  await ensureDepartmentsLoaded()
  resetModal()
  modal.mode = 'create'
  modal.show = true
}

async function openEdit(row: AdminTeacherItem) {
  await ensureDepartmentsLoaded()
  modal.mode = 'edit'
  modal.show = true
  modal.id = row.id
  modal.form = {
    name: row.name,
    department_id: row.department_id,
    title: row.title,
    avatar_url: row.avatar_url,
    bio: row.bio,
    tutor_type: row.tutor_type,
    homepage_url: row.homepage_url,
  }
}

function resetRelationModal() {
  relationModal.show = false
  relationModal.teacher = null
  relationModal.keyword = ''
  relationRows.value = []
  relationCandidates.value = []
  relationLoading.value = false
  relationSearchLoading.value = false
  relationSubmittingId.value = null
}

function isValidHttpUrl(value: string) {
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

async function loadTeachers() {
  loading.value = true
  try {
    const data = await listTeachers(filters)
    rows.value = data.items
    total.value = data.total
  } catch (error) {
    message.error(resolveErrorMessage(error))
  } finally {
    loading.value = false
  }
}

async function loadDepartments() {
  departmentsLoading.value = true
  try {
    departments.value = await getDepartments()
  } catch (error) {
    message.error(resolveErrorMessage(error))
    throw error
  } finally {
    departmentsLoading.value = false
  }
}

async function ensureDepartmentsLoaded(force = false) {
  if (!force && departments.value.length > 0) return
  if (departmentsPromise) return departmentsPromise
  departmentsPromise = loadDepartments().finally(() => {
    departmentsPromise = null
  })
  return departmentsPromise
}

function handleDepartmentDropdown(show: boolean) {
  if (!show) return
  void ensureDepartmentsLoaded()
}

async function bootstrapPage() {
  await loadTeachers()
  void ensureDepartmentsLoaded()
}

async function handleQuery() {
  filters.page = 1
  await loadTeachers()
}

async function handlePageChange(page: number) {
  filters.page = page
  await loadTeachers()
}

async function handlePageSizeChange(size: number) {
  filters.size = size
  filters.page = 1
  await loadTeachers()
}

async function handleDepartmentFilterChange(value: number | null) {
  filters.department_id = value ?? undefined
  await handleQuery()
}

async function handleStatusFilterChange(value: string | null) {
  filters.status = value ?? ''
  await handleQuery()
}

async function handleKeywordEnter() {
  await handleQuery()
}

async function handleModalDepartmentShow(show: boolean) {
  if (!show) return
  await ensureDepartmentsLoaded()
}

async function submitTeacher() {
  if (!modal.form.department_id) {
    message.error('请选择学院')
    return
  }
  const homepageUrl = modal.form.homepage_url.trim()
  if (homepageUrl && !isValidHttpUrl(homepageUrl)) {
    message.error('教师主页必须是有效的 HTTP/HTTPS 地址')
    return
  }
  const payload: TeacherPayload = {
    name: modal.form.name.trim(),
    department_id: modal.form.department_id,
    title: modal.form.title.trim(),
    avatar_url: modal.form.avatar_url.trim(),
    bio: modal.form.bio.trim(),
    tutor_type: modal.form.tutor_type.trim(),
    homepage_url: homepageUrl,
  }
  saving.value = true
  try {
    if (modal.mode === 'create') {
      await createTeacher(
        payload as Required<Pick<TeacherPayload, 'name' | 'department_id'>> & TeacherPayload,
      )
    } else if (modal.id) {
      await updateTeacher(modal.id, payload)
    }
    message.success(modal.mode === 'create' ? '教师已创建' : '教师已更新')
    modal.show = false
    await loadTeachers()
  } catch (error) {
    message.error(resolveErrorMessage(error))
  } finally {
    saving.value = false
  }
}

async function removeTeacher(id: string) {
  try {
    await deleteTeacher(id)
    message.success('教师已删除')
    await loadTeachers()
  } catch (error) {
    message.error(resolveErrorMessage(error))
  }
}

async function loadRelationRows() {
  if (!relationModal.teacher) return
  relationLoading.value = true
  try {
    relationRows.value = await listTeacherRelations(relationModal.teacher.id)
  } catch (error) {
    message.error(resolveErrorMessage(error))
  } finally {
    relationLoading.value = false
  }
}

async function openRelationManager(row: AdminTeacherItem) {
  relationModal.show = true
  relationModal.teacher = row
  relationModal.keyword = ''
  relationCandidates.value = []
  await loadRelationRows()
}

function closeRelationManager() {
  if (relationSubmittingId.value) return
  resetRelationModal()
}

async function searchCourses() {
  const keyword = relationModal.keyword.trim()
  if (!keyword) {
    relationCandidates.value = []
    message.warning('请输入课程名称后再搜索')
    return
  }
  relationSearchLoading.value = true
  try {
    const data = await listCourses({
      status: 'active',
      keyword,
      page: 1,
      size: 20,
    })
    relationCandidates.value = data.items
  } catch (error) {
    message.error(resolveErrorMessage(error))
  } finally {
    relationSearchLoading.value = false
  }
}

async function linkCourse(row: AdminCourseItem) {
  if (!relationModal.teacher) return
  relationSubmittingId.value = row.id
  try {
    await addTeacherRelation(relationModal.teacher.id, row.id)
    message.success('课程关联已更新')
    await loadRelationRows()
    if (relationModal.keyword.trim()) {
      await searchCourses()
    }
  } catch (error) {
    message.error(resolveErrorMessage(error))
  } finally {
    relationSubmittingId.value = null
  }
}

async function unlinkCourse(row: AdminTeacherRelationItem) {
  if (!relationModal.teacher) return
  if (
    !window.confirm(
      `确认取消教师“${relationModal.teacher.name}”与课程“${row.course_name}”的关联吗？`,
    )
  ) {
    return
  }
  relationSubmittingId.value = row.course_id
  try {
    await removeTeacherRelation(relationModal.teacher.id, row.course_id)
    message.success('关联已取消')
    await loadRelationRows()
    if (relationModal.keyword.trim()) {
      await searchCourses()
    }
  } catch (error) {
    message.error(resolveErrorMessage(error))
  } finally {
    relationSubmittingId.value = null
  }
}

onMounted(() => {
  void bootstrapPage()
})
</script>

<template>
  <div class="flex h-full flex-col gap-4 overflow-auto p-4">
    <PageIntro
      title="教师管理"
      description="查看教师列表，管理员可创建、编辑和软删除教师记录。"
    />

    <NCard class="rounded-xl">
      <div class="flex flex-wrap items-center gap-3">
        <NInput
          v-model:value="filters.keyword"
          clearable
          placeholder="搜索教师姓名"
          class="w-64"
          @keydown.enter.prevent="handleKeywordEnter"
        />
        <NSelect
          v-model:value="filters.status"
          clearable
          placeholder="状态"
          class="w-40"
          :options="[
            { label: '正常', value: 'active' },
            { label: '已删除', value: 'deleted' },
          ]"
          @update:value="handleStatusFilterChange"
        />
        <NSelect
          v-model:value="filters.department_id"
          clearable
          placeholder="学院"
          class="w-64"
          :options="departments.map((item) => ({ label: item.name, value: item.id }))"
          :loading="departmentsLoading"
          @update:show="handleDepartmentDropdown"
          @update:value="handleDepartmentFilterChange"
        />
        <NButton
          type="primary"
          @click="handleQuery"
        >
          查询
        </NButton>
        <div class="ml-auto">
          <NButton
            v-if="canEdit"
            type="primary"
            tertiary
            @click="openCreate"
          >
            新建教师
          </NButton>
        </div>
      </div>
    </NCard>

    <NCard
      title="教师列表"
      class="rounded-xl"
    >
      <NDataTable
        remote
        :loading="loading"
        :columns="columns"
        :data="rows"
        :pagination="{
          page: filters.page,
          pageSize: filters.size,
          itemCount: total,
          onUpdatePage: handlePageChange,
          onUpdatePageSize: handlePageSizeChange,
        }"
      />
    </NCard>

    <NModal
      v-model:show="modal.show"
      preset="card"
      :title="modal.mode === 'create' ? '新建教师' : '编辑教师'"
      class="max-w-2xl"
    >
      <div class="space-y-4">
        <NInput
          v-model:value="modal.form.name"
          placeholder="教师姓名"
        />
        <NSelect
          v-model:value="modal.form.department_id"
          placeholder="选择学院"
          :options="departments.map((item) => ({ label: item.name, value: item.id }))"
          :loading="departmentsLoading"
          @update:show="handleModalDepartmentShow"
        />
        <NInput
          v-model:value="modal.form.title"
          placeholder="职称"
        />
        <NInput
          v-model:value="modal.form.avatar_url"
          placeholder="头像 URL"
        />
        <NInput
          v-model:value="modal.form.bio"
          type="textarea"
          placeholder="教师简介"
          :autosize="{ minRows: 4, maxRows: 10 }"
        />
        <NInput
          v-model:value="modal.form.tutor_type"
          placeholder="导师类型，如：博士生导师 硕士生导师"
        />
        <NInput
          v-model:value="modal.form.homepage_url"
          placeholder="教师主页 URL"
        />
        <div class="flex justify-end gap-3">
          <NButton @click="modal.show = false">取消</NButton>
          <NButton
            type="primary"
            :loading="saving"
            @click="submitTeacher"
          >
            保存
          </NButton>
        </div>
      </div>
    </NModal>

    <NModal
      :show="relationModal.show"
      preset="card"
      class="max-w-5xl"
      :title="
        relationModal.teacher
          ? `管理教师关联课程 · ${relationModal.teacher.name}`
          : '管理教师关联课程'
      "
      @update:show="(value) => !value && closeRelationManager()"
    >
      <div class="space-y-5">
        <div class="flex flex-wrap items-center gap-3">
          <NInput
            v-model:value="relationModal.keyword"
            placeholder="按课程名称搜索候选课程"
            class="w-80"
            @keydown.enter.prevent="searchCourses"
          />
          <NButton
            type="primary"
            :loading="relationSearchLoading"
            @click="searchCourses"
          >
            搜索课程
          </NButton>
        </div>

        <NCard
          title="当前关联课程"
          size="small"
        >
          <NDataTable
            :loading="relationLoading"
            :columns="relationColumns"
            :data="relationRows"
          />
        </NCard>

        <NCard
          title="搜索结果"
          size="small"
        >
          <NDataTable
            :loading="relationSearchLoading"
            :columns="candidateColumns"
            :data="filteredRelationCandidates"
          />
        </NCard>

        <div class="flex justify-end">
          <NButton @click="closeRelationManager">关闭</NButton>
        </div>
      </div>
    </NModal>
  </div>
</template>
