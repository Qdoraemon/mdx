// API 基础配置
const API_BASE_URL = 'http://localhost:8088/api'

// 请求拦截器配置
const createApiClient = () => {
  const getAuthHeaders = () => {
    const token = localStorage.getItem('authToken')
    return {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    }
  }

  // 统一错误处理
  const handleResponse = async (response: Response) => {
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      throw new Error(
        errorData.message || `HTTP error! status: ${response.status}`
      )
    }
    return response.json()
  }

  // 基础请求方法
  const request = async (endpoint: string, options: RequestInit = {}) => {
    const url = `${API_BASE_URL}${endpoint}`

    const config: RequestInit = {
      headers: getAuthHeaders(),
      ...options,
    }

    try {
      const response = await fetch(url, config)
      return await handleResponse(response)
    } catch (error) {
      console.error('API request failed:', error)
      throw error
    }
  }

  return {
    // GET 请求
    get: (endpoint: string) => request(endpoint, { method: 'GET' }),

    // POST 请求
    post: (endpoint: string, data?: any) =>
      request(endpoint, {
        method: 'POST',
        body: data ? JSON.stringify(data) : undefined,
      }),

    // PUT 请求
    put: (endpoint: string, data?: any) =>
      request(endpoint, {
        method: 'PUT',
        body: data ? JSON.stringify(data) : undefined,
      }),

    // DELETE 请求
    delete: (endpoint: string) => request(endpoint, { method: 'DELETE' }),
  }
}

// 创建 API 客户端实例
export const apiClient = createApiClient()

// 认证相关 API
export const authApi = {
  // 用户登录
  login: async (credentials: {
    username_or_email: string
    password: string
  }) => {
    return apiClient.post('/auth/login', credentials)
  },

  // 用户注册
  register: async (userData: {
    username: string
    email: string
    password: string
  }) => {
    return apiClient.post('/auth/register', userData)
  },

  // 获取当前用户信息
  getCurrentUser: async () => {
    return apiClient.get('/auth/me')
  },

  // 刷新 token
  refreshToken: async () => {
    return apiClient.post('/auth/refresh')
  },

  // 用户登出
  logout: async () => {
    localStorage.removeItem('authToken')
    localStorage.removeItem('userInfo')
    return apiClient.post('/auth/logout')
  },
}

// 用户相关 API
export const userApi = {
  // 更新用户信息
  updateProfile: async (userData: any) => {
    return apiClient.put('/user/profile', userData)
  },

  // 修改密码
  changePassword: async (passwordData: {
    currentPassword: string
    newPassword: string
  }) => {
    return apiClient.put('/user/password', passwordData)
  },
}

// 工具函数
export const apiUtils = {
  // 检查是否已登录
  isAuthenticated: () => {
    return !!localStorage.getItem('authToken')
  },

  // 获取用户信息
  getUserInfo: () => {
    const userInfo = localStorage.getItem('userInfo')
    return userInfo ? JSON.parse(userInfo) : null
  },

  // 设置认证信息
  setAuthInfo: (token: string, userInfo: any) => {
    localStorage.setItem('authToken', token)
    localStorage.setItem('userInfo', JSON.stringify(userInfo))
  },

  // 清除认证信息
  clearAuthInfo: () => {
    localStorage.removeItem('authToken')
    localStorage.removeItem('userInfo')
  },
}

export default apiClient
