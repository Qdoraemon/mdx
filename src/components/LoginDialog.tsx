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
import { LogIn, Loader2, UserPlus, KeyRound, Mail } from 'lucide-react'
import { toast } from '@/components/ui/use-toast'
import { authApi, apiUtils } from '@/services' // 更新导入路径
import RegisterDialog from './RegisterDialog'

interface LoginDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export default function LoginDialog({ open, onOpenChange }: LoginDialogProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [registerOpen, setRegisterOpen] = useState(false)
  const [formData, setFormData] = useState({
    username: '',
    password: ''
  })

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      // 使用封装的 API 服务进行登录
      const data = await authApi.login({
        username_or_email: formData.username,
        password: formData.password
      })

      console.log("登录成功", data)
      
      toast({
        title: "登录成功",
        description: `欢迎回来，${formData.username}!`,
      })
      
      // 保存认证信息
      if (data.token) {
        apiUtils.setAuthInfo(data.token, data.user)
      }
      
      onOpenChange(false)
      setFormData({ username: '', password: '' })
    } catch (error) {
      console.error("登录请求失败:", error)
      toast({
        title: "登录失败",
        description: error instanceof Error ? error.message : "用户名或密码错误",
        variant: "destructive"
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleForgotPassword = () => {
    toast({
      title: "忘记密码功能",
      description: "请联系管理员或使用注册邮箱找回密码",
    })
  }

  const handleRegister = () => {
    // 关闭登录对话框，打开注册对话框
    onOpenChange(false)
    setRegisterOpen(true)
  }

  const handleSwitchToLogin = () => {
    // 关闭注册对话框，重新打开登录对话框
    setRegisterOpen(false)
    onOpenChange(true)
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <LogIn className="w-5 h-5" />
              用户登录
            </DialogTitle>
            <DialogDescription>
              请输入您的用户名和密码来登录系统
            </DialogDescription>
          </DialogHeader>
          
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="username">用户名</Label>
              <Input
                id="username"
                name="username"
                type="text"
                placeholder="请输入用户名"
                value={formData.username}
                onChange={handleInputChange}
                disabled={isLoading}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="password">密码</Label>
              <Input
                id="password"
                name="password"
                type="password"
                placeholder="请输入密码"
                value={formData.password}
                onChange={handleInputChange}
                disabled={isLoading}
              />
            </div>
            
            {/* 忘记密码和注册按钮 */}
            <div className="flex justify-between items-center pt-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleForgotPassword}
                disabled={isLoading}
                className="text-xs text-muted-foreground hover:text-primary"
              >
                <KeyRound className="w-3 h-3 mr-1" />
                忘记密码？
              </Button>
              
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleRegister}
                disabled={isLoading}
                className="text-xs text-muted-foreground hover:text-primary"
              >
                <Mail className="w-3 h-3 mr-1" />
                邮箱注册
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
                    登录中...
                  </>
                ) : (
                  <>
                    <LogIn className="w-4 h-4 mr-2" />
                    登录
                  </>
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* 注册对话框 */}
      <RegisterDialog 
        open={registerOpen} 
        onOpenChange={setRegisterOpen}
        onSwitchToLogin={handleSwitchToLogin}
      />
    </>
  )
}