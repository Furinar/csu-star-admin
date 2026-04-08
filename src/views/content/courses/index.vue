<script setup lang="tsx">
import {
  NButton,
  NCard,
  NDataTable,
  NInput,
  NInputNumber,
  NModal,
  NSelect,
  useMessage,
} from 'naive-ui'
import { computed, h, onMounted, reactive, ref } from 'vue'

import {
  addCourseRelation,
  createCourse,
  deleteCourse,
  listCourseRelations,
  listCourses,
  listTeachers,
  removeCourseRelation,
  updateCourse,
} from '@/api'
import PageIntro from '@/components/admin/PageIntro.vue'
import StatusTag from '@/components/admin/StatusTag.vue'
import { courseTypeLabel, formatDateTime, resolveErrorMessage } from '@/utils/admin'
import { useUserStore } from '@/stores'

import type {
  AdminCourseItem,
  AdminCourseRelationItem,
  AdminTeacherItem,
  CoursePayload,
} from '@/types/admin'
import type { DataTableColumns } from 'naive-ui'

defineOptions({
  name: 'ContentCourses',
})

const message = useMessage()
const userStore = useUserStore()
const canEdit = computed(() => userStore.user.role === 'admin')
const loading = ref(false)
const saving = ref(false)
const rows = ref<AdminCourseItem[]>([])
const total = ref(0)
const filters = reactive({
  status: '',
  course_type: '',
  keyword: '',
  page: 1,
  size: 10,
})
const modal = reactive<{
  show: boolean
  mode: 'create' | 'edit'
  id: string | null
  form: {
    name: string
    course_type: 'public' | 'non_public'
    description: string
    credits: number | null
  }
}>({
  show: false,
  mode: 'create',
  id: null,
  form: {
    name: '',
    course_type: 'public',
    description: '',
    credits: null,
  },
})
const relationModal = reactive<{
  show: boolean
  course: AdminCourseItem | null
  keyword: string
}>({
  show: false,
  course: null,
  keyword: '',
})
const relationLoading = ref(false)
const relationSearchLoading = ref(false)
const relationSubmittingId = ref<string | null>(null)
const relationRows = ref<AdminCourseRelationItem[]>([])
const relationCandidates = ref<AdminTeacherItem[]>([])
const relatedTeacherIds = computed(() => new Set(relationRows.value.map((item) => item.teacher_id)))
const filteredRelationCandidates = computed(() =>
  relationCandidates.value.filter((item) => !relatedTeacherIds.value.has(item.id)),
)

const columns = computed<DataTableColumns<AdminCourseItem>>(() => {
  const base: DataTableColumns<AdminCourseItem> = [
    { title: '课程ID', key: 'id', width: 160 },
    { title: '课程名称', key: 'name', minWidth: 220 },
    {
      title: '课程类型',
      key: 'course_type',
      width: 120,
      render: (row) => courseTypeLabel(row.course_type),
    },
    { title: '学分', key: 'credits', width: 90 },
    { title: '资源数', key: 'resource_count', width: 90 },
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
        { default: () => '关联教师' },
      ),
      h(
        NButton,
        {
          size: 'small',
          secondary: true,
          type: 'error',
          disabled: row.status === 'deleted',
          onClick: () => removeCourse(row.id),
        },
        { default: () => '删除' },
      ),
    ],
  })
  return base
})

const relationColumns = computed<DataTableColumns<AdminCourseRelationItem>>(() => [
  { title: '教师 ID', key: 'teacher_id', width: 160 },
  { title: '教师姓名', key: 'teacher_name', minWidth: 160 },
  { title: '职称', key: 'title', width: 160 },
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
          loading: relationSubmittingId.value === row.teacher_id,
          onClick: () => unlinkTeacher(row),
        },
        { default: () => '取消关联' },
      ),
  },
])

const candidateColumns = computed<DataTableColumns<AdminTeacherItem>>(() => [
  { title: '教师 ID', key: 'id', width: 160 },
  { title: '姓名', key: 'name', minWidth: 160 },
  { title: '职称', key: 'title', width: 140 },
  { title: '学院', key: 'department_name', minWidth: 180 },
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
          onClick: () => linkTeacher(row),
        },
        { default: () => '添加' },
      ),
  },
])

function resetModal() {
  modal.id = null
  modal.form = {
    name: '',
    course_type: 'public',
    description: '',
    credits: null,
  }
}

function openCreate() {
  resetModal()
  modal.mode = 'create'
  modal.show = true
}

function openEdit(row: AdminCourseItem) {
  modal.mode = 'edit'
  modal.show = true
  modal.id = row.id
  modal.form = {
    name: row.name,
    course_type: row.course_type,
    description: row.description,
    credits: row.credits,
  }
}

function resetRelationModal() {
  relationModal.show = false
  relationModal.course = null
  relationModal.keyword = ''
  relationRows.value = []
  relationCandidates.value = []
  relationLoading.value = false
  relationSearchLoading.value = false
  relationSubmittingId.value = null
}

async function loadCourses() {
  loading.value = true
  try {
    const data = await listCourses(filters)
    rows.value = data.items
    total.value = data.total
  } catch (error) {
    message.error(resolveErrorMessage(error))
  } finally {
    loading.value = false
  }
}

async function submitCourse() {
  saving.value = true
  const payload: CoursePayload = {
    name: modal.form.name,
    course_type: modal.form.course_type,
    description: modal.form.description,
    credits: modal.form.credits,
  }
  try {
    if (modal.mode === 'create') {
      await createCourse({
        name: modal.form.name,
        course_type: modal.form.course_type,
        description: modal.form.description,
        credits: modal.form.credits,
      })
    } else if (modal.id) {
      await updateCourse(modal.id, payload)
    }
    message.success(modal.mode === 'create' ? '课程已创建' : '课程已更新')
    modal.show = false
    await loadCourses()
  } catch (error) {
    message.error(resolveErrorMessage(error))
  } finally {
    saving.value = false
  }
}

async function removeCourse(id: string) {
  try {
    await deleteCourse(id)
    message.success('课程已删除')
    await loadCourses()
  } catch (error) {
    message.error(resolveErrorMessage(error))
  }
}

async function loadRelationRows() {
  if (!relationModal.course) return
  relationLoading.value = true
  try {
    relationRows.value = await listCourseRelations(relationModal.course.id)
  } catch (error) {
    message.error(resolveErrorMessage(error))
  } finally {
    relationLoading.value = false
  }
}

async function openRelationManager(row: AdminCourseItem) {
  relationModal.show = true
  relationModal.course = row
  relationModal.keyword = ''
  relationCandidates.value = []
  await loadRelationRows()
}

function closeRelationManager() {
  if (relationSubmittingId.value) return
  resetRelationModal()
}

async function searchTeachers() {
  const keyword = relationModal.keyword.trim()
  if (!keyword) {
    relationCandidates.value = []
    message.warning('请输入教师姓名后再搜索')
    return
  }
  relationSearchLoading.value = true
  try {
    const data = await listTeachers({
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

async function linkTeacher(row: AdminTeacherItem) {
  if (!relationModal.course) return
  relationSubmittingId.value = row.id
  try {
    await addCourseRelation(relationModal.course.id, row.id)
    message.success('教师关联已更新')
    await loadRelationRows()
    if (relationModal.keyword.trim()) {
      await searchTeachers()
    }
  } catch (error) {
    message.error(resolveErrorMessage(error))
  } finally {
    relationSubmittingId.value = null
  }
}

async function unlinkTeacher(row: AdminCourseRelationItem) {
  if (!relationModal.course) return
  if (
    !window.confirm(
      `确认取消课程“${relationModal.course.name}”与教师“${row.teacher_name}”的关联吗？`,
    )
  ) {
    return
  }
  relationSubmittingId.value = row.teacher_id
  try {
    await removeCourseRelation(relationModal.course.id, row.teacher_id)
    message.success('关联已取消')
    await loadRelationRows()
    if (relationModal.keyword.trim()) {
      await searchTeachers()
    }
  } catch (error) {
    message.error(resolveErrorMessage(error))
  } finally {
    relationSubmittingId.value = null
  }
}

onMounted(() => {
  void loadCourses()
})
</script>

<template>
  <div class="flex h-full flex-col gap-4 overflow-auto p-4">
    <PageIntro
      title="课程管理"
      description="查看课程列表，管理员可创建、编辑和软删除课程。"
    />

    <NCard class="rounded-xl">
      <div class="flex flex-wrap items-center gap-3">
        <NInput
          v-model:value="filters.keyword"
          clearable
          placeholder="搜索课程名称"
          class="w-72"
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
        />
        <NSelect
          v-model:value="filters.course_type"
          clearable
          placeholder="课程类型"
          class="w-40"
          :options="[
            { label: '公选课', value: 'public' },
            { label: '非公选课', value: 'non_public' },
          ]"
        />
        <NButton
          type="primary"
          @click="loadCourses"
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
            新建课程
          </NButton>
        </div>
      </div>
    </NCard>

    <NCard
      title="课程列表"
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
          onUpdatePage: (page: number) => {
            filters.page = page
            loadCourses()
          },
          onUpdatePageSize: (size: number) => {
            filters.size = size
            filters.page = 1
            loadCourses()
          },
        }"
      />
    </NCard>

    <NModal
      v-model:show="modal.show"
      preset="card"
      :title="modal.mode === 'create' ? '新建课程' : '编辑课程'"
      class="max-w-2xl"
    >
      <div class="space-y-4">
        <NInput
          v-model:value="modal.form.name"
          placeholder="课程名称"
        />
        <NSelect
          v-model:value="modal.form.course_type"
          :options="[
            { label: '公选课', value: 'public' },
            { label: '非公选课', value: 'non_public' },
          ]"
        />
        <NInputNumber
          v-model:value="modal.form.credits"
          class="w-full"
          placeholder="学分"
        />
        <NInput
          v-model:value="modal.form.description"
          type="textarea"
          placeholder="课程描述"
          :autosize="{ minRows: 4, maxRows: 10 }"
        />
        <div class="flex justify-end gap-3">
          <NButton @click="modal.show = false">取消</NButton>
          <NButton
            type="primary"
            :loading="saving"
            @click="submitCourse"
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
        relationModal.course
          ? `管理课程关联教师 · ${relationModal.course.name}`
          : '管理课程关联教师'
      "
      @update:show="(value) => !value && closeRelationManager()"
    >
      <div class="space-y-5">
        <div class="flex flex-wrap items-center gap-3">
          <NInput
            v-model:value="relationModal.keyword"
            placeholder="按教师姓名搜索候选教师"
            class="w-80"
            @keydown.enter.prevent="searchTeachers"
          />
          <NButton
            type="primary"
            :loading="relationSearchLoading"
            @click="searchTeachers"
          >
            搜索教师
          </NButton>
        </div>

        <NCard
          title="当前关联教师"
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
