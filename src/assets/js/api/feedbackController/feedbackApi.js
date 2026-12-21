/* 意见反馈管理接口（数据源 mobileFeedback 表，与移动端提交同表） */
import {
  $axios,
  $axiosGet,
  requests
} from '@/assets/js/axios-api/axios-config.js'

const feedbackApi = {
  queryFeedbackList: params => $axiosGet(params, '/feedbackApi/list'),

  updateFeedbackStatus: (id, status) =>
    requests({
      url: `/feedbackApi/status/${id}`,
      data: { status },
      method: 'put'
    })
}

export default feedbackApi