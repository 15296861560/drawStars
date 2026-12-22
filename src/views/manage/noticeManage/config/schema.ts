export const allFields = [
  {
    fieldName: 'title',
    label: '标题',
    type: 'input',
    width: 200,
    rule: [{ required: true, message: '请输入标题', trigger: 'blur' }]
  },
  {
    fieldName: 'type',
    label: '类型',
    type: 'select',
    width: 120,
    rule: [{ required: true, message: '请选择类型', trigger: 'blur' }],
    placeholder: '请选择',
    config: {
      valueKey: 'value',
      labelKey: 'label'
    },
    options: [
      {
        label: '外链',
        value: 'link'
      },
      {
        label: '富文本',
        value: 'rich'
      },
      {
        label: '其他',
        value: 'other'
      }
    ]
  },
  {
    fieldName: 'status',
    label: '状态',
    type: 'select',
    width: 100,
    config: {
      valueKey: 'value',
      labelKey: 'label'
    },
    options: [
      { label: '已发布', value: 'published' },
      { label: '草稿', value: 'draft' }
    ]
  },
  {
    // 表格展示用：渠道码数组在 index.vue 里映射成中文标签串
    fieldName: 'channelsText',
    label: '发送渠道',
    type: 'input',
    width: 160,
    hideDialog: true
  },
  {
    // 表格展示用：index.vue 里映射为「全部用户 / 指定 N 人」
    fieldName: 'targetText',
    label: '发送对象',
    type: 'input',
    width: 120,
    hideDialog: true
  },
  {
    fieldName: 'icon',
    label: '图标',
    type: 'img',
    width: 80
  },
  {
    fieldName: 'create_time',
    label: '创建时间',
    type: 'date',
    width: 180,
    hideDialog: true
  },
  {
    fieldName: 'update_time',
    label: '修改时间',
    type: 'date',
    width: 180,
    hideDialog: true
  }
]

export const tableFields = allFields
export const dialogFields = [
  {
    fieldName: 'title',
    label: '标题',
    type: 'input',
    width: 200,
    placeholder: '请输入标题',
    rule: [{ required: true, message: '请输入标题', trigger: 'blur' }]
  },
  {
    fieldName: 'type',
    label: '类型',
    type: 'select',
    width: 120,
    rule: [{ required: true, message: '请选择类型', trigger: 'change' }],
    placeholder: '请选择',
    config: {
      valueKey: 'value',
      labelKey: 'label'
    },
    options: [
      { label: '外链', value: 'link' },
      { label: '富文本', value: 'rich' },
      { label: '其他', value: 'other' }
    ]
  },
  {
    fieldName: 'status',
    label: '状态',
    type: 'select',
    width: 120,
    placeholder: '请选择',
    config: {
      valueKey: 'value',
      labelKey: 'label'
    },
    options: [
      { label: '已发布', value: 'published' },
      { label: '草稿', value: 'draft' }
    ]
  },
  {
    // 发送对象：全部用户 / 指定用户（选择后仅目标用户可见并收到站内通知）
    fieldName: 'targetScope',
    label: '发送对象',
    type: 'select',
    width: 120,
    defaultVal: 'all',
    placeholder: '请选择发送对象',
    config: {
      valueKey: 'value',
      labelKey: 'label'
    },
    options: [
      { label: '全部用户', value: 'all' },
      { label: '指定用户', value: 'users' }
    ]
  },
  {
    fieldName: 'targetUserIds',
    label: '指定用户',
    type: 'userSelect',
    width: 300,
    defaultVal: [],
    placeholder: '搜索并选择用户（姓名/手机/邮箱/ID）',
    visibleWhen: (form: Record<string, any>) => form.targetScope === 'users',
    rule: [
      {
        required: true,
        type: 'array',
        min: 1,
        message: '请选择指定用户',
        trigger: 'change'
      }
    ]
  },
  {
    // 发送渠道（可多选）：mp 小程序 / mg 小游戏 / pc PC端 / all 全部渠道
    fieldName: 'channels',
    label: '发送渠道',
    type: 'select',
    width: 260,
    defaultVal: ['all'],
    attrs: { multiple: true, collapseTags: true, collapseTagsTooltip: true },
    placeholder: '请选择发送渠道（可多选）',
    config: {
      valueKey: 'value',
      labelKey: 'label'
    },
    options: [
      { label: '小程序', value: 'mp' },
      { label: '小游戏', value: 'mg' },
      { label: 'PC端', value: 'pc' },
      { label: '全部渠道', value: 'all' }
    ]
  },
  {
    fieldName: 'content',
    label: '内容',
    type: 'richText',
    width: 200,
    rule: [{ required: true, message: '请输入内容', trigger: 'blur' }]
  }
]
