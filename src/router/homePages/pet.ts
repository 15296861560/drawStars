export default [
  {
    path: 'manageHomePage/pet/config',
    component: () => import('@/views/manage/petManage/config.vue'),
    name: 'managePetConfig',
    meta: {
      title: ['首页', '拾星趣局', '星旅萌宠', '基础配置'],
      permission: 'pet:config:manage',
      group: 'base'
    }
  },
  {
    path: 'manageHomePage/pet/travel',
    component: () => import('@/views/manage/petManage/config.vue'),
    name: 'managePetTravel',
    meta: {
      title: ['首页', '拾星趣局', '星旅萌宠', '出游配置'],
      permission: 'pet:config:manage',
      group: 'travel'
    }
  },
  {
    path: 'manageHomePage/pet/economy',
    component: () => import('@/views/manage/petManage/config.vue'),
    name: 'managePetEconomy',
    meta: {
      title: ['首页', '拾星趣局', '星旅萌宠', '金币与兑换'],
      permission: 'pet:config:manage',
      group: 'economy'
    }
  },
  {
    path: 'manageHomePage/pet/items',
    component: () => import('@/views/manage/petManage/items.vue'),
    name: 'managePetItems',
    meta: {
      title: ['首页', '拾星趣局', '星旅萌宠', '道具管理'],
      permission: 'pet:config:manage'
    }
  },
  {
    path: 'manageHomePage/pet/gomoku',
    component: () => import('@/views/manage/petManage/config.vue'),
    name: 'managePetGomoku',
    meta: {
      title: ['首页', '拾星趣局', '星旅萌宠', '五子棋配置'],
      permission: 'pet:config:manage',
      group: 'gomoku'
    }
  },
  {
    path: 'manageHomePage/pet/skins',
    component: () => import('@/views/manage/petManage/config.vue'),
    name: 'managePetSkins',
    meta: {
      title: ['首页', '拾星趣局', '星旅萌宠', '皮肤配置'],
      permission: 'pet:config:manage',
      group: 'skin'
    }
  },
  {
    path: 'manageHomePage/pet/switch',
    component: () => import('@/views/manage/petManage/config.vue'),
    name: 'managePetSwitch',
    meta: {
      title: ['首页', '拾星趣局', '星旅萌宠', '模块开关'],
      permission: 'pet:config:manage',
      group: 'switch'
    }
  },
  {
    path: 'manageHomePage/pet/users',
    component: () => import('@/views/manage/petManage/users.vue'),
    name: 'managePetUsers',
    meta: {
      title: ['首页', '拾星趣局', '星旅萌宠', '用户查询'],
      permission: 'pet:user:view'
    }
  },
  {
    path: 'manageHomePage/pet/stats',
    component: () => import('@/views/manage/petManage/stats.vue'),
    name: 'managePetStats',
    meta: {
      title: ['首页', '拾星趣局', '星旅萌宠', '数据统计'],
      permission: 'pet:stats:view'
    }
  },
  {
    path: 'manageHomePage/pet/audit',
    component: () => import('@/views/manage/petManage/audit.vue'),
    name: 'managePetAudit',
    meta: {
      title: ['首页', '拾星趣局', '星旅萌宠', '内容审核'],
      permission: 'pet:content:audit'
    }
  }
]
