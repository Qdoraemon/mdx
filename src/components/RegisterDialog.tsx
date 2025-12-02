import React, { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { UserPlus, Loader2, LogIn, Mail } from 'lucide-react'
import { toast } from '@/components/ui/use-toast'
import { authApi, apiUtils } from '@/services'

interface RegisterDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSwitchToLogin: () => void
}

export default function RegisterDialog({ open, onOpenChange, onSwitchToLogin }: RegisterDialogProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: ''
  })

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    // 验证邮箱格式
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(formData.email)) {
      toast({
        title: "邮箱格式错误",
        description: "请输入有效的邮箱地址",
        variant: "destructive"
      })
      setIsLoading(false)
      return
    }

    // 验证密码确认
    if (formData.password !== formData.confirmPassword) {
      toast({
        title: "密码不匹配",
        description: "两次输入的密码不一致，请重新输入",
        variant: "destructive"
      })
      setIsLoading(false)
      return
    }

    // 验证密码强度
    if (formData.password.length < 6) {
      toast({
        title: "密码强度不足",
        description: "密码长度至少需要6个字符",
        variant: "destructive"
      })
      setIsLoading(false)
      return
    }

    try {
      // 使用封装的 API 服务进行注册
      // 注意：这里使用邮箱作为用户名进行注册
      const data = await authApi.register({
        username: formData.email, // 使用邮箱作为用户名
        email: formData.email,
        password: formData.password
      })

      console.log("注册成功", data)
      
      // 从邮箱中提取用户名（@符号前的部分）
      const username = formData.email.split('@')[0]
      
      toast({
        title: "注册成功",
        description: `欢迎加入，${username}! 请使用邮箱登录`,
      })
      
      // 自动登录
      try {
        const loginData = await authApi.login({
          username_or_email: formData.email, // 使用邮箱登录
          password: formData.password
        })
        
        if (loginData.token) {
          apiUtils.setAuthInfo(loginData.token, loginData.user)
          toast({
            title: "自动登录成功",
            description: `欢迎回来，${username}!`,
          })
        }
      } catch (loginError) {
        console.log("自动登录失败，请手动登录", loginError)
        toast({
          title: "注册成功",
          description: "请使用您的邮箱和密码登录",
        })
      }
      
      onOpenChange(false)
      setFormData({ email: '', password: '', confirmPassword: '' })
    } catch (error) {
      console.error("注册请求失败:", error)
      toast({
        title: "注册失败",
        description: error instanceof Error ? error.message : "注册信息有误，请重试",
        variant: "destructive"
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Mail className="w-5 h-5" />
            邮箱注册
          </DialogTitle>
          <DialogDescription>
            请输入您的邮箱地址和密码来创建新账户
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleRegister} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">邮箱地址</Label>
            <Input
              id="email"
              name="email"
              type="email"
              placeholder="请输入有效的邮箱地址"
              value={formData.email}
              onChange={handleInputChange}
              disabled={isLoading}
              required
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="password">密码</Label>
            <Input
              id="password"
              name="password"
              type="password"
              placeholder="请输入密码（至少6位）"
              value={formData.password}
              onChange={handleInputChange}
              disabled={isLoading}
              required
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="confirmPassword">确认密码</Label>
            <Input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              placeholder="请再次输入密码"
              value={formData.confirmPassword}
              onChange={handleInputChange}
              disabled={isLoading}
              required
            />
          </div>
          
          <div className="flex justify-between items-center pt-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onSwitchToLogin}
              disabled={isLoading}
              className="text-xs text-muted-foreground hover:text-primary"
            >
              <LogIn className="w-3 h-3 mr-1" />
              已有账户？立即登录
            </Button>
          </div>
          
          <div className="flex justify-end space-x-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isLoading}
            >
              取消
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  注册中...
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4 mr-2" />
                  注册
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}